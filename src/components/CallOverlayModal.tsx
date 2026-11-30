"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  Check,
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Radio,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useCompanion } from "@/context/CompanionContext";
import { AVATAR_STYLES } from "@/data/mockCompanions";
import { speakPersonaResponse, stopSpeaking } from "@/lib/voicePlayer";
import { stopRingtone } from "@/lib/ringtone";

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
}

export function CallOverlayModal() {
  const router = useRouter();
  const { activeOverlay, personas, dismissOverlay, sendMessageToPersona } = useCompanion();
  
  const [callAccepted, setCallAccepted] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [callSpokenText, setCallSpokenText] = useState("");
  const [userSpokenText, setUserSpokenText] = useState("");
  const [replyDraft, setReplyDraft] = useState("");
  
  const [isSpeakingAi, setIsSpeakingAi] = useState(false);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [isListeningUser, setIsListeningUser] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isSpeakingAiRef = useRef(isSpeakingAi);
  const isMicMutedRef = useRef(isMicMuted);
  const callAcceptedRef = useRef(callAccepted);

  useEffect(() => {
    isSpeakingAiRef.current = isSpeakingAi;
  }, [isSpeakingAi]);

  useEffect(() => {
    isMicMutedRef.current = isMicMuted;
  }, [isMicMuted]);

  useEffect(() => {
    callAcceptedRef.current = callAccepted;
  }, [callAccepted]);

  // Reset state on new overlay
  useEffect(() => {
    setCallAccepted(false);
    setCallSeconds(0);
    setReplyDraft("");
    setUserSpokenText("");
    setIsSpeakingAi(false);
    setIsAiThinking(false);
    setIsListeningUser(false);
    setCallSpokenText(activeOverlay?.messageText || "");
  }, [activeOverlay?.id, activeOverlay?.messageText]);

  // In-Call Timer
  useEffect(() => {
    if (!callAccepted) return;
    const timer = setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [callAccepted]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
      stopSpeaking();
      stopRingtone();
    };
  }, []);

  const persona =
    personas.find((p) => p.id === activeOverlay?.personaId) ?? personas[0];
  const avatarStyle =
    AVATAR_STYLES.find((a) => a.id === persona?.avatarPreset) ??
    AVATAR_STYLES[0];

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  // Speak AI response and re-arm microphone when done
  const playVoice = useCallback(
    async (text: string) => {
      if (isSpeakerMuted || !persona) {
        setIsSpeakingAi(false);
        // Start listening even if muted speaker
        startSpeechRecognition();
        return;
      }

      // Pause mic while AI speaks to avoid feedback echo
      stopSpeechRecognition();
      setIsSpeakingAi(true);

      await speakPersonaResponse({
        text,
        persona,
        autoSpeakEnabled: true,
        onStart: () => setIsSpeakingAi(true),
        onEnd: () => {
          setIsSpeakingAi(false);
          // When AI finishes speaking, open the user's mic for hands-free reply
          if (callAcceptedRef.current && !isMicMutedRef.current) {
            startSpeechRecognition();
          }
        },
      });
    },
    [isSpeakerMuted, persona]
  );

  // Send reply (voice or typed) to AI
  const handleCallReply = useCallback(
    async (textToSend: string) => {
      if (!textToSend.trim() || !persona) return;
      
      stopSpeechRecognition();
      setReplyDraft("");
      setIsAiThinking(true);
      setUserSpokenText(textToSend);

      try {
        const result = await sendMessageToPersona(persona.id, textToSend, {
          viaVoice: true,
        });
        setCallSpokenText(result.replyText);
        setIsAiThinking(false);
        playVoice(result.replyText);
      } catch (err) {
        console.warn("[CallOverlay] Reply error:", err);
        setIsAiThinking(false);
        const fallback = "I hear you! Let's keep talking.";
        setCallSpokenText(fallback);
        playVoice(fallback);
      }
    },
    [persona, sendMessageToPersona, playVoice]
  );

  // Speech Recognition Controller
  const startSpeechRecognition = useCallback(() => {
    if (typeof window === "undefined" || isSpeakingAiRef.current || isMicMutedRef.current) {
      return;
    }

    const win = window as any;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      return;
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }

      const recognition: BrowserSpeechRecognition = new SpeechRec();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";
      recognition.maxAlternatives = 1;

      let accumulated = "";

      recognition.onstart = () => {
        setIsListeningUser(true);
      };

      recognition.onresult = (event: any) => {
        if (isSpeakingAiRef.current) return;

        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const transcript = res[0]?.transcript || "";
          if (res.isFinal) {
            accumulated += " " + transcript;
          } else {
            interim += transcript;
          }
        }

        const currentSpeech = (accumulated + " " + interim).trim();
        if (currentSpeech) {
          setUserSpokenText(currentSpeech);

          // Reset silence debounce timer: When user pauses for 1.3s, send automatically!
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
          }
          silenceTimerRef.current = setTimeout(() => {
            if (currentSpeech.trim() && !isSpeakingAiRef.current) {
              handleCallReply(currentSpeech.trim());
              accumulated = "";
            }
          }, 1300);
        }
      };

      recognition.onerror = (event: any) => {
        if (event.error !== "no-speech") {
          console.warn("[CallVoice] Speech error:", event.error);
        }
      };

      recognition.onend = () => {
        setIsListeningUser(false);
        // Automatically restart if call is still active and AI is not speaking
        if (callAcceptedRef.current && !isSpeakingAiRef.current && !isMicMutedRef.current) {
          try {
            recognition.start();
          } catch {}
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch (e) {
      console.warn("[CallVoice] Failed to start recognition:", e);
    }
  }, [handleCallReply]);

  const stopSpeechRecognition = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      setIsListeningUser(false);
    }
  }, []);

  const toggleMicMute = () => {
    if (isMicMuted) {
      setIsMicMuted(false);
      isMicMutedRef.current = false;
      if (!isSpeakingAi) {
        startSpeechRecognition();
      }
    } else {
      setIsMicMuted(true);
      isMicMutedRef.current = true;
      stopSpeechRecognition();
    }
  };

  const handleEndCall = () => {
    stopSpeechRecognition();
    stopRingtone();
    stopSpeaking();
    dismissOverlay("answered");
  };

  const handleDecline = () => {
    stopSpeechRecognition();
    stopRingtone();
    stopSpeaking();
    dismissOverlay("declined");
  };

  if (!activeOverlay || !persona) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-3xl bg-[#060810]/95 border border-white/15 shadow-2xl shadow-black/90 overflow-hidden">
        {/* Top Header */}
        <div className="px-6 pt-5 pb-3 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span>
              {activeOverlay.type === "incoming_call"
                ? callAccepted
                  ? "Live Connected Call (Hands-Free Voice)"
                  : "Incoming Companion Call"
                : "Proactive Companion Check-In"}
            </span>
          </div>
          <button
            onClick={handleDecline}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            aria-label="Close overlay"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Center Body */}
        <div className="p-6 flex flex-col items-center text-center space-y-4">
          {/* Avatar Holographic Core */}
          <div className="relative">
            {!callAccepted && activeOverlay.type === "incoming_call" && (
              <span className="absolute inset-0 rounded-full bg-emerald-400/40 animate-ping opacity-60" />
            )}
            <div
              className={`relative w-24 h-24 rounded-3xl bg-gradient-to-tr ${avatarStyle.gradient} p-0.5 shadow-2xl ring-2 ${avatarStyle.ringColor} ${
                isSpeakingAi ? "scale-105 shadow-[0_0_35px_rgba(34,211,238,0.7)]" : ""
              } transition-all flex items-center justify-center`}
            >
              <div className="w-full h-full rounded-[22px] bg-[#070a14] flex flex-col items-center justify-center">
                <Bot className="w-10 h-10 text-cyan-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.8)]" />
                {isSpeakingAi ? (
                  <div className="flex items-center gap-1 mt-1">
                    <span className="w-1 h-2 rounded-full bg-cyan-400 animate-pulse" />
                    <span className="w-1 h-3 rounded-full bg-indigo-400 animate-pulse delay-75" />
                    <span className="w-1 h-1.5 rounded-full bg-violet-400 animate-pulse delay-150" />
                  </div>
                ) : isListeningUser ? (
                  <div className="flex items-center gap-1 mt-1">
                    <span className="w-1 h-2.5 rounded-full bg-emerald-400 animate-bounce" />
                    <span className="w-1 h-4 rounded-full bg-emerald-300 animate-bounce delay-100" />
                    <span className="w-1 h-2.5 rounded-full bg-emerald-400 animate-bounce delay-200" />
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {/* Caller Info & Duration */}
          <div>
            <h3 className="text-xl font-bold text-white tracking-tight">{persona.name}</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {persona.relationship} · {activeOverlay.reason}
            </p>
            {callAccepted && (
              <p className="text-xs font-mono text-emerald-400 mt-1.5 font-bold flex items-center justify-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{formatTimer(callSeconds)} · Voice Channel Active</span>
              </p>
            )}
          </div>

          {/* Live Dialogue Exchange Box */}
          <div className="w-full rounded-2xl bg-slate-900/90 border border-white/10 p-4 text-xs text-slate-200 leading-relaxed text-left space-y-2.5 shadow-inner">
            {/* AI Speech Bubble */}
            <div>
              <div className="text-[10px] uppercase font-bold text-indigo-400 mb-1 flex items-center justify-between">
                <span>{persona.name}:</span>
                {isSpeakingAi && (
                  <span className="text-cyan-300 text-[10px] animate-pulse flex items-center gap-1 font-mono">
                    <Volume2 className="w-3 h-3" /> Speaking...
                  </span>
                )}
              </div>
              <p className="italic text-slate-200 text-sm">
                &ldquo;{callSpokenText || activeOverlay.messageText}&rdquo;
              </p>
            </div>

            {/* Live User Speech Bubble (if user is speaking) */}
            {callAccepted && (
              <div className="pt-2 border-t border-white/5">
                <div className="text-[10px] uppercase font-bold text-emerald-400 mb-1 flex items-center justify-between">
                  <span>You (Voice):</span>
                  {isAiThinking ? (
                    <span className="text-indigo-300 text-[10px] font-mono animate-pulse">
                      Processing AI reply...
                    </span>
                  ) : isListeningUser ? (
                    <span className="text-emerald-300 text-[10px] font-mono animate-pulse flex items-center gap-1">
                      <Radio className="w-3 h-3 text-emerald-400 animate-spin" />
                      Listening to you...
                    </span>
                  ) : null}
                </div>
                <p className="text-slate-300 font-medium">
                  {userSpokenText ? (
                    `"${userSpokenText}"`
                  ) : isListeningUser ? (
                    <span className="text-slate-500 italic">Speak into your microphone now...</span>
                  ) : isSpeakingAi ? (
                    <span className="text-slate-500 italic">Listening will resume after {persona.name} finishes...</span>
                  ) : (
                    <span className="text-slate-500 italic">Tap microphone below to talk</span>
                  )}
                </p>
              </div>
            )}
          </div>

          {/* Incoming Call: Accept / Decline */}
          {activeOverlay.type === "incoming_call" && !callAccepted ? (
            <div className="w-full grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={handleDecline}
                className="py-3 px-4 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-semibold text-sm flex items-center justify-center gap-2 transition"
              >
                <PhoneOff className="w-4 h-4" />
                <span>Decline</span>
              </button>
              <button
                onClick={() => {
                  stopRingtone();
                  setCallAccepted(true);
                  const phrase = callSpokenText || activeOverlay.messageText;
                  setCallSpokenText(phrase);
                  playVoice(phrase);
                }}
                className="py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/30 transition transform active:scale-95"
              >
                <Phone className="w-4 h-4" />
                <span>Accept Call</span>
              </button>
            </div>
          ) : (
            /* Active Connected Call Controls */
            <div className="w-full space-y-3 pt-1">
              {/* Hands-Free Mic Status Bar */}
              <div className="flex items-center justify-center gap-2">
                <button
                  onClick={toggleMicMute}
                  className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition ${
                    isMicMuted
                      ? "bg-rose-500/15 border-rose-500/30 text-rose-300"
                      : isListeningUser
                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300 shadow-md shadow-emerald-500/20"
                      : "bg-slate-900 border-white/10 text-slate-300"
                  }`}
                >
                  {isMicMuted ? (
                    <>
                      <MicOff className="w-4 h-4 text-rose-400" />
                      <span>Mic Muted</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4 text-emerald-400 animate-pulse" />
                      <span>{isListeningUser ? "Mic Live (Speak Now)" : "Mic Active"}</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => {
                    if (!isSpeakerMuted) stopSpeaking();
                    setIsSpeakerMuted(!isSpeakerMuted);
                  }}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                    isSpeakerMuted
                      ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                      : "bg-slate-900 border-white/10 text-slate-300"
                  }`}
                  title={isSpeakerMuted ? "Unmute persona voice" : "Mute persona voice"}
                >
                  {isSpeakerMuted ? <VolumeX className="w-4 h-4 text-amber-400" /> : <Volume2 className="w-4 h-4" />}
                  <span>{isSpeakerMuted ? "Muted" : "Speaker"}</span>
                </button>
              </div>

              {/* Optional Text Reply Input (Fallback if user is in a noisy place) */}
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder={`Or type text to ${persona.name}...`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && replyDraft.trim()) {
                      e.preventDefault();
                      handleCallReply(replyDraft);
                    }
                  }}
                  className="flex-1 px-3.5 py-2 rounded-xl bg-slate-900/90 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 transition"
                />
                <button
                  onClick={() => handleCallReply(replyDraft)}
                  disabled={!replyDraft.trim() || isAiThinking}
                  className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition flex items-center justify-center shadow-md shadow-indigo-600/20"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Bottom In-Call Navigation & End Call */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  onClick={() => {
                    stopSpeechRecognition();
                    stopSpeaking();
                    dismissOverlay("answered");
                    router.push(`/companion/${persona.id}`);
                  }}
                  className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-semibold text-slate-300 transition"
                >
                  Open Live Chat
                </button>

                <button
                  onClick={handleEndCall}
                  className="py-2.5 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-rose-600/30 transition transform active:scale-95"
                >
                  <PhoneOff className="w-4 h-4" />
                  <span>End Call</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
