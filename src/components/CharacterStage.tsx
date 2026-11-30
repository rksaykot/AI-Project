"use client";

import React from "react";
import {
  CompanionStageState,
  EmotionState,
  Persona,
} from "@/types/companion";
import { AVATAR_STYLES } from "@/data/mockCompanions";
import {
  Activity,
  Bot,
  Cpu,
  Ear,
  Heart,
  Moon,
  Radio,
  Sparkles,
  Volume2,
  Zap,
} from "lucide-react";

interface CharacterStageProps {
  persona: Persona;
  stageState: CompanionStageState;
  emotion: EmotionState;
  showDebugBanner?: boolean;
  onWakeUp?: () => void;
  isSpeakingAudio?: boolean;
}

const STAGE_CONFIG: Record<
  CompanionStageState,
  {
    statusLabel: string;
    telemetry: string;
    glowColor: string;
    ringColor: string;
    accentClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  sleeping: {
    statusLabel: "STANDBY // IDLE SLEEP",
    telemetry: "Neural Activity: Low Frequency (0.8 Hz) · Power: 12%",
    glowColor: "rgba(99, 102, 241, 0.25)",
    ringColor: "border-indigo-500/20",
    accentClass: "from-indigo-900/40 to-slate-900/60 text-indigo-300",
    icon: Moon,
  },
  waking_up: {
    statusLabel: "INITIALIZING // WAKING UP",
    telemetry: "Biosync Engaged · Synapse Flare: 100% · Stance: Standing",
    glowColor: "rgba(245, 158, 11, 0.45)",
    ringColor: "border-amber-400/50",
    accentClass: "from-amber-600/30 to-slate-900/60 text-amber-300",
    icon: Zap,
  },
  standing_active: {
    statusLabel: "ONLINE // ATTENTIVE",
    telemetry: "Core Sync: Optimal · Response Latency: 14ms · Active",
    glowColor: "rgba(16, 185, 129, 0.45)",
    ringColor: "border-emerald-400/50",
    accentClass: "from-emerald-600/30 to-slate-900/60 text-emerald-300",
    icon: Bot,
  },
  listening: {
    statusLabel: "LISTENING // AUDIO RECEPTOR ACTIVE",
    telemetry: "Speech Capture: Active · Noise Filter: -24dB",
    glowColor: "rgba(6, 182, 212, 0.6)",
    ringColor: "border-cyan-400/70",
    accentClass: "from-cyan-600/30 to-slate-900/60 text-cyan-300",
    icon: Ear,
  },
  speaking: {
    statusLabel: "TRANSMITTING // SYNTHESIZING VOICE",
    telemetry: "Voice Spectrum: Active · Cadence: Expressive · Waveform: Dynamic",
    glowColor: "rgba(168, 85, 247, 0.65)",
    ringColor: "border-purple-400/70",
    accentClass: "from-purple-600/30 to-slate-900/60 text-purple-300",
    icon: Volume2,
  },
  reacting: {
    statusLabel: "EMPATHY ENGINE // RESPONDING",
    telemetry: "Affective Computing Matrix: Resonant · Empathy Level: High",
    glowColor: "rgba(244, 63, 94, 0.55)",
    ringColor: "border-rose-400/60",
    accentClass: "from-rose-600/30 to-slate-900/60 text-rose-300",
    icon: Heart,
  },
};

const EMOTION_GLOWS: Record<EmotionState, { label: string; color: string; badge: string }> = {
  neutral: { label: "Balanced", color: "#818cf8", badge: "text-indigo-300 border-indigo-500/30" },
  happy: { label: "Radiant", color: "#34d399", badge: "text-emerald-300 border-emerald-500/30" },
  caring: { label: "Nurturing", color: "#f472b6", badge: "text-rose-300 border-rose-500/30" },
  surprised: { label: "Alert", color: "#fbbf24", badge: "text-amber-300 border-amber-500/30" },
  concerned: { label: "Attentive", color: "#fb923c", badge: "text-orange-300 border-orange-500/30" },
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

  const config = STAGE_CONFIG[stageState];
  const emotionInfo = EMOTION_GLOWS[emotion] || EMOTION_GLOWS.neutral;
  const StatusIcon = config.icon;

  const isSleeping = stageState === "sleeping";
  const isSpeaking = stageState === "speaking";
  const isListening = stageState === "listening";

  return (
    <div className="relative rounded-3xl bg-gradient-to-b from-[#090d16] via-[#060810] to-[#030408] border border-white/10 p-5 md:p-6 flex flex-col items-center justify-between min-h-[460px] overflow-hidden shadow-2xl shadow-black/80">
      {/* Background Holographic Gridlines & Quantum Ambient Glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20 bg-[linear-gradient(to_right,#1f293d15_1px,transparent_1px),linear-gradient(to_bottom,#1f293d15_1px,transparent_1px)] bg-[size:28px_28px]"
      />
      <div
        className="pointer-events-none absolute -top-24 w-80 h-80 rounded-full blur-[100px] transition-all duration-700"
        style={{
          background: isSleeping
            ? "radial-gradient(circle, rgba(99,102,241,0.2) 0%, transparent 70%)"
            : `radial-gradient(circle, ${emotionInfo.color}35 0%, transparent 70%)`,
        }}
      />

      {/* Top Telemetry Header */}
      <div className="relative z-10 w-full flex items-center justify-between border-b border-white/10 pb-3 gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-semibold tracking-wider border bg-gradient-to-r ${config.accentClass} ${config.ringColor}`}
          >
            <StatusIcon className="w-3.5 h-3.5 animate-pulse" />
            <span>{config.statusLabel}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border bg-slate-950/80 ${emotionInfo.badge}`}
          >
            <span
              className="w-1.5 h-1.5 rounded-full animate-ping"
              style={{ backgroundColor: emotionInfo.color }}
            />
            <span>{emotionInfo.label} AI</span>
          </span>
        </div>
      </div>

      {/* Main Holographic Centerpiece */}
      <div className="relative z-10 my-auto flex flex-col items-center justify-center py-6 w-full">
        {/* Soft Ambient Glow (Zero borders) */}
        <div
          className={`absolute w-56 h-56 rounded-full blur-3xl transition-opacity duration-700 pointer-events-none ${
            isSleeping
              ? "opacity-15 bg-indigo-600/25"
              : isSpeaking
              ? "opacity-35 bg-purple-600/35"
              : "opacity-25 bg-cyan-600/30"
          }`}
        />

        {/* Central Neural Core: Clean Single Border */}
        <div
          className={`relative w-36 h-36 rounded-full flex items-center justify-center transition-all duration-700 ${
            isSleeping
              ? "scale-90 opacity-70 shadow-lg shadow-indigo-600/20"
              : isSpeaking
              ? "scale-105 shadow-2xl shadow-purple-600/40"
              : isListening
              ? "scale-102 shadow-2xl shadow-cyan-600/40"
              : "scale-100 shadow-xl shadow-indigo-600/30"
          }`}
          style={{
            background: isSleeping
              ? "radial-gradient(circle at 35% 35%, #1e1b4b 0%, #090919 75%, #020208 100%)"
              : `radial-gradient(circle at 35% 35%, ${emotionInfo.color}35 0%, #0d1222 65%, #030611 100%)`,
            border: `1.5px solid ${isSleeping ? "rgba(255,255,255,0.15)" : emotionInfo.color}`,
          }}
        >
          {/* Inner Optics & Waveform Matrix (No extra inner border) */}
          <div className="absolute inset-0 rounded-full flex items-center justify-center overflow-hidden">
            {/* Hologram Scanlines */}
            <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_3px,rgba(255,255,255,0.04)_4px)] pointer-events-none" />

            {/* Speaking Dynamic Voice Equalizer Waveform */}
            {isSpeaking ? (
              <div className="flex items-center gap-1 z-10">
                {[40, 75, 95, 60, 85, 45, 90, 65, 35].map((h, i) => (
                  <div
                    key={i}
                    className="w-1 bg-gradient-to-t from-purple-400 to-indigo-200 rounded-full animate-pulse"
                    style={{
                      height: `${h}%`,
                      animationDuration: `${0.4 + (i % 4) * 0.15}s`,
                    }}
                  />
                ))}
              </div>
            ) : isListening ? (
              /* Listening Audio Frequency Arc */
              <div className="relative flex items-center justify-center">
                <Radio className="w-10 h-10 text-cyan-300 animate-pulse" />
                <div className="absolute w-14 h-14 rounded-full border-2 border-cyan-400/50 animate-ping" />
              </div>
            ) : isSleeping ? (
              /* Sleeping Resting Horizon Pulse */
              <div className="flex flex-col items-center gap-1.5 opacity-60">
                <div className="w-10 h-0.5 bg-indigo-400/60 rounded-full animate-pulse" />
                <span className="text-[9px] font-mono text-indigo-400/80 tracking-widest uppercase">
                  RESTING
                </span>
              </div>
            ) : (
              /* Active Standing Optical Core: Animated Futuristic 3D Cyber Orb */
              <div className="relative flex items-center justify-center w-full h-full">
                {/* 3D Gyro Planetary Orbit Ring 1 */}
                <div
                  className="absolute w-24 h-24 rounded-full border border-dashed border-cyan-400/40 animate-spin-slow pointer-events-none"
                  style={{
                    transform: "rotateX(68deg) rotateY(15deg)",
                  }}
                />
                {/* 3D Gyro Planetary Orbit Ring 2 */}
                <div
                  className="absolute w-20 h-20 rounded-full border border-indigo-400/50 animate-spin-reverse-slow pointer-events-none"
                  style={{
                    transform: "rotateX(55deg) rotateY(-35deg)",
                  }}
                />

                {/* Pulsing Core Hologram Sphere */}
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center relative shadow-[0_0_25px_rgba(99,102,241,0.5)] transition-all animate-float-slow"
                  style={{
                    background: `radial-gradient(circle at 35% 35%, #ffffff 0%, ${emotionInfo.color} 45%, #1e1b4b 85%, #050515 100%)`,
                  }}
                >
                  {/* Subtle Shimmer Overlay */}
                  <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent via-white/30 to-transparent pointer-events-none" />

                  {/* Robot/Companion Core Face Feature */}
                  <Bot className="w-7 h-7 text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.9)] relative z-10" />

                  {/* Micro Energy Particles around the orb */}
                  <span
                    className="absolute -top-1 right-2 w-1.5 h-1.5 rounded-full bg-cyan-300 animate-ping opacity-75"
                  />
                  <span
                    className="absolute -bottom-0.5 left-2.5 w-1 h-1 rounded-full bg-purple-300 animate-pulse"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Floating Hologram Projection Badge */}
          <div className="absolute -bottom-3 px-3 py-0.5 rounded-full bg-black/90 border border-white/20 text-[10px] font-mono font-bold tracking-wider text-slate-200 uppercase shadow-lg shadow-black/80 flex items-center gap-1">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: isSleeping ? "#6366f1" : emotionInfo.color }}
            />
            <span>{persona.name}</span>
          </div>
        </div>

        {/* Projector Base Pedestal */}
        <div className="relative mt-8 flex flex-col items-center">
          <div className="w-44 h-1 bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
          <div className="w-28 h-6 rounded-b-2xl bg-gradient-to-b from-indigo-950/40 to-transparent border-x border-b border-indigo-500/20 flex items-center justify-center">
            <span className="text-[9px] font-mono tracking-widest text-indigo-400/70 uppercase">
              Holo-Projector
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Telemetry Bar */}
      <div className="relative z-10 w-full pt-3 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-400 font-mono gap-2">
        <div className="flex items-center gap-1.5 text-slate-300">
          <Cpu className="w-3.5 h-3.5 text-indigo-400" />
          <span>{config.telemetry}</span>
        </div>

        <div className="flex items-center gap-2">
          <span>Wake Trigger:</span>
          <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-indigo-300 font-semibold">
            &ldquo;{persona.wakePhrase}&rdquo;
          </span>
        </div>
      </div>
    </div>
  );
}
