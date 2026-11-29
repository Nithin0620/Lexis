"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getToken, getUser, setUser as setStoredUser, auth as authApi, analytics, clearToken } from "@/lib/api";
import LexisNav from "@/app/components/LexisNav";
import {
  User,
  Mail,
  Shield,
  Save,
  Check,
  ArrowLeft,
  Volume2,
  Sparkles,
  BarChart3,
  Clock,
  LogOut,
} from "lucide-react";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar?: string | null;
  createdAt?: string;
}

interface LifetimeStats {
  totalMeetings: number;
  totalSpeakingSeconds: number;
  totalWordsSpoken: number;
  totalAiInteractions: number;
}

export default function ProfileSettingsPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [stats, setStats] = useState<LifetimeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  /* Client-side preferences */
  const [wakePhrase, setWakePhrase] = useState("Hey Lexis");
  const [noiseSuppression, setNoiseSuppression] = useState(true);
  const [preferredVoice, setPreferredVoice] = useState("alloy");

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }

    async function loadData() {
      try {
        const [meRes, statsRes] = await Promise.all([
          authApi.me().catch(() => null),
          analytics.me().catch(() => null),
        ]);

        if (meRes?.data?.user) {
          const u = meRes.data.user as unknown as UserProfile;
          setProfile(u);
          setName(u.name || "");
          setAvatar(u.avatar || "");
        } else {
          const local = getUser();
          if (local) {
            setProfile(local as unknown as UserProfile);
            setName((local.name as string) || "");
            setAvatar((local.avatar as string) || "");
          }
        }

        const lifetime = statsRes?.data?.lifetime as LifetimeStats | undefined;
        if (lifetime) {
          setStats(lifetime);
        }

        // Load local preferences
        if (typeof window !== "undefined") {
          const wp = localStorage.getItem("lexis_pref_wake_phrase");
          if (wp) setWakePhrase(wp);
          const pv = localStorage.getItem("lexis_pref_voice");
          if (pv) setPreferredVoice(pv);
        }
      } catch (err) {
        console.warn("Error loading profile:", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setMessage(null);

    try {
      const { data } = await authApi.updateProfile({
        name: name.trim(),
        avatar: avatar.trim() || undefined,
      });

      const updated = (data as { user: UserProfile }).user;
      setProfile(updated);
      setStoredUser(updated as unknown as Record<string, unknown>);

      // Save client preferences
      localStorage.setItem("lexis_pref_wake_phrase", wakePhrase);
      localStorage.setItem("lexis_pref_voice", preferredVoice);

      setMessage({ type: "success", text: "Profile and preferences updated successfully." });
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setMessage({
        type: "error",
        text: e?.response?.data?.error || "Failed to update profile.",
      });
    } finally {
      setSaving(false);
    }
  }

  function handleSignOut() {
    clearToken();
    router.push("/login");
  }

  function formatDuration(sec: number): string {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  }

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
          maxWidth: "960px",
          width: "100%",
          margin: "0 auto",
          padding: "clamp(24px, 3.5vw, 48px) var(--gutter)",
          display: "flex",
          flexDirection: "column",
          gap: "32px",
        }}
      >
        {/* Navigation */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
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

          <span className="chip">[ Account & Preferences ]</span>
        </div>

        {/* Title */}
        <div>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 200,
              fontSize: "clamp(28px, 3.5vw, 44px)",
              lineHeight: 1.1,
            }}
          >
            User Profile
          </h1>
          <p
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              color: "var(--text-dim)",
              marginTop: "6px",
            }}
          >
            Manage your personal identity, audio defaults, and view your platform metrics.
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

        {/* Lifetime Participation Snapshot */}
        {stats && (
          <div
            style={{
              padding: "24px",
              border: "1px solid var(--line)",
              background: "rgba(255, 255, 255, 0.02)",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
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
              <BarChart3 size={14} /> Lifetime Speaking Analytics
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "16px",
              }}
            >
              <div
                style={{
                  padding: "16px",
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
                  Meetings Attended
                </span>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "22px",
                    fontWeight: 500,
                    color: "var(--text)",
                    marginTop: "6px",
                    display: "block",
                  }}
                >
                  {stats.totalMeetings}
                </span>
              </div>

              <div
                style={{
                  padding: "16px",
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
                  Speaking Duration
                </span>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "22px",
                    fontWeight: 500,
                    color: "var(--text)",
                    marginTop: "6px",
                    display: "block",
                  }}
                >
                  {formatDuration(stats.totalSpeakingSeconds)}
                </span>
              </div>

              <div
                style={{
                  padding: "16px",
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
                  Words Spoken
                </span>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "22px",
                    fontWeight: 500,
                    color: "var(--text)",
                    marginTop: "6px",
                    display: "block",
                  }}
                >
                  {stats.totalWordsSpoken.toLocaleString()}
                </span>
              </div>

              <div
                style={{
                  padding: "16px",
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
                  AI Inquiries
                </span>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "22px",
                    fontWeight: 500,
                    color: "#38bdf8",
                    marginTop: "6px",
                    display: "block",
                  }}
                >
                  {stats.totalAiInteractions}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Profile Form */}
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          {/* Identity Section */}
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
              <User size={18} /> Identity & Credentials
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
                Display Name
              </label>
              <input
                type="text"
                required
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
                Email Address (Read-only)
              </label>
              <input
                type="email"
                disabled
                value={profile?.email || ""}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  background: "rgba(0,0,0,0.2)",
                  border: "1px solid var(--line)",
                  color: "var(--text-dimmer)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "13px",
                  cursor: "not-allowed",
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
                Avatar URL (Optional)
              </label>
              <input
                type="url"
                placeholder="https://example.com/avatar.png"
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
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
          </div>

          {/* Audio & Voice Defaults */}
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
              <Volume2 size={18} /> Meeting & Voice Preferences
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
                AI Voice Persona Output
              </label>
              <select
                value={preferredVoice}
                onChange={(e) => setPreferredVoice(e.target.value)}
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
              >
                <option value="alloy">OpenAI Alloy (Neutral / Balanced)</option>
                <option value="echo">OpenAI Echo (Warm / Conversational)</option>
                <option value="shimmer">OpenAI Shimmer (Clear / Crisp)</option>
                <option value="cartesia_sonic">Cartesia Sonic (Ultra-low latency)</option>
              </select>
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
                Default Wake Phrase
              </label>
              <input
                type="text"
                value={wakePhrase}
                onChange={(e) => setWakePhrase(e.target.value)}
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
              <span
                style={{
                  display: "block",
                  fontFamily: "var(--font-mono)",
                  fontSize: "11px",
                  color: "var(--text-dimmer)",
                  marginTop: "6px",
                }}
              >
                The AI gate triggers an LLM turn whenever this phrase is detected in finalized utterances.
              </span>
            </div>
          </div>

          {/* Action Row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "16px",
            }}
          >
            <button
              type="button"
              onClick={handleSignOut}
              className="btn btn--ghost"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                color: "#f87171",
                borderColor: "rgba(239, 68, 68, 0.4)",
              }}
            >
              <LogOut size={14} />
              <span>SIGN OUT</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="btn btn--solid"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "14px 32px",
                background: "var(--text)",
                color: "var(--bg)",
              }}
            >
              <Save size={14} />
              <span>{saving ? "SAVING..." : "SAVE SETTINGS"}</span>
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
