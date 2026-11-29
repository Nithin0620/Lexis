"use client";

import { use, useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getToken, getUser, rooms as roomsApi } from "@/lib/api";
import LexisNav from "@/app/components/LexisNav";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Volume2,
  Settings,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

interface MediaDeviceItem {
  deviceId: string;
  label: string;
}

export default function RoomLobbyPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const router = useRouter();

  const [user, setUser] = useState<{ name?: string; email?: string } | null>(null);
  const [roomInfo, setRoomInfo] = useState<{
    name: string;
    code: string;
    aiEnabled: boolean;
    isPrivate: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /* Media state */
  const [micEnabled, setMicEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceItem[]>([]);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceItem[]>([]);
  const [selectedAudioDevice, setSelectedAudioDevice] = useState<string>("");
  const [selectedVideoDevice, setSelectedVideoDevice] = useState<string>("");
  const [audioLevel, setAudioLevel] = useState<number>(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  /* Auth guard & fetch room info */
  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    const currentUser = getUser();
    if (currentUser) setUser(currentUser as { name?: string; email?: string });

    async function fetchRoom() {
      try {
        const { data } = await roomsApi.get(code);
        setRoomInfo(
          (data as { room: { name: string; code: string; aiEnabled: boolean; isPrivate: boolean } }).room
        );
      } catch (err: unknown) {
        const e = err as { response?: { data?: { error?: string } } };
        setError(e?.response?.data?.error || "Could not retrieve room details");
      } finally {
        setLoading(false);
      }
    }

    fetchRoom();
  }, [code, router]);

  /* Enumerate devices & request permissions */
  useEffect(() => {
    async function setupDevices() {
      try {
        // Request initial permission to get labeled devices
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: true,
        });
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        // Setup audio level meter
        setupAudioAnalyzer(stream);

        // List devices
        const devices = await navigator.mediaDevices.enumerateDevices();
        const mics = devices
          .filter((d) => d.kind === "audioinput")
          .map((d, i) => ({
            deviceId: d.deviceId,
            label: d.label || `Microphone ${i + 1}`,
          }));
        const cams = devices
          .filter((d) => d.kind === "videoinput")
          .map((d, i) => ({
            deviceId: d.deviceId,
            label: d.label || `Camera ${i + 1}`,
          }));

        setAudioDevices(mics);
        setVideoDevices(cams);
        if (mics.length > 0) setSelectedAudioDevice(mics[0].deviceId);
        if (cams.length > 0) setSelectedVideoDevice(cams[0].deviceId);
      } catch (err) {
        console.warn("Device access error in lobby:", err);
        // Fallback for audio-only or denied permissions
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });
          streamRef.current = audioOnly;
          setVideoEnabled(false);
          setupAudioAnalyzer(audioOnly);
        } catch {
          setMicEnabled(false);
          setVideoEnabled(false);
        }
      }
    }

    if (typeof window !== "undefined" && navigator.mediaDevices) {
      setupDevices();
    }

    return () => {
      // Cleanup streams on unmount
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, []);

  function setupAudioAnalyzer(stream: MediaStream) {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      function updateMeter() {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));
        animFrameRef.current = requestAnimationFrame(updateMeter);
      }

      updateMeter();
    } catch (e) {
      console.warn("Audio meter setup error:", e);
    }
  }

  /* Switch camera or microphone device */
  async function handleDeviceChange(audioId?: string, videoId?: string) {
    const aId = audioId ?? selectedAudioDevice;
    const vId = videoId ?? selectedVideoDevice;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }

    try {
      const constraints: MediaStreamConstraints = {
        audio: aId ? { deviceId: { exact: aId } } : true,
        video: vId ? { deviceId: { exact: vId } } : true,
      };
      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = newStream;

      if (videoRef.current && videoEnabled) {
        videoRef.current.srcObject = newStream;
      }
      newStream.getVideoTracks().forEach((t) => (t.enabled = videoEnabled));
      newStream.getAudioTracks().forEach((t) => (t.enabled = micEnabled));

      setupAudioAnalyzer(newStream);
    } catch (e) {
      console.warn("Error changing media devices:", e);
    }
  }

  function toggleMic() {
    if (streamRef.current) {
      const next = !micEnabled;
      streamRef.current.getAudioTracks().forEach((t) => (t.enabled = next));
      setMicEnabled(next);
      if (!next) setAudioLevel(0);
    }
  }

  function toggleVideo() {
    if (streamRef.current) {
      const next = !videoEnabled;
      streamRef.current.getVideoTracks().forEach((t) => (t.enabled = next));
      setVideoEnabled(next);
    }
  }

  function handleJoin() {
    // Navigate straight to the live room
    router.push(`/room/${code}`);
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
          maxWidth: "1140px",
          width: "100%",
          margin: "0 auto",
          padding: "clamp(24px, 3.5vw, 48px) var(--gutter)",
          display: "flex",
          flexDirection: "column",
          gap: "32px",
        }}
      >
        {/* Header navigation */}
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

          <span
            className="chip"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              borderColor: "var(--line)",
            }}
          >
            <ShieldCheck size={14} style={{ color: "#22c55e" }} /> Green Room Pre-flight
          </span>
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

        {/* Main Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: "clamp(24px, 3vw, 40px)",
            alignItems: "start",
          }}
        >
          {/* Left Column: Video Preview & Hardware Controls */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div
              style={{
                position: "relative",
                aspectRatio: "16 / 10",
                background: "rgba(255, 255, 255, 0.03)",
                border: "1px solid var(--line)",
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: "scaleX(-1)", // mirror view
                  display: videoEnabled ? "block" : "none",
                }}
              />

              {!videoEnabled && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "12px",
                    color: "var(--text-dim)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "13px",
                    letterSpacing: "0.1em",
                  }}
                >
                  <VideoOff size={36} strokeWidth={1.5} />
                  <span>CAMERA OFF</span>
                </div>
              )}

              {/* In-preview Floating Controls */}
              <div
                style={{
                  position: "absolute",
                  bottom: "16px",
                  left: "50%",
                  transform: "translateX(-50%)",
                  display: "flex",
                  gap: "12px",
                  background: "rgba(0, 0, 0, 0.65)",
                  backdropFilter: "blur(12px)",
                  padding: "6px 14px",
                  borderRadius: "40px",
                  border: "1px solid var(--line-strong)",
                  zIndex: 2,
                }}
              >
                <button
                  type="button"
                  onClick={toggleMic}
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "50%",
                    border: "none",
                    background: micEnabled ? "rgba(255,255,255,0.12)" : "#ef4444",
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    transition: "background 0.2s ease",
                  }}
                  title={micEnabled ? "Mute Microphone" : "Unmute Microphone"}
                >
                  {micEnabled ? <Mic size={18} /> : <MicOff size={18} />}
                </button>

                <button
                  type="button"
                  onClick={toggleVideo}
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "50%",
                    border: "none",
                    background: videoEnabled ? "rgba(255,255,255,0.12)" : "#ef4444",
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    transition: "background 0.2s ease",
                  }}
                  title={videoEnabled ? "Turn Off Camera" : "Turn On Camera"}
                >
                  {videoEnabled ? <Video size={18} /> : <VideoOff size={18} />}
                </button>
              </div>
            </div>

            {/* Audio Level Meter */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                padding: "16px",
                border: "1px solid var(--line)",
                background: "var(--fill-ghost)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontFamily: "var(--font-mono)",
                  fontSize: "11px",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  color: "var(--text-dim)",
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Volume2 size={13} /> Mic Level Test
                </span>
                <span>{micEnabled ? `${audioLevel}%` : "Muted"}</span>
              </div>
              <div
                style={{
                  width: "100%",
                  height: "6px",
                  background: "rgba(255, 255, 255, 0.08)",
                  borderRadius: "3px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${micEnabled ? audioLevel : 0}%`,
                    background:
                      audioLevel > 75
                        ? "#ef4444"
                        : audioLevel > 40
                        ? "#eab308"
                        : "#22c55e",
                    transition: "width 0.08s ease-out, background 0.15s ease",
                  }}
                />
              </div>
            </div>

            {/* Device Selectors */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "14px",
                padding: "18px",
                border: "1px solid var(--line)",
                background: "var(--fill-ghost)",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  color: "var(--text-dim)",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Settings size={14} /> Input Devices
              </div>

              {/* Audio Source */}
              <div>
                <label
                  style={{
                    display: "block",
                    fontFamily: "var(--font-mono)",
                    fontSize: "11px",
                    color: "var(--text-dimmer)",
                    marginBottom: "6px",
                  }}
                >
                  Microphone
                </label>
                <select
                  value={selectedAudioDevice}
                  onChange={(e) => {
                    setSelectedAudioDevice(e.target.value);
                    handleDeviceChange(e.target.value, undefined);
                  }}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    background: "rgba(0,0,0,0.4)",
                    color: "var(--text)",
                    border: "1px solid var(--line-strong)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "12px",
                    borderRadius: 0,
                  }}
                >
                  {audioDevices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label}
                    </option>
                  ))}
                  {audioDevices.length === 0 && (
                    <option value="">Default Microphone</option>
                  )}
                </select>
              </div>

              {/* Video Source */}
              <div>
                <label
                  style={{
                    display: "block",
                    fontFamily: "var(--font-mono)",
                    fontSize: "11px",
                    color: "var(--text-dimmer)",
                    marginBottom: "6px",
                  }}
                >
                  Camera
                </label>
                <select
                  value={selectedVideoDevice}
                  onChange={(e) => {
                    setSelectedVideoDevice(e.target.value);
                    handleDeviceChange(undefined, e.target.value);
                  }}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    background: "rgba(0,0,0,0.4)",
                    color: "var(--text)",
                    border: "1px solid var(--line-strong)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "12px",
                    borderRadius: 0,
                  }}
                >
                  {videoDevices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label}
                    </option>
                  ))}
                  {videoDevices.length === 0 && (
                    <option value="">Default Camera</option>
                  )}
                </select>
              </div>
            </div>
          </div>

          {/* Right Column: Room Details & Join Action */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "24px",
              padding: "clamp(24px, 3vw, 36px)",
              border: "1px solid var(--line)",
              background: "rgba(255, 255, 255, 0.02)",
            }}
          >
            <div>
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "11px",
                  letterSpacing: "0.2em",
                  color: "var(--text-dimmer)",
                  textTransform: "uppercase",
                }}
              >
                Meeting Target
              </span>
              <h1
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 300,
                  fontSize: "clamp(24px, 2.5vw, 38px)",
                  lineHeight: 1.2,
                  marginTop: "6px",
                }}
              >
                {loading ? "Loading..." : roomInfo?.name || `Room ${code}`}
              </h1>
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                  letterSpacing: "0.15em",
                  color: "var(--text-dim)",
                  marginTop: "8px",
                }}
              >
                CODE: <span style={{ color: "var(--text)" }}>{code.toUpperCase()}</span>
              </div>
            </div>

            <div
              style={{
                height: "1px",
                background: "var(--line)",
              }}
            />

            {/* AI Capabilities Notice */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                  letterSpacing: "0.15em",
                  color: "var(--text)",
                }}
              >
                <Sparkles size={16} style={{ color: "#38bdf8" }} />
                <span>AI VOICE PARTICIPANT</span>
              </div>
              <p
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                  color: "var(--text-dim)",
                  lineHeight: 1.5,
                }}
              >
                {roomInfo?.aiEnabled !== false
                  ? "Lexis AI is active in this room. Speak the wake phrase during the call to ask questions or recall earlier context with zero diarization latency."
                  : "AI Voice participation is disabled for this room."}
              </p>
            </div>

            {/* Joining Profile */}
            <div
              style={{
                padding: "16px",
                border: "1px solid var(--line-strong)",
                background: "var(--fill-ghost)",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "11px",
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "var(--text-dimmer)",
                }}
              >
                Joining As
              </span>
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "14px",
                  fontWeight: 500,
                  color: "var(--text)",
                }}
              >
                {user?.name || "Participant"}
              </span>
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                  color: "var(--text-dim)",
                }}
              >
                {user?.email}
              </span>
            </div>

            {/* Join CTA */}
            <button
              type="button"
              onClick={handleJoin}
              className="btn btn--solid"
              style={{
                width: "100%",
                padding: "18px 24px",
                fontSize: "13px",
                letterSpacing: "0.2em",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                background: "var(--text)",
                color: "var(--bg)",
                cursor: "pointer",
                marginTop: "12px",
              }}
            >
              <span>ENTER MEETING</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
