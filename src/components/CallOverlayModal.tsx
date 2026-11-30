"use client";

/**
 * CallOverlayModal – interrupt-first real call experience
 *
 * Design contract:
 *  • Mic is ALWAYS live while the call is connected (unless user mutes it).
 *  • When user starts speaking while AI is talking → AI is interrupted immediately,
 *    mic keeps capturing, silence-debounce fires, AI replies.
 *  • Turn flow:  AI speaks  →  mic always open (hears user)
 *                              ↓ user speaks (AI interrupted if needed)
 *                              ↓ 1.2 s silence → send transcript → AI replies
 *  • No manual button press needed for a hands-free real-call feel.
 */

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { useCompanion } from "@/context/CompanionContext";
import { AVATAR_STYLES } from "@/data/mockCompanions";
import { speakPersonaResponse, stopSpeaking } from "@/lib/voicePlayer";
import { stopRingtone } from "@/lib/ringtone";

/* ─── Types ─────────────────────────────────────────────────── */
interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
}

type CallPhase =
  | "ringing"       // incoming ring, not yet accepted
  | "proactive"     // proactive message modal, not a voice call
  | "listening"     // mic live, waiting for user to speak
  | "user_speaking" // user is actively speaking
  | "ai_thinking"   // sent to Gemini, awaiting reply
  | "ai_speaking";  // AI TTS is playing

/* ─── Component ─────────────────────────────────────────────── */
export function CallOverlayModal() {
  const router = useRouter();
  const { activeOverlay, personas, dismissOverlay, sendMessageToPersona } =
    useCompanion();

  /* ── UI State ────────────────────────────────────────────── */
  const [phase, setPhase] = useState<CallPhase>("ringing");
  const [callSeconds, setCallSeconds] = useState(0);
  const [aiText, setAiText] = useState("");
  const [userInterimText, setUserInterimText] = useState("");
  const [userFinalText, setUserFinalText] = useState("");
  const [replyDraft, setReplyDraft] = useState("");
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [interruptFired, setInterruptFired] = useState(false);

  /* ── Refs (not re-render sensitive) ─────────────────────── */
  const phaseRef = useRef<CallPhase>("ringing");
  const isMicMutedRef = useRef(false);
  const isSpeakerMutedRef = useRef(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const accumulatedRef = useRef(""); // isFinal words for this user turn
  const latestSpeechRef = useRef(""); // latest full text (interim + final) for silence timer
  const isRecognitionRunningRef = useRef(false);

  /* Keep refs in sync */
  const setPhaseSync = (p: CallPhase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  /* ─── Helpers ───────────────────────────────────────────── */
  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const clearSilenceTimer = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  /* ─── Persona lookup ─────────────────────────────────────── */
  const persona =
    personas.find((p) => p.id === activeOverlay?.personaId) ?? personas[0];
  const avatarStyle =
    AVATAR_STYLES.find((a) => a.id === persona?.avatarPreset) ?? AVATAR_STYLES[0];

  /* ─── Reset on new overlay ───────────────────────────────── */
  useEffect(() => {
    setPhaseSync(
      activeOverlay?.type === "incoming_call" ? "ringing" : "proactive"
    );
    setCallSeconds(0);
    setAiText(activeOverlay?.messageText ?? "");
    setUserInterimText("");
    setUserFinalText("");
    setReplyDraft("");
    setInterruptFired(false);
    accumulatedRef.current = "";
    latestSpeechRef.current = "";
  }, [activeOverlay?.id]);

  /* ─── Call timer ─────────────────────────────────────────── */
  useEffect(() => {
    const isLive =
      phase !== "ringing" && phase !== "proactive";
    if (!isLive) return;
    const t = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  /* ─── Cleanup on unmount ─────────────────────────────────── */
  useEffect(() => {
    return () => {
      clearSilenceTimer();
      try { recognitionRef.current?.abort(); } catch {}
      stopSpeaking();
      stopRingtone();
    };
  }, []);

  /* ═══════════════════════════════════════════════════════════
     SPEECH RECOGNITION ENGINE
     Always-on while call is live; mic captures even during AI speech.
     Interrupt = user speaks while AI is speaking → stopSpeaking() → reply.
  ═══════════════════════════════════════════════════════════ */
  const startMic = useCallback(() => {
    if (typeof window === "undefined" || isMicMutedRef.current) return;
    if (isRecognitionRunningRef.current) return; // already running

    const win = window as any;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) { setSpeechSupported(false); return; }

    try {
      const rec: BrowserSpeechRecognition = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";
      rec.maxAlternatives = 1;
      recognitionRef.current = rec;

      rec.onstart = () => {
        isRecognitionRunningRef.current = true;
      };

      rec.onresult = (event: any) => {
        const currentPhase = phaseRef.current;

        // If AI is speaking and user just spoke → interrupt immediately
        if (currentPhase === "ai_speaking") {
          stopSpeaking();             // cut AI voice
          setInterruptFired(true);
          setPhaseSync("user_speaking");
          setTimeout(() => setInterruptFired(false), 1500);
        }

        // Don't capture speech while AI is thinking (avoid stale turns)
        if (currentPhase === "ai_thinking") return;

        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const t = res[0]?.transcript ?? "";
          if (res.isFinal) {
            accumulatedRef.current += " " + t;
          } else {
            interim = t;
          }
        }

        // Always track the FULL latest speech (interim + final) so the
        // silence timer can send even if isFinal hasn't fired yet
        const full = (accumulatedRef.current + " " + interim).trim();
        latestSpeechRef.current = full;

        if (full) {
          setUserInterimText(full);
          setPhaseSync("user_speaking");

          // Restart silence debounce: 1.2 s of silence → send
          clearSilenceTimer();
          silenceTimerRef.current = setTimeout(() => {
            // Use latestSpeechRef so we capture interim text even if
            // isFinal hasn't fired (the most common failure case)
            const toSend = latestSpeechRef.current.trim();
            if (toSend) {
              accumulatedRef.current = "";
              latestSpeechRef.current = "";
              setUserFinalText(toSend);
              setUserInterimText("");
              dispatchReply(toSend);
            }
          }, 1200);
        }
      };

      rec.onerror = (event: any) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setSpeechSupported(false);
        }
        // For aborted / no-speech → let onend restart
      };

      rec.onend = () => {
        isRecognitionRunningRef.current = false;
        recognitionRef.current = null;
        // Auto-restart unless call ended / muted / thinking
        const p = phaseRef.current;
        if (
          p !== "ringing" &&
          p !== "proactive" &&
          p !== "ai_thinking" &&
          !isMicMutedRef.current
        ) {
          setTimeout(() => startMic(), 150);
        }
      };

      rec.start();
    } catch (e) {
      console.warn("[CallMic] start failed:", e);
      isRecognitionRunningRef.current = false;
    }
  }, []); // stable – only refs used inside

  const stopMic = useCallback(() => {
    clearSilenceTimer();
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null;
    }
    isRecognitionRunningRef.current = false;
  }, []);

  /* ═══════════════════════════════════════════════════════════
     AI REPLY PIPELINE
  ═══════════════════════════════════════════════════════════ */
  // dispatchReply is called from inside a timeout/rec callback;
  // we store it in a ref so the closure always has the latest version.
  const dispatchReplyRef = useRef<(text: string) => void>(() => {});

  const dispatchReply = useCallback(
    (text: string) => dispatchReplyRef.current(text),
    []
  );

  useEffect(() => {
    dispatchReplyRef.current = async (text: string) => {
      if (!text.trim() || !persona) return;

      setPhaseSync("ai_thinking");
      // Keep mic off while thinking to avoid echo
      stopMic();

      try {
        const result = await sendMessageToPersona(persona.id, text, {
          viaVoice: true,
        });
        const reply = result.replyText;
        setAiText(reply);
        setPhaseSync("ai_speaking");

        if (!isSpeakerMutedRef.current) {
          await speakPersonaResponse({
            text: reply,
            persona,
            autoSpeakEnabled: true,
            onStart: () => setPhaseSync("ai_speaking"),
            onEnd: () => {
              setPhaseSync("listening");
              // Re-arm mic after AI finishes speaking
              if (!isMicMutedRef.current) startMic();
            },
          });
        } else {
          // Speaker muted → skip TTS, go straight to listening
          setPhaseSync("listening");
          if (!isMicMutedRef.current) startMic();
        }
      } catch (err) {
        console.warn("[CallOverlay] reply error:", err);
        const fallback = "I hear you! Go on.";
        setAiText(fallback);
        setPhaseSync("ai_speaking");
        await speakPersonaResponse({
          text: fallback,
          persona: persona!,
          autoSpeakEnabled: true,
          onEnd: () => {
            setPhaseSync("listening");
            if (!isMicMutedRef.current) startMic();
          },
        });
      }
    };
  }, [persona, sendMessageToPersona, startMic, stopMic]);

  /* ═══════════════════════════════════════════════════════════
     CALL ACCEPT — generates a real AI greeting from Gemini,
     then opens the mic for hands-free conversation.
  ═══════════════════════════════════════════════════════════ */
  const handleAcceptCall = useCallback(async () => {
    stopRingtone();
    setPhaseSync("ai_thinking");

    try {
      // Ask Gemini to produce a real call-opening greeting
      const result = await sendMessageToPersona(
        persona!.id,
        "__call_start__",   // special sentinel processed by persona prompt
        { viaVoice: true }
      );
      const greeting = result.replyText;
      setAiText(greeting);
      setPhaseSync("ai_speaking");

      await speakPersonaResponse({
        text: greeting,
        persona: persona!,
        autoSpeakEnabled: true,
        onStart: () => setPhaseSync("ai_speaking"),
        onEnd: () => {
          setPhaseSync("listening");
          if (!isMicMutedRef.current) startMic();
        },
      });
    } catch {
      // Fallback: speak the original callout text, then open mic
      const fallback = activeOverlay?.messageText ?? `Hey! It's ${persona?.name}.`;
      setAiText(fallback);
      setPhaseSync("ai_speaking");

      await speakPersonaResponse({
        text: fallback,
        persona: persona!,
        autoSpeakEnabled: true,
        onStart: () => setPhaseSync("ai_speaking"),
        onEnd: () => {
          setPhaseSync("listening");
          if (!isMicMutedRef.current) startMic();
        },
      });
    }
  }, [activeOverlay?.messageText, persona, sendMessageToPersona, startMic]);

  /* ═══════════════════════════════════════════════════════════
     CALL END / DECLINE
  ═══════════════════════════════════════════════════════════ */
  const handleEndCall = () => {
    stopMic();
    stopRingtone();
    stopSpeaking();
    dismissOverlay("answered");
  };

  const handleDecline = () => {
    stopMic();
    stopRingtone();
    stopSpeaking();
    dismissOverlay("declined");
  };

  /* ─── Mic mute toggle ─────────────────────────────────────── */
  const toggleMic = () => {
    const nextMuted = !isMicMuted;
    isMicMutedRef.current = nextMuted;
    setIsMicMuted(nextMuted);
    if (nextMuted) {
      stopMic();
    } else if (phaseRef.current !== "ai_thinking") {
      startMic();
    }
  };

  /* ─── Speaker mute ─────────────────────────────────────────── */
  const toggleSpeaker = () => {
    const next = !isSpeakerMuted;
    isSpeakerMutedRef.current = next;
    setIsSpeakerMuted(next);
    if (next) stopSpeaking();
  };

  /* ─── Text send (typed fallback) ─────────────────────────── */
  const handleTextSend = () => {
    if (!replyDraft.trim() || phase === "ai_thinking") return;
    const text = replyDraft.trim();
    setReplyDraft("");
    setUserFinalText(text);
    if (phase === "ai_speaking") {
      stopSpeaking();
    }
    dispatchReply(text);
  };

  if (!activeOverlay || !persona) return null;

  /* ─── Derived display helpers ─────────────────────────────── */
  const isConnected = phase !== "ringing" && phase !== "proactive";
  const isAiSpeaking = phase === "ai_speaking";
  const isAiThinking = phase === "ai_thinking";
  const isUserSpeaking = phase === "user_speaking";
  const isListening = phase === "listening";

  /* Status bar label */
  let statusLabel = "";
  let statusColor = "text-slate-400";
  if (isAiSpeaking) {
    statusLabel = `${persona.name} is speaking...`;
    statusColor = "text-cyan-300";
  } else if (isAiThinking) {
    statusLabel = "Processing your message...";
    statusColor = "text-indigo-300";
  } else if (isUserSpeaking) {
    statusLabel = "Listening to you...";
    statusColor = "text-emerald-300";
  } else if (isListening) {
    statusLabel = "Mic active – speak anytime";
    statusColor = "text-emerald-400";
  }

  /* ─── Render ─────────────────────────────────────────────── */
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="w-full max-w-sm rounded-3xl bg-[#060810]/97 border border-white/15 shadow-2xl shadow-black/90 overflow-hidden">

        {/* ── Header ───────────────────────────────────────── */}
        <div className="px-5 pt-5 pb-3 flex items-center justify-between border-b border-white/[0.08]">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>
              {phase === "ringing"
                ? "Incoming Companion Call"
                : phase === "proactive"
                ? "Proactive Check-In"
                : "Live Call – Hands-Free"}
            </span>
          </div>
          <button
            onClick={handleDecline}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Body ─────────────────────────────────────────── */}
        <div className="p-5 flex flex-col items-center gap-4">

          {/* Avatar ──────────────────────────────────────── */}
          <div className="relative">
            {/* Ringing ring */}
            {phase === "ringing" && (
              <span className="absolute inset-0 rounded-full bg-emerald-400/40 animate-ping opacity-70" />
            )}
            {/* Interrupt flash ring */}
            {interruptFired && (
              <span className="absolute -inset-2 rounded-full border-2 border-amber-400 animate-ping opacity-80" />
            )}

            <div
              className={`relative w-24 h-24 rounded-3xl bg-gradient-to-tr ${avatarStyle.gradient} p-0.5 shadow-2xl ring-2 ${avatarStyle.ringColor} transition-all duration-300 ${
                isAiSpeaking
                  ? "scale-105 shadow-[0_0_30px_rgba(99,102,241,0.6)]"
                  : isUserSpeaking
                  ? "scale-103 shadow-[0_0_20px_rgba(16,185,129,0.5)]"
                  : ""
              }`}
            >
              <div className="w-full h-full rounded-[22px] bg-[#070a14] flex flex-col items-center justify-center gap-1">
                <Bot className="w-9 h-9 text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]" />

                {/* Voice waveform bars */}
                {isAiSpeaking && (
                  <div className="flex items-center gap-0.5">
                    {[2, 3.5, 5, 3.5, 2].map((h, i) => (
                      <span
                        key={i}
                        className="w-0.5 rounded-full bg-cyan-400"
                        style={{
                          height: `${h * 2}px`,
                          animation: `pulse ${0.4 + i * 0.12}s ease-in-out infinite alternate`,
                        }}
                      />
                    ))}
                  </div>
                )}
                {isUserSpeaking && (
                  <div className="flex items-center gap-0.5">
                    {[2, 4, 6, 4, 2].map((h, i) => (
                      <span
                        key={i}
                        className="w-0.5 rounded-full bg-emerald-400"
                        style={{
                          height: `${h * 2}px`,
                          animation: `bounce ${0.3 + i * 0.1}s ease-in-out infinite alternate`,
                        }}
                      />
                    ))}
                  </div>
                )}
                {isAiThinking && (
                  <div className="flex items-center gap-0.5">
                    {[1, 1, 1].map((_, i) => (
                      <span
                        key={i}
                        className="w-1 h-1 rounded-full bg-indigo-400 animate-bounce"
                        style={{ animationDelay: `${i * 0.15}s` }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Name & Timer ───────────────────────────────── */}
          <div className="text-center">
            <h3 className="text-xl font-bold text-white tracking-tight">
              {persona.name}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {persona.relationship} · {activeOverlay.reason}
            </p>
            {isConnected && (
              <p className={`text-xs font-mono mt-1.5 font-semibold flex items-center justify-center gap-1.5 ${statusColor}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                {formatTimer(callSeconds)} · {statusLabel}
              </p>
            )}
          </div>

          {/* Interrupt hint (brief flash) ────────────────── */}
          {interruptFired && (
            <div className="w-full flex items-center justify-center gap-2 py-1 px-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold animate-pulse">
              <Zap className="w-3.5 h-3.5" />
              <span>Interrupted – listening to you now</span>
            </div>
          )}

          {/* Dialogue box ───────────────────────────────── */}
          <div className="w-full rounded-2xl bg-slate-900/90 border border-white/[0.08] p-4 space-y-3 text-left shadow-inner">
            {/* AI bubble */}
            <div>
              <div className="text-[10px] uppercase font-bold text-indigo-400 mb-1 flex items-center justify-between">
                <span>{persona.name}:</span>
                {isAiSpeaking && (
                  <span className="flex items-center gap-1 text-cyan-300 font-mono text-[9px] animate-pulse">
                    <Volume2 className="w-3 h-3" /> Speaking
                  </span>
                )}
              </div>
              <p className="italic text-slate-200 text-sm leading-relaxed">
                &ldquo;{aiText || activeOverlay.messageText}&rdquo;
              </p>
            </div>

            {/* User bubble (once connected) */}
            {isConnected && (
              <div className="pt-2.5 border-t border-white/[0.06]">
                <div className="text-[10px] uppercase font-bold text-emerald-400 mb-1 flex items-center justify-between">
                  <span>You:</span>
                  {isUserSpeaking && (
                    <span className="text-emerald-300 text-[9px] font-mono animate-pulse">
                      Capturing...
                    </span>
                  )}
                  {isAiThinking && (
                    <span className="text-indigo-300 text-[9px] font-mono animate-pulse">
                      Sending...
                    </span>
                  )}
                </div>
                <p className="text-slate-300 text-sm font-medium min-h-[1.25rem]">
                  {userInterimText ? (
                    <span className="text-emerald-200">{userInterimText}</span>
                  ) : userFinalText ? (
                    `"${userFinalText}"`
                  ) : isListening || isAiSpeaking ? (
                    <span className="text-slate-500 italic text-xs">
                      {isMicMuted
                        ? "Mic muted"
                        : isAiSpeaking
                        ? "Start talking anytime to interrupt…"
                        : "Speak now…"}
                    </span>
                  ) : null}
                </p>
              </div>
            )}
          </div>

          {/* ── Incoming: Accept / Decline ──────────────── */}
          {phase === "ringing" ? (
            <div className="w-full grid grid-cols-2 gap-3">
              <button
                onClick={handleDecline}
                className="py-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-semibold text-sm flex items-center justify-center gap-2 transition"
              >
                <PhoneOff className="w-4 h-4" />
                Decline
              </button>
              <button
                onClick={handleAcceptCall}
                className="py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/30 transition transform active:scale-95"
              >
                <Phone className="w-4 h-4" />
                Accept
              </button>
            </div>

          ) : phase === "proactive" ? (
            /* Proactive message – text reply only */
            <div className="w-full space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder={`Reply to ${persona.name}…`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleTextSend();
                  }}
                  className="flex-1 px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 transition"
                />
                <button
                  onClick={handleTextSend}
                  disabled={!replyDraft.trim() || isAiThinking}
                  className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                onClick={handleDecline}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs text-slate-400 transition"
              >
                Dismiss
              </button>
            </div>

          ) : (
            /* ── Active Live Call Controls ──────────────── */
            <div className="w-full space-y-3">
              {/* Mic & Speaker row */}
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleMic}
                  className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition ${
                    isMicMuted
                      ? "bg-rose-500/15 border-rose-500/30 text-rose-300"
                      : isUserSpeaking
                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300 shadow-md shadow-emerald-500/20 animate-pulse"
                      : "bg-slate-900 border-white/10 text-slate-300"
                  }`}
                >
                  {isMicMuted ? (
                    <><MicOff className="w-4 h-4 text-rose-400" /> Mic Muted</>
                  ) : (
                    <><Mic className="w-4 h-4 text-emerald-400" /> {isUserSpeaking ? "Listening…" : "Mic Live"}</>
                  )}
                </button>

                <button
                  onClick={toggleSpeaker}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                    isSpeakerMuted
                      ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                      : "bg-slate-900 border-white/10 text-slate-300"
                  }`}
                  title={isSpeakerMuted ? "Unmute speaker" : "Mute speaker"}
                >
                  {isSpeakerMuted ? (
                    <><VolumeX className="w-4 h-4 text-amber-400" /> Muted</>
                  ) : (
                    <><Volume2 className="w-4 h-4" /> Speaker</>
                  )}
                </button>
              </div>

              {/* Text fallback input */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder={`Type to ${persona.name}…`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && replyDraft.trim()) {
                      e.preventDefault();
                      handleTextSend();
                    }
                  }}
                  className="flex-1 px-3.5 py-2 rounded-xl bg-slate-900/90 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 transition"
                />
                <button
                  onClick={handleTextSend}
                  disabled={!replyDraft.trim() || isAiThinking}
                  className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition flex items-center justify-center shadow-md shadow-indigo-600/20"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Open chat / End call */}
              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={() => {
                    stopMic();
                    stopSpeaking();
                    dismissOverlay("answered");
                    router.push(`/companion/${persona.id}`);
                  }}
                  className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-semibold text-slate-300 flex items-center gap-1.5 transition"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Open Chat
                </button>

                <button
                  onClick={handleEndCall}
                  className="py-2.5 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-rose-600/30 transition transform active:scale-95"
                >
                  <PhoneOff className="w-4 h-4" />
                  End Call
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
