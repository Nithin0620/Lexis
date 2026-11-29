"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getToken, analytics as analyticsApi } from "@/lib/api";
import LexisNav from "@/app/components/LexisNav";
import {
  Activity,
  Zap,
  Coins,
  Cpu,
  TrendingDown,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

interface CallTelemetry {
  callId: string;
  roomName: string;
  roomCode: string;
  startedAt: string;
  status: string;
  totalTokens: number;
  estimatedCost: number;
  avgLatencyMs: number;
  aiUsagesCount: number;
  eventsCount: number;
}

interface TelemetrySummary {
  totalCallsAnalyzed: number;
  totalTokens: number;
  totalCost: number;
  avgLatencyMs: number;
  eventBreakdown: Record<string, number>;
}

interface TelemetryData {
  summary: TelemetrySummary;
  callTelemetry: CallTelemetry[];
}

function Bar({ value, max, color = "#38bdf8" }: { value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div style={{ width: "100%", height: "4px", background: "rgba(255,255,255,0.08)", borderRadius: "2px" }}>
      <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: "2px", transition: "width 0.4s ease" }} />
    </div>
  );
}

export default function AnalyticsPage() {
  const router = useRouter();
  const [data, setData] = useState<TelemetryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getToken()) { router.push("/login"); return; }
    async function load() {
      try {
        const { data: d } = await analyticsApi.telemetry();
        setData(d as TelemetryData);
      } catch (e: unknown) {
        const err = e as { response?: { data?: { error?: string } } };
        setError(err?.response?.data?.error || "Failed to load telemetry.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  const summary = data?.summary;
  const calls = data?.callTelemetry ?? [];
  const maxTokens = Math.max(...calls.map((c) => c.totalTokens), 1);
  const maxCost = Math.max(...calls.map((c) => c.estimatedCost), 0.0001);
  const maxLatency = Math.max(...calls.map((c) => c.avgLatencyMs), 1);

  const gateEvents = summary?.eventBreakdown["gate_blocked"] || 0;
  const wakeEvents = summary?.eventBreakdown["wake_word"] || 0;
  const totalGate = gateEvents + wakeEvents;
  const blockRate = totalGate > 0 ? Math.round((gateEvents / totalGate) * 100) : 0;

  return (
    <div style={{ minHeight: "100svh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <LexisNav />
      <main style={{ flex: 1, maxWidth: "1200px", width: "100%", margin: "0 auto", padding: "clamp(24px,3.5vw,48px) var(--gutter)", display: "flex", flexDirection: "column", gap: "32px" }}>

        {/* Header */}
        <div style={{ borderBottom: "1px solid var(--line)", paddingBottom: "24px" }}>
          <span className="chip">[ AI Telemetry Observatory ]</span>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 200, fontSize: "clamp(28px,3.5vw,48px)", marginTop: "12px", lineHeight: 1.1 }}>
            Performance & Cost
          </h1>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--text-dim)", marginTop: "6px" }}>
            Real-time analysis of AI latency, token burn, gate efficiency, and cost across your last {summary?.totalCallsAnalyzed ?? 20} meetings.
          </p>
        </div>

        {error && (
          <div style={{ padding: "14px 18px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#fca5a5", fontFamily: "var(--font-mono)", fontSize: "13px" }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ padding: "80px 0", textAlign: "center", fontFamily: "var(--font-mono)", fontSize: "12px", letterSpacing: "0.15em", color: "var(--text-dim)" }}>
            DECODING TELEMETRY...
          </div>
        ) : (
          <>
            {/* Top KPI Row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>

              <div style={{ padding: "24px", border: "1px solid var(--line)", background: "rgba(255,255,255,0.02)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontFamily: "var(--font-mono)", fontSize: "11px", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-dim)", marginBottom: "10px" }}>
                  <Zap size={14} style={{ color: "#fbbf24" }} /> Avg Latency
                </div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "32px", fontWeight: 500, lineHeight: 1 }}>
                  {summary?.avgLatencyMs ?? 0}
                  <span style={{ fontSize: "14px", color: "var(--text-dim)", marginLeft: "4px" }}>ms</span>
                </div>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-dimmer)", marginTop: "8px" }}>
                  VAD → STT → Gate → LLM
                </p>
              </div>

              <div style={{ padding: "24px", border: "1px solid var(--line)", background: "rgba(255,255,255,0.02)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontFamily: "var(--font-mono)", fontSize: "11px", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-dim)", marginBottom: "10px" }}>
                  <Cpu size={14} style={{ color: "#38bdf8" }} /> Total Tokens
                </div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "32px", fontWeight: 500, lineHeight: 1 }}>
                  {(summary?.totalTokens ?? 0).toLocaleString()}
                </div>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-dimmer)", marginTop: "8px" }}>
                  Across {summary?.totalCallsAnalyzed ?? 0} analyzed calls
                </p>
              </div>

              <div style={{ padding: "24px", border: "1px solid var(--line)", background: "rgba(255,255,255,0.02)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontFamily: "var(--font-mono)", fontSize: "11px", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-dim)", marginBottom: "10px" }}>
                  <Coins size={14} style={{ color: "#4ade80" }} /> Total AI Cost
                </div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "32px", fontWeight: 500, lineHeight: 1, color: "#4ade80" }}>
                  ${(summary?.totalCost ?? 0).toFixed(4)}
                </div>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-dimmer)", marginTop: "8px" }}>
                  STT + LLM + TTS combined
                </p>
              </div>

              <div style={{ padding: "24px", border: "1px solid var(--line)", background: "rgba(255,255,255,0.02)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontFamily: "var(--font-mono)", fontSize: "11px", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-dim)", marginBottom: "10px" }}>
                  <ShieldCheck size={14} style={{ color: "#a78bfa" }} /> Gate Block Rate
                </div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "32px", fontWeight: 500, lineHeight: 1, color: "#a78bfa" }}>
                  {blockRate}%
                </div>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-dimmer)", marginTop: "8px" }}>
                  {gateEvents} blocked / {totalGate} total utterances
                </p>
              </div>
            </div>

            {/* Event Breakdown */}
            {summary && Object.keys(summary.eventBreakdown).length > 0 && (
              <div style={{ padding: "24px", border: "1px solid var(--line)", background: "rgba(255,255,255,0.02)" }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "11px", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--text-dim)", display: "flex", alignItems: "center", gap: "6px", marginBottom: "20px" }}>
                  <Activity size={14} /> Agent Event Breakdown
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  {Object.entries(summary.eventBreakdown)
                    .sort(([, a], [, b]) => b - a)
                    .map(([type, count]) => (
                      <div key={type}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--font-mono)", fontSize: "12px", marginBottom: "6px" }}>
                          <span style={{ color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.1em" }}>{type.replace(/_/g, " ")}</span>
                          <span style={{ color: "var(--text)", fontWeight: 500 }}>{count}</span>
                        </div>
                        <Bar value={count} max={Math.max(...Object.values(summary.eventBreakdown))} color={type === "gate_blocked" ? "#a78bfa" : type === "wake_word" ? "#38bdf8" : "#fbbf24"} />
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Per-Call Telemetry Table */}
            {calls.length > 0 && (
              <div style={{ padding: "24px", border: "1px solid var(--line)", background: "rgba(255,255,255,0.02)" }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "11px", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--text-dim)", display: "flex", alignItems: "center", gap: "6px", marginBottom: "20px" }}>
                  <TrendingDown size={14} /> Per-Meeting Breakdown (last {calls.length})
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {calls.map((c) => (
                    <div key={c.callId} style={{ padding: "14px 16px", border: "1px solid var(--line)", background: "var(--fill-ghost)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                        <div>
                          <span style={{ fontFamily: "var(--font-display)", fontSize: "14px" }}>{c.roomName}</span>
                          <span style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-dimmer)", marginLeft: "10px" }}>
                            {new Date(c.startedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                          </span>
                        </div>
                        <Link
                          href={`/calls/${c.callId}/transcript`}
                          style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-dimmer)", textDecoration: "none" }}
                        >
                          Inspector <ArrowRight size={11} />
                        </Link>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px" }}>
                        <div>
                          <div style={{ fontFamily: "var(--font-mono)", fontSize: "10px", color: "var(--text-dimmer)", textTransform: "uppercase", marginBottom: "4px" }}>Latency</div>
                          <div style={{ fontFamily: "var(--font-mono)", fontSize: "14px", marginBottom: "6px" }}>{c.avgLatencyMs}ms</div>
                          <Bar value={c.avgLatencyMs} max={maxLatency} color="#fbbf24" />
                        </div>
                        <div>
                          <div style={{ fontFamily: "var(--font-mono)", fontSize: "10px", color: "var(--text-dimmer)", textTransform: "uppercase", marginBottom: "4px" }}>Tokens</div>
                          <div style={{ fontFamily: "var(--font-mono)", fontSize: "14px", marginBottom: "6px" }}>{c.totalTokens.toLocaleString()}</div>
                          <Bar value={c.totalTokens} max={maxTokens} color="#38bdf8" />
                        </div>
                        <div>
                          <div style={{ fontFamily: "var(--font-mono)", fontSize: "10px", color: "var(--text-dimmer)", textTransform: "uppercase", marginBottom: "4px" }}>Cost</div>
                          <div style={{ fontFamily: "var(--font-mono)", fontSize: "14px", marginBottom: "6px", color: "#4ade80" }}>${c.estimatedCost.toFixed(4)}</div>
                          <Bar value={c.estimatedCost} max={maxCost} color="#4ade80" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
