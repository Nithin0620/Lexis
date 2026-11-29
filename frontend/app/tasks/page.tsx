"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getToken, calls as callsApi } from "@/lib/api";
import LexisNav from "@/app/components/LexisNav";
import {
  CheckSquare,
  Square,
  Calendar,
  User,
  ExternalLink,
  Filter,
} from "lucide-react";

interface Task {
  id: string;
  index: number;
  callId: string;
  roomName: string;
  roomCode: string;
  meetingDate: string;
  text: string;
  assignee?: string | null;
  dueDate?: string | null;
  done: boolean;
}

type FilterType = "all" | "pending" | "done";

export default function TasksPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) { router.push("/login"); return; }
    async function load() {
      try {
        const { data } = await callsApi.tasks();
        setTasks((data as { tasks: Task[] }).tasks ?? []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  async function handleToggle(task: Task) {
    setTogglingId(task.id);
    try {
      await callsApi.toggleTask(task.callId, task.id, !task.done);
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t))
      );
    } catch (e) {
      console.error(e);
    } finally {
      setTogglingId(null);
    }
  }

  const filtered = tasks.filter((t) => {
    if (filter === "pending") return !t.done;
    if (filter === "done") return t.done;
    return true;
  });

  const pendingCount = tasks.filter((t) => !t.done).length;
  const doneCount = tasks.filter((t) => t.done).length;

  return (
    <div style={{ minHeight: "100svh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <LexisNav />
      <main style={{ flex: 1, maxWidth: "960px", width: "100%", margin: "0 auto", padding: "clamp(24px,3.5vw,48px) var(--gutter)", display: "flex", flexDirection: "column", gap: "28px" }}>

        {/* Header */}
        <div style={{ borderBottom: "1px solid var(--line)", paddingBottom: "24px" }}>
          <span className="chip">[ Action Items Hub ]</span>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 200, fontSize: "clamp(28px,3.5vw,48px)", marginTop: "12px", lineHeight: 1.1 }}>
            All Tasks
          </h1>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--text-dim)", marginTop: "6px" }}>
            {pendingCount} pending · {doneCount} completed · aggregated from all meeting summaries
          </p>
        </div>

        {/* Filter Pills */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Filter size={14} style={{ color: "var(--text-dimmer)" }} />
          {(["all", "pending", "done"] as FilterType[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={filter === f ? "btn btn--solid btn--sm" : "btn btn--ghost btn--sm"}
              style={{
                padding: "6px 16px",
                fontSize: "11px",
                letterSpacing: "0.1em",
                background: filter === f ? "var(--text)" : undefined,
                color: filter === f ? "var(--bg)" : undefined,
              }}
            >
              {f.toUpperCase()}
              {f === "pending" && pendingCount > 0 && (
                <span style={{ marginLeft: "6px", background: "#fbbf24", color: "#000", borderRadius: "10px", padding: "1px 6px", fontSize: "10px" }}>
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Task List */}
        {loading ? (
          <div style={{ padding: "80px 0", textAlign: "center", fontFamily: "var(--font-mono)", fontSize: "12px", letterSpacing: "0.15em", color: "var(--text-dim)" }}>
            LOADING TASKS...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: "80px 24px", border: "1px dashed var(--line)", textAlign: "center", fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--text-dim)" }}>
            {filter === "all" ? "No action items found across your meetings." : `No ${filter} tasks.`}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
            {filtered.map((task) => (
              <div
                key={task.id}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "14px",
                  padding: "16px 18px",
                  background: task.done ? "rgba(255,255,255,0.01)" : "rgba(255,255,255,0.03)",
                  border: "1px solid var(--line)",
                  borderLeftColor: task.done ? "var(--line)" : "#fbbf24",
                  borderLeftWidth: "2px",
                  opacity: task.done ? 0.55 : 1,
                  transition: "opacity 0.2s ease",
                }}
              >
                {/* Checkbox */}
                <button
                  onClick={() => handleToggle(task)}
                  disabled={togglingId === task.id}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: task.done ? "#4ade80" : "var(--text-dim)", flexShrink: 0, marginTop: "1px", padding: 0 }}
                >
                  {task.done ? <CheckSquare size={18} /> : <Square size={18} />}
                </button>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontFamily: "var(--font-display)", fontSize: "14px", lineHeight: 1.5, textDecoration: task.done ? "line-through" : "none", color: task.done ? "var(--text-dimmer)" : "var(--text)" }}>
                    {task.text}
                  </p>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "8px" }}>
                    {task.assignee && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-dim)" }}>
                        <User size={11} /> {task.assignee}
                      </span>
                    )}
                    {task.dueDate && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontFamily: "var(--font-mono)", fontSize: "11px", color: new Date(task.dueDate) < new Date() && !task.done ? "#f87171" : "var(--text-dim)" }}>
                        <Calendar size={11} /> Due {task.dueDate}
                      </span>
                    )}
                    <Link
                      href={`/calls/${task.callId}/summary`}
                      style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-dimmer)", textDecoration: "none" }}
                    >
                      <ExternalLink size={11} /> {task.roomName}
                    </Link>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: "10px", color: "var(--text-dimmer)" }}>
                      {new Date(task.meetingDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
