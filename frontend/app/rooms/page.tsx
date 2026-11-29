"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getToken, rooms as roomsApi } from "@/lib/api";
import LexisNav from "@/app/components/LexisNav";
import {
  Plus,
  Copy,
  Check,
  Video,
  Settings,
  Sparkles,
  Users,
  Search,
  SlidersHorizontal,
} from "lucide-react";

interface Room {
  id: string;
  name: string;
  code: string;
  isPrivate: boolean;
  aiEnabled: boolean;
  aiPrompt?: string;
  createdAt: string;
  creator?: {
    id: string;
    name: string;
    avatar?: string;
  };
  _count?: {
    members: number;
  };
}

export default function RoomsHubPage() {
  const router = useRouter();
  const [roomList, setRoomList] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  /* Modal state */
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiEnabled, setAiEnabled] = useState(true);
  const [isPrivate, setIsPrivate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    loadRooms();
  }, [router]);

  async function loadRooms() {
    setLoading(true);
    try {
      const { data } = await roomsApi.list();
      setRoomList((data as { rooms: Room[] }).rooms ?? []);
    } catch (err) {
      console.error("Failed to load rooms:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setError("");

    try {
      await roomsApi.create(name.trim(), aiPrompt.trim() || undefined, aiEnabled);
      setShowCreate(false);
      setName("");
      setAiPrompt("");
      setAiEnabled(true);
      setIsPrivate(false);
      await loadRooms();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string; message?: string } } };
      setError(e?.response?.data?.error || e?.response?.data?.message || "Failed to create room.");
    } finally {
      setCreating(false);
    }
  }

  function handleCopyLink(code: string) {
    const url = `${window.location.origin}/room/${code}/lobby`;
    navigator.clipboard.writeText(url);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  const filteredRooms = roomList.filter((r) => {
    const q = searchQuery.toLowerCase();
    return r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q);
  });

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
          maxWidth: "1200px",
          width: "100%",
          margin: "0 auto",
          padding: "clamp(24px, 3.5vw, 48px) var(--gutter)",
          display: "flex",
          flexDirection: "column",
          gap: "32px",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "20px",
            borderBottom: "1px solid var(--line)",
            paddingBottom: "24px",
          }}
        >
          <div>
            <span className="chip">[ Workspace Rooms ]</span>
            <h1
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 200,
                fontSize: "clamp(28px, 3.5vw, 48px)",
                marginTop: "12px",
                lineHeight: 1.1,
              }}
            >
              Meeting Spaces
            </h1>
            <p
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "12px",
                color: "var(--text-dim)",
                marginTop: "6px",
                letterSpacing: "0.05em",
              }}
            >
              Manage persistent rooms, customize AI agent instructions, and configure team settings.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="btn btn--solid"
            style={{
              padding: "14px 24px",
              background: "var(--text)",
              color: "var(--bg)",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Plus size={16} />
            <span>CREATE ROOM</span>
          </button>
        </div>

        {/* Search bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            background: "var(--fill-ghost)",
            border: "1px solid var(--line)",
            padding: "12px 18px",
          }}
        >
          <Search size={16} style={{ color: "var(--text-dimmer)" }} />
          <input
            type="text"
            placeholder="Search rooms by name or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              background: "transparent",
              border: "none",
              outline: "none",
              fontFamily: "var(--font-mono)",
              fontSize: "13px",
              color: "var(--text)",
              width: "100%",
            }}
          />
        </div>

        {/* Room Grid */}
        {loading ? (
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              letterSpacing: "0.15em",
              color: "var(--text-dim)",
              padding: "48px 0",
              textAlign: "center",
            }}
          >
            LOADING ROOMS...
          </div>
        ) : filteredRooms.length === 0 ? (
          <div
            style={{
              padding: "64px 24px",
              border: "1px dashed var(--line-strong)",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "16px",
            }}
          >
            <p
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "13px",
                color: "var(--text-dim)",
                letterSpacing: "0.1em",
              }}
            >
              {searchQuery ? "No matching rooms found." : "No rooms found. Create your first room to get started."}
            </p>
            {!searchQuery && (
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="btn btn--ghost btn--sm"
              >
                + New Room
              </button>
            )}
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
              gap: "20px",
            }}
          >
            {filteredRooms.map((room) => (
              <div
                key={room.id}
                style={{
                  border: "1px solid var(--line)",
                  background: "rgba(255, 255, 255, 0.02)",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                  position: "relative",
                  transition: "border-color 0.2s ease",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <h2
                      style={{
                        fontFamily: "var(--font-display)",
                        fontWeight: 300,
                        fontSize: "18px",
                        lineHeight: 1.2,
                        color: "var(--text)",
                      }}
                    >
                      {room.name}
                    </h2>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        marginTop: "4px",
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "11px",
                          letterSpacing: "0.15em",
                          color: "var(--text-dim)",
                          textTransform: "uppercase",
                        }}
                      >
                        {room.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyLink(room.code)}
                        style={{
                          background: "transparent",
                          border: "none",
                          color: copiedCode === room.code ? "#4ade80" : "var(--text-dimmer)",
                          cursor: "pointer",
                          padding: "2px",
                          display: "inline-flex",
                          alignItems: "center",
                        }}
                        title="Copy Lobby Link"
                      >
                        {copiedCode === room.code ? <Check size={12} /> : <Copy size={12} />}
                      </button>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "6px" }}>
                    {room.aiEnabled && (
                      <span
                        className="chip"
                        style={{
                          fontSize: "10px",
                          padding: "4px 8px",
                          color: "#38bdf8",
                          borderColor: "rgba(56, 189, 248, 0.2)",
                        }}
                      >
                        <Sparkles size={10} style={{ display: "inline", marginRight: "3px" }} /> AI
                      </span>
                    )}
                    {room.isPrivate && (
                      <span className="chip" style={{ fontSize: "10px", padding: "4px 8px" }}>
                        Private
                      </span>
                    )}
                  </div>
                </div>

                {room.aiPrompt && (
                  <p
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "11px",
                      color: "var(--text-dim)",
                      background: "rgba(0, 0, 0, 0.3)",
                      padding: "8px 10px",
                      borderLeft: "2px solid #38bdf8",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    AI: &quot;{room.aiPrompt}&quot;
                  </p>
                )}

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    fontFamily: "var(--font-mono)",
                    fontSize: "11px",
                    color: "var(--text-dimmer)",
                    marginTop: "auto",
                    paddingTop: "12px",
                    borderTop: "1px solid var(--line)",
                  }}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <Users size={12} /> {room._count?.members ?? 1} members
                  </span>
                  <span>•</span>
                  <span>{new Date(room.createdAt).toLocaleDateString()}</span>
                </div>

                {/* Actions */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: "8px" }}>
                  <Link
                    href={`/room/${room.code}/lobby`}
                    className="btn btn--solid"
                    style={{
                      padding: "10px 14px",
                      fontSize: "11px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      textDecoration: "none",
                    }}
                  >
                    <Video size={13} /> Lobby
                  </Link>
                  <Link
                    href={`/room/${room.code}`}
                    className="btn btn--ghost"
                    style={{
                      padding: "10px 14px",
                      fontSize: "11px",
                      textDecoration: "none",
                    }}
                    title="Direct Join"
                  >
                    Join
                  </Link>
                  <Link
                    href={`/rooms/${room.id}/settings`}
                    className="btn btn--ghost"
                    style={{
                      padding: "10px 12px",
                      color: "var(--text-dim)",
                      textDecoration: "none",
                    }}
                    title="Room Settings & AI Persona"
                  >
                    <SlidersHorizontal size={14} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Create Modal */}
      {showCreate && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCreate(false);
          }}
        >
          <div className="modal-box fade-in-up" style={{ maxWidth: "520px", width: "90%" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "24px",
              }}
            >
              <span className="chip">[ New Room Space ]</span>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--text-dim)",
                  cursor: "pointer",
                  fontFamily: "var(--font-mono)",
                  fontSize: "18px",
                }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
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
                  placeholder="e.g. Architecture Sync, Sprint Retro"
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
                  AI Persona / System Prompt (Optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. You are a senior software architect assisting during code reviews. Be concise and reference standard design patterns."
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "12px 16px",
                    background: "rgba(0,0,0,0.4)",
                    border: "1px solid var(--line-strong)",
                    color: "var(--text)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "12px",
                    outline: "none",
                    resize: "vertical",
                  }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "12px 16px",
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
                    Enable AI Voice Agent
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "11px",
                      color: "var(--text-dim)",
                    }}
                  >
                    Lexis AI joins as an autonomous participant
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={aiEnabled}
                  onChange={(e) => setAiEnabled(e.target.checked)}
                  style={{ width: "18px", height: "18px", cursor: "pointer" }}
                />
              </div>

              {error && (
                <p
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "12px",
                    color: "rgba(248, 113, 113, 0.9)",
                  }}
                >
                  {error}
                </p>
              )}

              <div style={{ display: "flex", gap: "12px", marginTop: "12px" }}>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="btn btn--ghost"
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="btn btn--solid"
                  style={{ flex: 1, background: "var(--text)", color: "var(--bg)" }}
                >
                  {creating ? "Creating..." : "Create Room"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
