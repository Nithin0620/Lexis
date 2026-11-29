import { Response } from "express";
import prisma from "../prisma";
import { AuthRequest } from "../middlewares/auth.middleware";

/**
 * GET /api/users/analytics
 *
 * Returns lifetime participation stats for the authenticated user,
 * plus a list of their last 5 meetings with summary overviews.
 *
 * Response shape:
 * {
 *   lifetime: {
 *     totalMeetings: number,
 *     totalSpeakingSeconds: number,
 *     totalSpeakingMinutes: number,
 *     totalWordsSpoken: number,
 *     totalAiInteractions: number,
 *     totalAiCost: number,
 *   },
 *   recentMeetings: Array<{
 *     callId: string,
 *     roomName: string,
 *     startedAt: Date,
 *     endedAt: Date | null,
 *     durationMinutes: number | null,
 *     summaryOverview: string | null,
 *     speakingSeconds: number,
 *     wordsSpoken: number,
 *   }>
 * }
 */
export const getUserAnalytics = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const userId = req.user.id;

    // Run all aggregation queries in parallel
    const [
      totalMeetings,
      speakingAgg,
      aiUsageAgg,
      recentParticipations,
    ] = await Promise.all([
      // 1. Count of calls this user participated in
      prisma.callParticipant.count({
        where: { userId },
      }),

      // 2. Sum speaking time, words, AI interactions
      prisma.callParticipant.aggregate({
        where: { userId },
        _sum: {
          speakingSeconds: true,
          wordsSpoken: true,
          aiInteractions: true,
        },
      }),

      // 3. Sum AI token cost attributed to this user
      prisma.aIUsage.aggregate({
        where: { userId },
        _sum: { estimatedCost: true },
      }),

      // 4. Last 5 call participations with call + room + summary data
      prisma.callParticipant.findMany({
        where: { userId },
        orderBy: { joinedAt: "desc" },
        take: 5,
        select: {
          speakingSeconds: true,
          wordsSpoken: true,
          joinedAt: true,
          leftAt: true,
          call: {
            select: {
              id: true,
              startedAt: true,
              endedAt: true,
              status: true,
              room: {
                select: { name: true, code: true },
              },
              meetingSummary: {
                select: { overview: true },
              },
            },
          },
        },
      }),
    ]);

    const totalSpeakingSeconds = speakingAgg._sum.speakingSeconds ?? 0;
    const totalWordsSpoken = speakingAgg._sum.wordsSpoken ?? 0;
    const totalAiInteractions = speakingAgg._sum.aiInteractions ?? 0;
    const totalAiCost = aiUsageAgg._sum.estimatedCost ?? 0;

    const recentMeetings = recentParticipations.map((p) => {
      const call = p.call;
      let durationMinutes: number | null = null;

      if (call.startedAt && call.endedAt) {
        const diffMs = call.endedAt.getTime() - call.startedAt.getTime();
        durationMinutes = Math.round(diffMs / 60000);
      }

      return {
        callId: call.id,
        roomName: call.room.name,
        roomCode: call.room.code,
        startedAt: call.startedAt,
        endedAt: call.endedAt,
        status: call.status,
        durationMinutes,
        summaryOverview: call.meetingSummary?.overview ?? null,
        speakingSeconds: p.speakingSeconds,
        wordsSpoken: p.wordsSpoken,
      };
    });

    return res.json({
      lifetime: {
        totalMeetings,
        totalSpeakingSeconds,
        totalSpeakingMinutes: Math.round(totalSpeakingSeconds / 60),
        totalWordsSpoken,
        totalAiInteractions,
        totalAiCost: parseFloat(totalAiCost.toFixed(6)),
      },
      recentMeetings,
    });
  } catch (error) {
    console.error("Get user analytics error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * GET /api/users/analytics/telemetry
 * Returns comprehensive AI latency, cost, token burn, and gate performance metrics.
 */
export const getTelemetryAnalytics = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const userId = req.user.id;

    // Fetch user calls with AI usages and agent events
    const calls = await prisma.call.findMany({
      where: {
        participants: { some: { userId } },
      },
      orderBy: { startedAt: "desc" },
      take: 20,
      include: {
        room: { select: { id: true, name: true, code: true } },
        aiUsages: true,
        agentEvents: true,
        _count: { select: { participants: true } },
      },
    });

    let totalTokens = 0;
    let totalCost = 0;
    let totalLatencies = 0;
    let latencyCount = 0;
    const eventCounts: Record<string, number> = {};

    const callTelemetry = calls.map((c) => {
      const callTokens = c.aiUsages.reduce((acc, u) => acc + u.inputTokens + u.outputTokens, 0);
      const callCost = c.aiUsages.reduce((acc, u) => acc + (u.estimatedCost || 0), 0);
      const callLatencies = c.agentEvents.filter((e) => e.latencyMs > 0);
      const callAvgLatency =
        callLatencies.length > 0
          ? Math.round(callLatencies.reduce((acc, e) => acc + e.latencyMs, 0) / callLatencies.length)
          : 0;

      totalTokens += callTokens;
      totalCost += callCost;

      c.agentEvents.forEach((ev) => {
        eventCounts[ev.eventType] = (eventCounts[ev.eventType] || 0) + 1;
        if (ev.latencyMs > 0) {
          totalLatencies += ev.latencyMs;
          latencyCount++;
        }
      });

      return {
        callId: c.id,
        roomName: c.room?.name || "Meeting",
        roomCode: c.room?.code || "",
        startedAt: c.startedAt,
        status: c.status,
        totalTokens: callTokens,
        estimatedCost: callCost,
        avgLatencyMs: callAvgLatency,
        aiUsagesCount: c.aiUsages.length,
        eventsCount: c.agentEvents.length,
      };
    });

    const overallAvgLatency = latencyCount > 0 ? Math.round(totalLatencies / latencyCount) : 0;

    return res.json({
      summary: {
        totalCallsAnalyzed: calls.length,
        totalTokens,
        totalCost: parseFloat(totalCost.toFixed(6)),
        avgLatencyMs: overallAvgLatency,
        eventBreakdown: eventCounts,
      },
      callTelemetry,
    });
  } catch (error) {
    console.error("Get telemetry analytics error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
