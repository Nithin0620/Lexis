"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getToken, calls as callsApi } from "@/lib/api";
import LexisNav from "@/app/components/LexisNav";
import {
  ArrowLeft,
  Search,
  Sparkles,
  Bot,
  User,
  Clock,
  Coins,
  Cpu,
  Download,
  Copy,
  Check,
  FileText,
  Activity,
  Layers,
} from "lucide-react";

interface TranscriptSegment {
  id: string;
  speakerId?: string | null;
  speakerName?: string | null;
  content: string;
  startTime: number;
  endTime: number;
  sequence: number;
  isAi: boolean;
}

interface Participant {
  id: string;
  speakingSeconds: number;
  wordsSpoken: number;
  aiInteractions: number;
  user: {
    id: string;
    name: string;
    avatar?: string | null;
  };
}

interface AIUsage {
  id: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  sttDuration: number;
  ttsDuration: number;
  estimatedCost: number;
  createdAt: string;
}

interface AgentEvent {
  id: string;
  eventType: string;
  speakerId?: string | null;
  model?: string | null;
  latencyMs: number;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

interface CallDetail {
  id: string;
  startedAt: string;
  endedAt?: string | null;
  status: string;
  room?: {
    id: string;
    name: string;
    code: string;
  };
  participants: Participant[];
  transcript?: {
    id: string;
    fullText?: string | null;
    segments: TranscriptSegment[];
  } | null;
  aiUsages: AIUsage[];
  agentEvents: AgentEvent[];
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export default function CallTranscriptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [call, setCall] = useState<CallDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /* Filter state */
  const [search, setSearch] = useState("");
  const [speakerFilter, setSpeakerFilter] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<"transcript" | "telemetry">("transcript");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }

    async function fetchCall() {
      try {
        const { data } = await callsApi.get(id);
        setCall((data as { call: CallDetail }).call);
      } catch (err: unknown) {
        const e = err as { response?: { data?: { error?: string } } };
        setError(e?.response?.data?.error || "Failed to load call transcript.");
      } finally {
        setLoading(false);
      }
    }

    fetchCall();
  }, [id, router]);

  const segments = call?.transcript?.segments ?? [];

  const filteredSegments = segments.filter((seg) => {
    const matchesSearch = seg.content.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;

    if (speakerFilter === "all") return true;
    if (speakerFilter === "ai") return seg.isAi;
    if (speakerFilter === "human") return !seg.isAi;
    return seg.speakerName === speakerFilter;
  });

  const uniqueSpeakers = Array.from(
    new Set(segments.map((s) => s.speakerName).filter(Boolean))
  ) as string[];

  function handleCopySnippet(content: string, index: number) {
    navigator.clipboard.writeText(content);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 1500);
  }

  function handleExportTxt() {
    if (!call || segments.length === 0) return;
    const lines = segments.map(
      (s) =>
        `[${fmtTime(s.startTime)}] ${s.isAi ? "Lexis AI" : s.speakerName || "Participant"}: ${s.content}`
    );
    const blob = new Blob([lines.join("\n\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `meeting-transcript-${call.room?.name || id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Telemetry Aggregations
  const totalTokens = (call?.aiUsages ?? []).reduce(
    (acc, u) => acc + u.inputTokens + u.outputTokens,
    0
  );
  const totalCost = (call?.aiUsages ?? []).reduce(
    (acc, u) => acc + (u.estimatedCost || 0),
    0
  );
  const avgLatency =
    (call?.agentEvents ?? []).length > 0
      ? Math.round(
          (call?.agentEvents ?? []).reduce((acc, e) => acc + (e.latencyMs || 0), 0) /
            (call?.agentEvents ?? []).length
        )
      : 0;

  return (
    <div
      style={{
        minHeight: "100svh",
        background: "var(--bg)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <LexisNav />

      <main
        style={{
          flex: 1,
          maxWidth: "1280px",
          width: "100%",
          margin: "0 auto",
          padding: "clamp(24px, 3.5vw, 48px) var(--gutter)",
          display: "flex",
          flexDirection: "column",
          gap: "28px",
        }}
      >
        {/* Top Breadcrumb & View Toggle */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <Link
            href="/dashboard"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              letterSpacing: "0.15em",
              color: "var(--text-dim)",
              textDecoration: "none",
              textTransform: "uppercase",
            }}
          >
            <ArrowLeft size={14} /> Back to Dashboard
          </Link>

          {/* Tab Switcher between Summary and Transcript */}
          <div
            style={{
              display: "flex",
              background: "var(--fill-ghost)",
              border: "1px solid var(--line)",
              padding: "3px",
            }}
          >
            <Link
              href={`/calls/${id}/summary`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                padding: "8px 16px",
                color: "var(--text-dim)",
                textDecoration: "none",
              }}
            >
              <FileText size={13} /> Summary
            </Link>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                padding: "8px 16px",
                background: "var(--text)",
                color: "var(--bg)",
                fontWeight: 500,
              }}
            >
              <Layers size={13} /> Interactive Transcript
            </span>
          </div>
        </div>

        {/* Call Title Header */}
        <div
          style={{
            borderBottom: "1px solid var(--line)",
            paddingBottom: "24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            flexWrap: "wrap",
            gap: "20px",
          }}
        >
          <div>
            <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
              <span className="chip">[ Zero-Diarization Transcript ]</span>
              <span className="chip" style={{ color: "#38bdf8", borderColor: "rgba(56,189,248,0.3)" }}>
                {segments.length} Utterances
              </span>
            </div>
            <h1
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 200,
                fontSize: "clamp(26px, 3.2vw, 42px)",
                lineHeight: 1.1,
              }}
            >
              {loading ? "Loading..." : call?.room?.name || "Meeting Details"}
            </h1>
            <p
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "12px",
                color: "var(--text-dim)",
                marginTop: "6px",
              }}
            >
              {call?.startedAt ? new Date(call.startedAt).toLocaleString() : ""} • Room:{" "}
              {call?.room?.code?.toUpperCase()}
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportTxt}
            disabled={segments.length === 0}
            className="btn btn--ghost btn--sm"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Download size={14} />
            <span>EXPORT TXT</span>
          </button>
        </div>

        {error && (
          <div
            style={{
              padding: "16px 20px",
              background: "rgba(239, 68, 68, 0.1)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              color: "#fca5a5",
              fontFamily: "var(--font-mono)",
              fontSize: "13px",
            }}
          >
            {error}
          </div>
        )}

        {/* Main Content Layout */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr min(360px, 32vw)",
            gap: "32px",
            alignItems: "start",
          }}
        >
          {/* Left Column: Timeline Stream */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* Filter & Search Bar */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                alignItems: "center",
                padding: "12px 16px",
                background: "var(--fill-ghost)",
                border: "1px solid var(--line)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  flex: 1,
                  minWidth: "200px",
                }}
              >
                <Search size={14} style={{ color: "var(--text-dimmer)" }} />
                <input
                  type="text"
                  placeholder="Filter dialogue by text..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{
                    background: "transparent",
                    border: "none",
                    outline: "none",
                    fontFamily: "var(--font-mono)",
                    fontSize: "12px",
                    color: "var(--text)",
                    width: "100%",
                  }}
                />
              </div>

              {/* Speaker Select */}
              <select
                value={speakerFilter}
                onChange={(e) => setSpeakerFilter(e.target.value)}
                style={{
                  padding: "6px 12px",
                  background: "rgba(0, 0, 0, 0.6)",
                  border: "1px solid var(--line-strong)",
                  color: "var(--text)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "11px",
                  borderRadius: 0,
                  outline: "none",
                  textTransform: "uppercase",
                }}
              >
                <option value="all">All Speakers</option>
                <option value="human">Humans Only</option>
                <option value="ai">AI Agent Only</option>
                {uniqueSpeakers.map((spk) => (
                  <option key={spk} value={spk}>
                    {spk}
                  </option>
                ))}
              </select>
            </div>

            {/* Transcript Stream */}
            {loading ? (
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                  letterSpacing: "0.15em",
                  color: "var(--text-dim)",
                  padding: "64px 0",
                  textAlign: "center",
                }}
              >
                DECODING TRANSCRIPT...
              </div>
            ) : filteredSegments.length === 0 ? (
              <div
                style={{
                  padding: "48px 24px",
                  border: "1px dashed var(--line)",
                  textAlign: "center",
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                  color: "var(--text-dim)",
                }}
              >
                No transcript segments found matching your filters.
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                {filteredSegments.map((segment, idx) => (
                  <div
                    key={segment.id || idx}
                    style={{
                      padding: "16px 20px",
                      background: segment.isAi
                        ? "rgba(56, 189, 248, 0.04)"
                        : "rgba(255, 255, 255, 0.02)",
                      border: `1px solid ${
                        segment.isAi ? "rgba(56, 189, 248, 0.2)" : "var(--line)"
                      }`,
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                      position: "relative",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        {segment.isAi ? (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              fontFamily: "var(--font-mono)",
                              fontSize: "11px",
                              fontWeight: 500,
                              color: "#38bdf8",
                              letterSpacing: "0.1em",
                              textTransform: "uppercase",
                            }}
                          >
                            <Bot size={13} /> Lexis AI
                          </span>
                        ) : (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              fontFamily: "var(--font-mono)",
                              fontSize: "11px",
                              fontWeight: 500,
                              color: "var(--text)",
                              letterSpacing: "0.1em",
                              textTransform: "uppercase",
                            }}
                          >
                            <User size={13} /> {segment.speakerName || "Speaker"}
                          </span>
                        )}

                        <span
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "10px",
                            letterSpacing: "0.15em",
                            color: "var(--text-dimmer)",
                          }}
                        >
                          [{fmtTime(segment.startTime)} - {fmtTime(segment.endTime)}]
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopySnippet(segment.content, idx)}
                        style={{
                          background: "transparent",
                          border: "none",
                          color: copiedIndex === idx ? "#4ade80" : "var(--text-dimmer)",
                          cursor: "pointer",
                          padding: "2px",
                        }}
                        title="Copy text"
                      >
                        {copiedIndex === idx ? <Check size={12} /> : <Copy size={12} />}
                      </button>
                    </div>

                    <p
                      style={{
                        fontFamily: "var(--font-display)",
                        fontSize: "14px",
                        lineHeight: 1.6,
                        color: segment.isAi ? "#e0f2fe" : "var(--text)",
                        fontWeight: 300,
                      }}
                    >
                      {segment.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: AI Telemetry & Inspector Drawer */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "24px",
              position: "sticky",
              top: "90px",
            }}
          >
            {/* Inspector Summary Card */}
            <div
              style={{
                padding: "24px",
                border: "1px solid var(--line)",
                background: "rgba(255, 255, 255, 0.02)",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "11px",
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: "#38bdf8",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Activity size={14} /> AI Telemetry Observatory
              </div>

              {/* Stats Grid */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px",
                }}
              >
                <div
                  style={{
                    padding: "12px",
                    background: "var(--fill-ghost)",
                    border: "1px solid var(--line)",
                  }}
                >
                  <span
                    style={{
                      display: "block",
                      fontFamily: "var(--font-mono)",
                      fontSize: "10px",
                      color: "var(--text-dimmer)",
                      textTransform: "uppercase",
                    }}
                  >
                    Avg Latency
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "18px",
                      fontWeight: 500,
                      color: "var(--text)",
                      marginTop: "4px",
                      display: "block",
                    }}
                  >
                    {avgLatency}ms
                  </span>
                </div>

                <div
                  style={{
                    padding: "12px",
                    background: "var(--fill-ghost)",
                    border: "1px solid var(--line)",
                  }}
                >
                  <span
                    style={{
                      display: "block",
                      fontFamily: "var(--font-mono)",
                      fontSize: "10px",
                      color: "var(--text-dimmer)",
                      textTransform: "uppercase",
                    }}
                  >
                    AI Calls
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "18px",
                      fontWeight: 500,
                      color: "var(--text)",
                      marginTop: "4px",
                      display: "block",
                    }}
                  >
                    {call?.aiUsages?.length ?? 0}
                  </span>
                </div>

                <div
                  style={{
                    padding: "12px",
                    background: "var(--fill-ghost)",
                    border: "1px solid var(--line)",
                  }}
                >
                  <span
                    style={{
                      display: "block",
                      fontFamily: "var(--font-mono)",
                      fontSize: "10px",
                      color: "var(--text-dimmer)",
                      textTransform: "uppercase",
                    }}
                  >
                    Total Tokens
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "18px",
                      fontWeight: 500,
                      color: "var(--text)",
                      marginTop: "4px",
                      display: "block",
                    }}
                  >
                    {totalTokens.toLocaleString()}
                  </span>
                </div>

                <div
                  style={{
                    padding: "12px",
                    background: "var(--fill-ghost)",
                    border: "1px solid var(--line)",
                  }}
                >
                  <span
                    style={{
                      display: "block",
                      fontFamily: "var(--font-mono)",
                      fontSize: "10px",
                      color: "var(--text-dimmer)",
                      textTransform: "uppercase",
                    }}
                  >
                    Est. Cost
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "18px",
                      fontWeight: 500,
                      color: "#4ade80",
                      marginTop: "4px",
                      display: "block",
                    }}
                  >
                    ${totalCost.toFixed(4)}
                  </span>
                </div>
              </div>
            </div>

            {/* Agent Events Log */}
            <div
              style={{
                padding: "20px",
                border: "1px solid var(--line)",
                background: "rgba(255, 255, 255, 0.02)",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "11px",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  color: "var(--text-dim)",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Cpu size={14} /> Agent Gate Events
              </div>

              {(call?.agentEvents ?? []).length === 0 ? (
                <p
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "11px",
                    color: "var(--text-dimmer)",
                  }}
                >
                  No wake events triggered during this session.
                </p>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    maxHeight: "340px",
                    overflowY: "auto",
                  }}
                >
                  {(call?.agentEvents ?? []).map((ev) => (
                    <div
                      key={ev.id}
                      style={{
                        padding: "10px 12px",
                        background: "var(--fill-ghost)",
                        borderLeft: "2px solid #38bdf8",
                        display: "flex",
                        flexDirection: "column",
                        gap: "4px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontFamily: "var(--font-mono)",
                          fontSize: "11px",
                        }}
                      >
                        <span style={{ color: "#38bdf8", fontWeight: 500 }}>
                          {ev.eventType}
                        </span>
                        <span style={{ color: "var(--text-dimmer)" }}>
                          {ev.latencyMs ? `${Math.round(ev.latencyMs)}ms` : ""}
                        </span>
                      </div>
                      {ev.model && (
                        <span
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "10px",
                            color: "var(--text-dimmer)",
                          }}
                        >
                          Model: {ev.model}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
