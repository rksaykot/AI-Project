"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  MessageSquare,
  Mic,
  Phone,
  PhoneOff,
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

export function CallOverlayModal() {
  const router = useRouter();
  const { activeOverlay, personas, dismissOverlay, sendMessageToPersona, settings } = useCompanion();
  const [callAccepted, setCallAccepted] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [callSpokenText, setCallSpokenText] = useState("");
  const [replyDraft, setReplyDraft] = useState("");
  const [isSpeakingAi, setIsSpeakingAi] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    setCallAccepted(false);
    setCallSeconds(0);
    setReplyDraft("");
    setCallSpokenText(activeOverlay?.messageText || "");
  }, [activeOverlay?.id, activeOverlay?.messageText]);

  useEffect(() => {
    if (!callAccepted) return;
    const timer = setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [callAccepted]);

  if (!activeOverlay) return null;

  const persona =
    personas.find((p) => p.id === activeOverlay.personaId) ?? personas[0];
  if (!persona) return null;

  const avatarStyle =
    AVATAR_STYLES.find((a) => a.id === persona.avatarPreset) ??
    AVATAR_STYLES[0];

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const playVoice = async (text: string) => {
    if (isMuted) return;
    setIsSpeakingAi(true);
    await speakPersonaResponse({
      text,
      persona,
      autoSpeakEnabled: !isMuted,
      onStart: () => setIsSpeakingAi(true),
      onEnd: () => setIsSpeakingAi(false),
    });
  };

  const handleCallReply = async (textToSend: string) => {
    if (!textToSend.trim()) return;
    setReplyDraft("");
    setIsSpeakingAi(true);

    try {
      const result = await sendMessageToPersona(persona.id, textToSend);
      setCallSpokenText(result.replyText);
      setIsSpeakingAi(false);
      playVoice(result.replyText);
    } catch {
      setIsSpeakingAi(false);
    }
  };

  const handleEndCall = () => {
    stopRingtone();
    stopSpeaking();
    dismissOverlay("answered");
  };

  const handleDecline = () => {
    stopRingtone();
    stopSpeaking();
    dismissOverlay("declined");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-3xl bg-[#060810]/95 border border-white/15 shadow-2xl shadow-black/90 overflow-hidden">
        {/* Top Header */}
        <div className="px-6 pt-5 pb-3 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
            <Sparkles className="w-4 h-4" />
            <span>
              {activeOverlay.type === "incoming_call"
                ? callAccepted
                  ? "Live Connected Call (AI Voice Engine)"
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
          <div className="relative">
            {!callAccepted && activeOverlay.type === "incoming_call" && (
              <span className="absolute inset-0 rounded-full bg-emerald-400/40 animate-ping opacity-60" />
            )}
            <div
              className={`relative w-24 h-24 rounded-3xl bg-gradient-to-tr ${avatarStyle.gradient} p-0.5 shadow-2xl ring-4 ${avatarStyle.ringColor} ${
                isSpeakingAi ? "scale-105 shadow-[0_0_30px_rgba(34,211,238,0.7)]" : ""
              } transition-all flex items-center justify-center`}
            >
              <div className="w-full h-full rounded-[22px] bg-[#070a14] flex flex-col items-center justify-center">
                <Bot className="w-10 h-10 text-cyan-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.8)]" />
                {isSpeakingAi && (
                  <div className="flex items-center gap-1 mt-1">
                    <span className="w-1 h-2 rounded-full bg-cyan-400 animate-pulse" />
                    <span className="w-1 h-3 rounded-full bg-indigo-400 animate-pulse delay-75" />
                    <span className="w-1 h-1.5 rounded-full bg-violet-400 animate-pulse delay-150" />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-bold text-white">{persona.name}</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {persona.relationship} · {activeOverlay.reason}
            </p>
            {callAccepted && (
              <p className="text-sm font-mono text-emerald-400 mt-2 font-bold animate-pulse">
                {formatTimer(callSeconds)} · Connected Voice Channel
              </p>
            )}
          </div>

          {/* Spoken / Message Box */}
          <div className="w-full rounded-2xl bg-slate-900/90 border border-slate-800 p-4 text-sm text-slate-200 leading-relaxed text-left">
            <div className="text-[11px] uppercase font-bold text-indigo-400 mb-1 flex items-center justify-between">
              <span>{callAccepted ? `${persona.name} is speaking:` : "Incoming Message:"}</span>
              {isSpeakingAi && (
                <span className="text-emerald-400 text-[10px] animate-pulse flex items-center gap-1">
                  <Volume2 className="w-3.5 h-3.5" /> Speaking audio...
                </span>
              )}
            </div>
            <p className="italic text-slate-100">
              &ldquo;{callSpokenText || activeOverlay.messageText}&rdquo;
            </p>
          </div>

          {/* Action buttons */}
          {activeOverlay.type === "incoming_call" ? (
            !callAccepted ? (
              <div className="w-full grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={handleDecline}
                  className="py-3 px-4 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-semibold text-sm flex items-center justify-center gap-2 transition"
                >
                  <PhoneOff className="w-4 h-4" />
                  Decline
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
                  Accept Call
                </button>
              </div>
            ) : (
              <div className="w-full space-y-3 pt-1">
                {/* Live In-Call Response input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder={`Speak or reply to ${persona.name}...`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && replyDraft.trim()) {
                        e.preventDefault();
                        handleCallReply(replyDraft);
                      }
                    }}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    onClick={() => handleCallReply(replyDraft)}
                    disabled={!replyDraft.trim() || isSpeakingAi}
                    className="px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition flex items-center justify-center shadow-md shadow-indigo-600/20"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    onClick={() => {
                      if (!isMuted) stopSpeaking();
                      setIsMuted(!isMuted);
                    }}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                      isMuted
                        ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                        : "bg-slate-800 border-slate-700 text-slate-300"
                    }`}
                    title={isMuted ? "Unmute audio" : "Mute audio"}
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    <span>{isMuted ? "Muted" : "Speaker"}</span>
                  </button>

                  <button
                    onClick={() => {
                      stopSpeaking();
                      dismissOverlay("answered");
                      router.push(`/companion/${persona.id}`);
                    }}
                    className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
                  >
                    Open Live Chat
                  </button>

                  <button
                    onClick={handleEndCall}
                    className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-lg shadow-rose-600/30 transition"
                  >
                    <PhoneOff className="w-3.5 h-3.5" />
                    End Call
                  </button>
                </div>
              </div>
            )
          ) : (
            <div className="w-full space-y-3 pt-1">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder={`Reply to ${persona.name}...`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && replyDraft.trim()) {
                      e.preventDefault();
                      dismissOverlay("replied", replyDraft);
                    }
                  }}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                />
                <button
                  onClick={() =>
                    dismissOverlay(
                      "replied",
                      replyDraft.trim() || "Thanks for checking in!"
                    )
                  }
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-1.5 transition"
                >
                  <Send className="w-4 h-4" />
                  Reply
                </button>
              </div>
              <button
                onClick={() => {
                  dismissOverlay("replied");
                  router.push(`/companion/${persona.id}`);
                }}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 transition"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Continue in Live Companion Stage
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
