"use client";

import React from "react";
import {
  CompanionStageState,
  EmotionState,
  Persona,
} from "@/types/companion";
import { AVATAR_STYLES } from "@/data/mockCompanions";
import {
  Ear,
  Heart,
  Moon,
  Sparkles,
  Volume2,
  AlertCircle,
  Smile,
  Activity,
} from "lucide-react";

interface CharacterStageProps {
  persona: Persona;
  stageState: CompanionStageState;
  emotion: EmotionState;
  showDebugBanner?: boolean;
}

const STAGE_DETAILS: Record<
  CompanionStageState,
  {
    title: string;
    subtitle: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  sleeping: {
    title: "Sleeping / Resting on Chair",
    subtitle: "Persona is in idle rest mode. Say wake phrase or click Wake.",
    badgeBg: "bg-slate-800/90",
    badgeText: "text-slate-300",
    badgeBorder: "border-slate-700",
    icon: Moon,
  },
  waking_up: {
    title: "Waking Up & Standing Up...",
    subtitle: "Heard wake cue! Transitioning from chair to standing posture.",
    badgeBg: "bg-amber-500/20",
    badgeText: "text-amber-300",
    badgeBorder: "border-amber-500/40",
    icon: Sparkles,
  },
  standing_active: {
    title: "Active & Standing — Ready",
    subtitle: "Standing attentively, waiting for your instruction or message.",
    badgeBg: "bg-emerald-500/20",
    badgeText: "text-emerald-300",
    badgeBorder: "border-emerald-500/40",
    icon: Activity,
  },
  listening: {
    title: "Listening to You...",
    subtitle: "Microphone / text input active. Attentive ear tilted forward.",
    badgeBg: "bg-cyan-500/20",
    badgeText: "text-cyan-300",
    badgeBorder: "border-cyan-500/40",
    icon: Ear,
  },
  speaking: {
    title: "Speaking Response...",
    subtitle: "Generating voice audio waves & speaking reply message.",
    badgeBg: "bg-indigo-500/20",
    badgeText: "text-indigo-300",
    badgeBorder: "border-indigo-500/40",
    icon: Volume2,
  },
  reacting: {
    title: "Emotion Reacting",
    subtitle: "Expressing facial cues, empathy, and responsive aura.",
    badgeBg: "bg-rose-500/20",
    badgeText: "text-rose-300",
    badgeBorder: "border-rose-500/40",
    icon: Heart,
  },
};

export function CharacterStage({
  persona,
  stageState,
  emotion,
  showDebugBanner = true,
}: CharacterStageProps) {
  const avatarStyle =
    AVATAR_STYLES.find((a) => a.id === persona.avatarPreset) ??
    AVATAR_STYLES[0];
  const info = STAGE_DETAILS[stageState];
  const IconComponent = info.icon;

  const isResting = stageState === "sleeping";
  const isWaking = stageState === "waking_up";
  const isStanding =
    stageState === "standing_active" ||
    stageState === "listening" ||
    stageState === "speaking" ||
    stageState === "reacting";
  const isSpeaking = stageState === "speaking";
  const isListening = stageState === "listening";

  return (
    <div className="relative rounded-3xl bg-gradient-to-b from-[#0f172a] via-[#090e1a] to-[#05070f] border border-slate-800/90 p-5 md:p-8 flex flex-col items-center justify-between min-h-[460px] overflow-hidden shadow-2xl">
      {/* Background Ambient Aura Glow */}
      <div
        className={`pointer-events-none absolute -top-28 w-96 h-96 rounded-full blur-3xl transition-all duration-700 bg-gradient-to-br ${
          avatarStyle.gradient
        } ${
          isResting
            ? "opacity-20 scale-75"
            : isSpeaking
            ? "opacity-50 scale-110"
            : "opacity-35 scale-100"
        }`}
      />

      {/* Top Banner: Status & Emotion Badges */}
      <div className="relative z-10 w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800/60 pb-3">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${info.badgeBg} ${info.badgeText} ${info.badgeBorder}`}
          >
            <IconComponent className="w-3.5 h-3.5 animate-pulse" />
            {info.title}
          </span>
          {showDebugBanner && (
            <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-slate-400 font-mono">
              state: <strong className="text-indigo-300">{stageState}</strong>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-900/90 text-slate-300 border border-slate-700/80">
            {emotion === "caring" ? (
              <Heart className="w-3.5 h-3.5 text-rose-400" />
            ) : emotion === "happy" ? (
              <Smile className="w-3.5 h-3.5 text-amber-400" />
            ) : emotion === "concerned" ? (
              <AlertCircle className="w-3.5 h-3.5 text-orange-400" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            )}
            Emotion: <span className="capitalize font-semibold text-white">{emotion}</span>
          </span>
        </div>
      </div>

      {/* Subtitle explanation */}
      {showDebugBanner && (
        <p className="relative z-10 text-xs text-slate-400 text-center mt-1">
          {info.subtitle}
        </p>
      )}

      {/* CENTERPIECE: SVG/CSS Animated Character Figure */}
      <div className="relative z-10 my-4 flex flex-col items-center justify-center w-full max-w-sm">
        {/* Listening Sound Wave Radar Ring */}
        {isListening && (
          <div className="absolute w-60 h-60 rounded-full border-2 border-cyan-400/40 animate-ping opacity-30 pointer-events-none" />
        )}

        {/* Character Stage Container with Posture Animation */}
        <div
          className={`relative transition-all duration-700 ease-out flex flex-col items-center ${
            isResting
              ? "translate-y-8 scale-90 opacity-80"
              : isWaking
              ? "translate-y-0 scale-100 animate-wake-stand"
              : isSpeaking
              ? "translate-y-0 scale-102"
              : "translate-y-0 scale-100 animate-float-slow"
          }`}
        >
          {/* Seated Resting Chair visual (visible when sleeping) */}
          {isResting && (
            <div className="absolute -bottom-6 w-36 h-20 rounded-2xl bg-slate-900/90 border-2 border-slate-800 shadow-inner flex flex-col items-center justify-end pb-2">
              <span className="text-[10px] uppercase font-mono tracking-wider text-slate-500">
                Resting Chair
              </span>
            </div>
          )}

          {/* Character Head / Avatar */}
          <div className="relative flex flex-col items-center">
            {/* Sleeping 'zzz' bubbles */}
            {isResting && (
              <div className="absolute -top-7 -right-6 flex flex-col items-center space-y-0.5 animate-bounce">
                <span className="text-xs font-bold text-indigo-300 font-mono">Z</span>
                <span className="text-[10px] font-semibold text-indigo-400 font-mono">z</span>
                <span className="text-[8px] text-indigo-500 font-mono">z</span>
              </div>
            )}

            {/* Glowing Orb Head */}
            <div
              className={`w-32 h-32 rounded-full bg-gradient-to-tr ${
                avatarStyle.gradient
              } p-1.5 shadow-2xl ring-4 ${avatarStyle.ringColor} transition-all duration-500 ${
                isSpeaking ? "scale-105 shadow-[0_0_35px_rgba(129,140,248,0.6)]" : ""
              }`}
            >
              {/* Inner Face Screen */}
              <div className="w-full h-full rounded-full bg-[#0a0f1d] flex flex-col items-center justify-center relative overflow-hidden border border-white/10">
                {/* Facial Expression: Eyes */}
                <div className="flex items-center gap-6 mb-2 transition-all duration-300">
                  {isResting ? (
                    // Closed sleeping eyes
                    <>
                      <div className="w-5 h-1 bg-slate-400 rounded-full" />
                      <div className="w-5 h-1 bg-slate-400 rounded-full" />
                    </>
                  ) : emotion === "happy" ? (
                    // Happy curved eyes (^ ^)
                    <>
                      <div className="w-5 h-2.5 border-t-2 border-amber-300 rounded-t-full shadow-[0_0_8px_#f59e0b]" />
                      <div className="w-5 h-2.5 border-t-2 border-amber-300 rounded-t-full shadow-[0_0_8px_#f59e0b]" />
                    </>
                  ) : emotion === "caring" ? (
                    // Caring soft eyes
                    <>
                      <div className="w-4 h-4 rounded-full bg-rose-300 shadow-[0_0_10px_#f43f5e] flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-white -translate-y-0.5 -translate-x-0.5" />
                      </div>
                      <div className="w-4 h-4 rounded-full bg-rose-300 shadow-[0_0_10px_#f43f5e] flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-white -translate-y-0.5 -translate-x-0.5" />
                      </div>
                    </>
                  ) : emotion === "concerned" ? (
                    // Concerned tilted eyebrows/eyes
                    <>
                      <div className="w-4 h-3 rounded-full bg-orange-400 rotate-12 shadow-[0_0_8px_#fb923c]" />
                      <div className="w-4 h-3 rounded-full bg-orange-400 -rotate-12 shadow-[0_0_8px_#fb923c]" />
                    </>
                  ) : emotion === "surprised" ? (
                    // Wide surprised eyes (O O)
                    <>
                      <div className="w-5 h-5 rounded-full bg-cyan-300 shadow-[0_0_12px_#38bdf8] flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-white" />
                      </div>
                      <div className="w-5 h-5 rounded-full bg-cyan-300 shadow-[0_0_12px_#38bdf8] flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-white" />
                      </div>
                    </>
                  ) : (
                    // Neutral bright focused eyes
                    <>
                      <div className="w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)]" />
                      <div className="w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)]" />
                    </>
                  )}
                </div>

                {/* Mouth / Voice Waveform */}
                <div className="h-5 flex items-center justify-center">
                  {isSpeaking ? (
                    // Dynamic animated audio wave mouth
                    <div className="flex items-center gap-1">
                      <span className="w-1 h-2 bg-indigo-300 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-4 bg-white rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1.5 h-5 bg-pink-300 rounded-full animate-bounce" />
                      <span className="w-1.5 h-4 bg-white rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1 h-2 bg-indigo-300 rounded-full animate-bounce [animation-delay:-0.3s]" />
                    </div>
                  ) : isResting ? (
                    <div className="w-3 h-0.5 bg-slate-600 rounded-full" />
                  ) : emotion === "happy" || emotion === "caring" ? (
                    <div className="w-5 h-2.5 border-b-2 border-white rounded-b-full shadow-sm" />
                  ) : emotion === "concerned" ? (
                    <div className="w-4 h-1.5 border-t-2 border-orange-300 rounded-t-full" />
                  ) : (
                    <div className="w-4 h-1 bg-slate-300 rounded-full" />
                  )}
                </div>
              </div>
            </div>

            {/* Humanoid Shoulders & Body Stance */}
            <div
              className={`rounded-t-3xl bg-gradient-to-b ${
                avatarStyle.gradient
              } transition-all duration-500 shadow-lg ${
                isResting
                  ? "w-28 h-10 opacity-50 mt-1"
                  : isStanding
                  ? "w-40 h-20 opacity-95 mt-2"
                  : "w-32 h-14 opacity-80 mt-1"
              }`}
            >
              <div className="w-full h-full rounded-t-3xl bg-black/25 flex items-center justify-center">
                <span className="text-[10px] font-semibold tracking-wider uppercase text-white/80">
                  {isResting ? "Resting" : "Active Posture"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Audio Spectrum Bar when speaking */}
        {isSpeaking && (
          <div className="mt-4 px-4 py-2 rounded-2xl bg-indigo-950/80 border border-indigo-500/40 flex items-center gap-2 text-xs text-indigo-200">
            <Volume2 className="w-4 h-4 text-indigo-400 animate-pulse" />
            <span>Voice synthesis active: &ldquo;{persona.name}&rdquo; is speaking...</span>
          </div>
        )}
      </div>

      {/* Bottom Persona Details */}
      <div className="relative z-10 w-full text-center border-t border-slate-800/60 pt-3">
        <h4 className="text-base font-bold text-white tracking-tight">
          {persona.name}{" "}
          <span className="text-xs font-normal text-slate-400">
            ({persona.relationship})
          </span>
        </h4>
        <p className="text-xs text-slate-400 mt-0.5">
          Wake phrase:{" "}
          <kbd className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 font-mono text-indigo-300 font-bold">
            &ldquo;{persona.wakePhrase}&rdquo;
          </kbd>
        </p>
      </div>
    </div>
  );
}
