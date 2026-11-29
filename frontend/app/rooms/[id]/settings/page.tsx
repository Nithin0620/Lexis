"use client";

import { use, useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getToken, getUser, rooms as roomsApi } from "@/lib/api";
import LexisNav from "@/app/components/LexisNav";
import {
  Sparkles,
  ArrowLeft,
  Trash2,
  Save,
  Check,
  Shield,
  Bot,
  Users,
} from "lucide-react";

const PERSONA_PRESETS = [
  {
    title: "Tech Lead",
    prompt:
      "You are a pragmatic Tech Lead. Focus on architectural soundness, performance tradeoffs, and simplicity. Answer concisely and cite specific engineering patterns.",
  },
  {
    title: "Agile Facilitator",
    prompt:
      "You are an Agile Facilitator. Keep the discussion focused on goals, identify blockers, record clear action items with assignees, and prevent tangents.",
  },
  {
    title: "Executive Advisor",
    prompt:
      "You are an Executive Advisor. Prioritize business impact, ROI, client deliverables, and strategic risk over low-level implementation details.",
  },
  {
    title: "Socratic Inquirer",
    prompt:
      "You are a Socratic mentor. When addressed, ask thoughtful, clarifying questions that expose unspoken assumptions and explore edge cases.",
  },
];

interface Member {
  id: string;
  role: string;
  user: {
    id: string;
    name: string;
    avatar?: string;
  };
}

interface RoomData {
  id: string;
  name: string;
  code: string;
  createdBy: string;
  isPrivate: boolean;
  aiEnabled: boolean;
  aiPrompt?: string | null;
  members: Member[];
}

export default function RoomSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState<{ id?: string } | null>(null);
  const [room, setRoom] = useState<RoomData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  /* Form state */
  const [name, setName] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [aiPrompt, setAiPrompt] = useState("");

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    const u = getUser();
    if (u) setCurrentUser(u as { id?: string });

    async function fetchRoom() {
      try {
        const { data } = await roomsApi.get(id);
        const r = (data as { room: RoomData }).room;
        setRoom(r);
        setName(r.name);
        setIsPrivate(r.isPrivate);
        setAiEnabled(r.aiEnabled);
        setAiPrompt(r.aiPrompt || "");
      } catch (err: unknown) {
        const e = err as { response?: { data?: { error?: string } } };
        setMessage({
          type: "error",
          text: e?.response?.data?.error || "Failed to load room details.",
        });
      } finally {
        setLoading(false);
      }
    }

    fetchRoom();
  }, [id, router]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setMessage(null);

    try {
      await roomsApi.update(id, {
        name: name.trim(),
        isPrivate,
        aiEnabled,
        aiPrompt: aiPrompt.trim() || undefined,
      });
      setMessage({ type: "success", text: "Room settings updated successfully." });
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setMessage({
        type: "error",
        text: e?.response?.data?.error || "Failed to update room.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Are you sure you want to permanently delete this room? This action cannot be undone.")) {
      return;
    }
    setDeleting(true);
    try {
      await roomsApi.delete(id);
      router.push("/rooms");
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setMessage({
        type: "error",
        text: e?.response?.data?.error || "Failed to delete room.",
      });
      setDeleting(false);
    }
  }

  const isHost = !currentUser?.id || !room?.createdBy || currentUser.id === room.createdBy;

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
          maxWidth: "1000px",
          width: "100%",
          margin: "0 auto",
          padding: "clamp(24px, 3.5vw, 48px) var(--gutter)",
          display: "flex",
          flexDirection: "column",
          gap: "32px",
        }}
      >
        {/* Navigation & Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Link
            href="/rooms"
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
            <ArrowLeft size={14} /> Back to Rooms
          </Link>

          <span className="chip" style={{ fontSize: "11px" }}>
            CODE: {room?.code?.toUpperCase() ?? "..."}
          </span>
        </div>

        <div>
          <span className="chip">[ Room Studio ]</span>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 200,
              fontSize: "clamp(28px, 3.5vw, 44px)",
              marginTop: "12px",
              lineHeight: 1.1,
            }}
          >
            {loading ? "Loading Room..." : room?.name}
          </h1>
          <p
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              color: "var(--text-dim)",
              marginTop: "6px",
            }}
          >
            Configure room parameters and instruct the autonomous AI voice persona for meetings in this space.
          </p>
        </div>

        {message && (
          <div
            style={{
              padding: "14px 18px",
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
              background:
                message.type === "success"
                  ? "rgba(34, 197, 94, 0.1)"
                  : "rgba(239, 68, 68, 0.1)",
              border: `1px solid ${
                message.type === "success"
                  ? "rgba(34, 197, 94, 0.3)"
                  : "rgba(239, 68, 68, 0.3)"
              }`,
              color: message.type === "success" ? "#86efac" : "#fca5a5",
            }}
          >
            {message.type === "success" ? <Check size={16} /> : null}
            <span>{message.text}</span>
          </div>
        )}

        <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          {/* General Section */}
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
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 300,
                fontSize: "18px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Shield size={18} /> General Configuration
            </h2>

            <div>
              <label
                style={{
                  display: "block",
                  fontFamily: "var(--font-mono)",
                  fontSize: "11px",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  color: "var(--text-dim)",
                  marginBottom: "8px",
                }}
              >
                Room Name
              </label>
              <input
                type="text"
                required
                disabled={!isHost}
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  background: "rgba(0,0,0,0.4)",
                  border: "1px solid var(--line-strong)",
                  color: "var(--text)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "13px",
                  outline: "none",
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 18px",
                background: "var(--fill-ghost)",
                border: "1px solid var(--line)",
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "12px",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                  }}
                >
                  Private Room Access
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "11px",
                    color: "var(--text-dim)",
                    marginTop: "2px",
                  }}
                >
                  Require members to be explicitly added before joining
                </div>
              </div>
              <input
                type="checkbox"
                disabled={!isHost}
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                style={{ width: "18px", height: "18px", cursor: isHost ? "pointer" : "not-allowed" }}
              />
            </div>
          </div>

          {/* AI Voice Persona Section */}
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
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 300,
                  fontSize: "18px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  color: "#38bdf8",
                }}
              >
                <Bot size={18} /> AI Voice Persona Studio
              </h2>

              <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "11px",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: "var(--text-dim)",
                  }}
                >
                  AI Active
                </span>
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={aiEnabled}
                  onChange={(e) => setAiEnabled(e.target.checked)}
                  style={{ width: "16px", height: "16px" }}
                />
              </label>
            </div>

            <p
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "12px",
                color: "var(--text-dim)",
                lineHeight: 1.5,
              }}
            >
              Tailor how the voice AI acts during meetings in this room. You can define its role, tone, knowledge domains, or select one of the presets below.
            </p>

            {/* Presets */}
            {isHost && (
              <div>
                <span
                  style={{
                    display: "block",
                    fontFamily: "var(--font-mono)",
                    fontSize: "11px",
                    letterSpacing: "0.15em",
                    textTransform: "uppercase",
                    color: "var(--text-dimmer)",
                    marginBottom: "10px",
                  }}
                >
                  Quick Persona Presets
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {PERSONA_PRESETS.map((preset) => (
                    <button
                      key={preset.title}
                      type="button"
                      onClick={() => setAiPrompt(preset.prompt)}
                      className="btn btn--ghost btn--sm"
                      style={{
                        padding: "8px 14px",
                        fontSize: "11px",
                        letterSpacing: "0.1em",
                      }}
                    >
                      <Sparkles size={11} style={{ marginRight: "4px" }} />
                      {preset.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label
                style={{
                  display: "block",
                  fontFamily: "var(--font-mono)",
                  fontSize: "11px",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  color: "var(--text-dim)",
                  marginBottom: "8px",
                }}
              >
                Custom System Prompt
              </label>
              <textarea
                rows={5}
                disabled={!isHost || !aiEnabled}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="e.g. You are assisting a product design review. Keep advice human-centered and avoid jargon."
                style={{
                  width: "100%",
                  padding: "14px 16px",
                  background: "rgba(0,0,0,0.4)",
                  border: "1px solid var(--line-strong)",
                  color: "var(--text)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                  lineHeight: 1.6,
                  outline: "none",
                  resize: "vertical",
                  opacity: aiEnabled ? 1 : 0.4,
                }}
              />
            </div>
          </div>

          {/* Members List */}
          {room?.members && room.members.length > 0 && (
            <div
              style={{
                padding: "24px",
                border: "1px solid var(--line)",
                background: "rgba(255, 255, 255, 0.02)",
              }}
            >
              <h2
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 300,
                  fontSize: "18px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  marginBottom: "16px",
                }}
              >
                <Users size={18} /> Room Members ({room.members.length})
              </h2>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {room.members.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 14px",
                      background: "var(--fill-ghost)",
                      border: "1px solid var(--line)",
                    }}
                  >
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: "13px" }}>
                      {m.user?.name || "Participant"}
                    </span>
                    <span
                      className="chip"
                      style={{
                        fontSize: "10px",
                        padding: "3px 8px",
                        textTransform: "uppercase",
                      }}
                    >
                      {m.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Footer */}
          {isHost && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "16px",
                paddingTop: "12px",
              }}
            >
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="btn btn--ghost"
                style={{
                  borderColor: "rgba(239, 68, 68, 0.4)",
                  color: "#f87171",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Trash2 size={14} />
                <span>{deleting ? "DELETING..." : "DELETE ROOM"}</span>
              </button>

              <button
                type="submit"
                disabled={saving}
                className="btn btn--solid"
                style={{
                  background: "var(--text)",
                  color: "var(--bg)",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "14px 28px",
                }}
              >
                <Save size={14} />
                <span>{saving ? "SAVING..." : "SAVE CHANGES"}</span>
              </button>
            </div>
          )}
        </form>
      </main>
    </div>
  );
}
