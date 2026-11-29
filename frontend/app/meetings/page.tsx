"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getToken, calls as callsApi } from "@/lib/api";
import LexisNav from "@/app/components/LexisNav";
import {
  Search,
  Calendar,
  Clock,
  Users,
  CheckSquare,
  FileText,
  Layers,
  Video,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";

interface Participant {
  id: string;
  userId: string;
  name: string;
  avatar?: string | null;
}

interface Meeting {
  id: string;
  roomName: string;
  roomCode: string;
  roomId?: string;
  startedAt: string;
  endedAt?: string | null;
  status: string;
  duration?: number | null;
  overview?: string | null;
  decisionsCount: number;
  actionItemsCount: number;
  mySpeakingSeconds: number;
  myWordsSpoken: number;
  participants: Participant[];
}

function fmtDuration(sec?: number | null): string {
  if (!sec) return "—";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec % 60}s`;
  return `${sec}s`;
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function MeetingsPage() {
  const router = useRouter();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const fetchMeetings = useCallback(async () => {
    if (!getToken()) { router.push("/login"); return; }
    setLoading(true);
    try {
      const { data } = await callsApi.history({ q: debouncedSearch || undefined, page, limit: 12 });
      const d = data as { calls: Meeting[]; total: number; totalPages: number };
      setMeetings(d.calls ?? []);
      setTotal(d.total ?? 0);
      setTotalPages(d.totalPages ?? 1);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page, router]);

  useEffect(() => { fetchMeetings(); }, [fetchMeetings]);

  return (
    <div style={{ minHeight: "100svh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <LexisNav />
      <main style={{ flex: 1, maxWidth: "1280px", width: "100%", margin: "0 auto", padding: "clamp(24px,3.5vw,48px) var(--gutter)", display: "flex", flexDirection: "column", gap: "28px" }}>

        {/* Header */}
        <div style={{ borderBottom: "1px solid var(--line)", paddingBottom: "24px" }}>
          <span className="chip">[ Meeting Vault ]</span>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 200, fontSize: "clamp(28px,3.5vw,48px)", marginTop: "12px", lineHeight: 1.1 }}>
            All Meetings
          </h1>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--text-dim)", marginTop: "6px" }}>
            {total} meeting{total !== 1 ? "s" : ""} • Full-text search across names and summaries
          </p>
        </div>

        {/* Search */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px", background: "var(--fill-ghost)", border: "1px solid var(--line)", padding: "12px 18px" }}>
          <Search size={16} style={{ color: "var(--text-dimmer)", flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Search by room name, code, or summary content..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ background: "transparent", border: "none", outline: "none", fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--text)", width: "100%" }}
          />
        </div>

        {/* Grid */}
        {loading ? (
          <div style={{ padding: "80px 0", textAlign: "center", fontFamily: "var(--font-mono)", fontSize: "12px", letterSpacing: "0.15em", color: "var(--text-dim)" }}>
            RETRIEVING MEETINGS...
          </div>
        ) : meetings.length === 0 ? (
          <div style={{ padding: "80px 24px", border: "1px dashed var(--line)", textAlign: "center", fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--text-dim)" }}>
            {debouncedSearch ? `No meetings matching "${debouncedSearch}"` : "No meetings found. Start a call to record your first meeting."}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "16px" }}>
            {meetings.map((m) => (
              <div key={m.id} style={{ border: "1px solid var(--line)", background: "rgba(255,255,255,0.02)", padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
                {/* Title row */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                  <div>
                    <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 300, fontSize: "17px", lineHeight: 1.2 }}>{m.roomName}</h2>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: "11px", letterSpacing: "0.14em", color: "var(--text-dimmer)", textTransform: "uppercase" }}>{m.roomCode}</span>
                  </div>
                  <span className="chip" style={{ fontSize: "10px", padding: "3px 8px", flexShrink: 0, color: m.status === "active" ? "#4ade80" : "var(--text-dim)" }}>
                    {m.status}
                  </span>
                </div>

                {/* Overview snippet */}
                {m.overview && (
                  <p style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-dim)", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", borderLeft: "2px solid var(--line-strong)", paddingLeft: "10px" }}>
                    {m.overview}
                  </p>
                )}

                {/* Meta pills */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-dimmer)" }}>
                    <Calendar size={12} /> {fmtDate(m.startedAt)}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-dimmer)" }}>
                    <Clock size={12} /> {fmtDuration(m.duration)}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-dimmer)" }}>
                    <Users size={12} /> {m.participants.length}
                  </span>
                  {m.actionItemsCount > 0 && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontFamily: "var(--font-mono)", fontSize: "11px", color: "#fbbf24" }}>
                      <CheckSquare size={12} /> {m.actionItemsCount} tasks
                    </span>
                  )}
                  {m.decisionsCount > 0 && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontFamily: "var(--font-mono)", fontSize: "11px", color: "#38bdf8" }}>
                      <Sparkles size={12} /> {m.decisionsCount} decisions
                    </span>
                  )}
                </div>

                {/* Participant avatars */}
                {m.participants.length > 0 && (
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    {m.participants.slice(0, 5).map((p) => (
                      <div key={p.id} title={p.name} style={{ width: "24px", height: "24px", borderRadius: "50%", background: "var(--fill-solid)", border: "1px solid var(--line-strong)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-mono)", fontSize: "10px", overflow: "hidden", flexShrink: 0 }}>
                        {p.avatar ? <img src={p.avatar} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : p.name.charAt(0).toUpperCase()}
                      </div>
                    ))}
                    {m.participants.length > 5 && (
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: "10px", color: "var(--text-dimmer)" }}>+{m.participants.length - 5}</span>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: "6px", marginTop: "auto", paddingTop: "10px", borderTop: "1px solid var(--line)" }}>
                  <Link href={`/calls/${m.id}/summary`} className="btn btn--ghost" style={{ padding: "8px 10px", fontSize: "11px", textDecoration: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                    <FileText size={12} /> Summary
                  </Link>
                  <Link href={`/calls/${m.id}/transcript`} className="btn btn--solid" style={{ padding: "8px 10px", fontSize: "11px", background: "var(--text)", color: "var(--bg)", textDecoration: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                    <Layers size={12} /> Transcript
                  </Link>
                  {m.roomCode && (
                    <Link href={`/room/${m.roomCode}/lobby`} className="btn btn--ghost" title="Rejoin Room" style={{ padding: "8px 10px", fontSize: "11px", textDecoration: "none", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Video size={12} />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "16px", paddingTop: "16px" }}>
            <button className="btn btn--ghost btn--sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <ChevronLeft size={14} /> Prev
            </button>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--text-dim)" }}>
              {page} / {totalPages}
            </span>
            <button className="btn btn--ghost btn--sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              Next <ChevronRight size={14} />
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
