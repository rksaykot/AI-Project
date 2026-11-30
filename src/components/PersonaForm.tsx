"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AvatarStyleId,
  GenderOption,
  PersonalityTrait,
  Persona,
  ProactiveFrequency,
  RelationshipRole,
  VoicePresetId,
} from "@/types/companion";
import { AVATAR_STYLES, VOICE_PRESETS } from "@/data/mockCompanions";
import {
  Bot,
  Check,
  Eye,
  MessageSquare,
  Mic,
  Play,
  PlusCircle,
  Sliders,
  Sparkles,
  User,
  Volume2,
  Zap,
} from "lucide-react";
import { useCompanion } from "@/context/CompanionContext";

const RELATIONSHIP_OPTIONS: RelationshipRole[] = [
  "Friend",
  "Mother",
  "Father",
  "Brother",
  "Sister",
  "Cousin",
  "Mentor",
  "Custom",
];

const GENDER_OPTIONS: GenderOption[] = ["Female", "Male", "Custom"];

const TRAIT_OPTIONS: PersonalityTrait[] = [
  "Caring",
  "Playful",
  "Protective",
  "Warm",
  "Strict",
  "Calm",
  "Motivating",
  "Witty",
  "Empathetic",
];

interface PersonaFormProps {
  initialData?: Persona;
  isEdit?: boolean;
}

export function PersonaForm({ initialData, isEdit = false }: PersonaFormProps) {
  const router = useRouter();
  const { addPersona, updatePersona } = useCompanion();

  // Mobile navigation tabs
  const [activeMobileTab, setActiveMobileTab] = useState<
    "identity" | "voice" | "avatar" | "preview"
  >("identity");

  const [name, setName] = useState(initialData?.name ?? "");
  const [relationship, setRelationship] = useState<RelationshipRole>(
    initialData?.relationship ?? "Friend"
  );
  const [customRelationshipLabel, setCustomRelationshipLabel] = useState(
    initialData?.customRelationshipLabel ?? ""
  );
  const [gender, setGender] = useState<GenderOption>(
    initialData?.gender ?? "Female"
  );
  const [wakePhrase, setWakePhrase] = useState(
    initialData?.wakePhrase ?? "Hey Maya"
  );
  const [selectedTraits, setSelectedTraits] = useState<PersonalityTrait[]>(
    initialData?.personalityTraits ?? ["Caring", "Playful"]
  );
  const [speakingStyle, setSpeakingStyle] = useState(
    initialData?.speakingStyle ?? "Warm and affectionate with casual humor"
  );
  const [voiceStyle, setVoiceStyle] = useState<VoicePresetId>(
    initialData?.voiceStyle ?? "warm-alto"
  );
  const [avatarPreset, setAvatarPreset] = useState<AvatarStyleId>(
    initialData?.avatarPreset ?? "aurora-companion"
  );
  const [bio, setBio] = useState(
    initialData?.bio ??
      "Your attentive personal secretary and companion who keeps your day organized."
  );
  const [greeting, setGreeting] = useState(
    initialData?.greeting ??
      "Hey! I am awake and right here. What are we getting done together?"
  );
  const [proactiveFrequency, setProactiveFrequency] =
    useState<ProactiveFrequency>(
      initialData?.proactiveFrequency ?? "balanced"
    );

  const [simulatedVoiceSample, setSimulatedVoiceSample] = useState("");
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const toggleTrait = (trait: PersonalityTrait) => {
    if (selectedTraits.includes(trait)) {
      if (selectedTraits.length > 1) {
        setSelectedTraits(selectedTraits.filter((t) => t !== trait));
      }
    } else {
      setSelectedTraits([...selectedTraits, trait]);
    }
  };

  const handleRelationshipChange = (role: RelationshipRole) => {
    setRelationship(role);
    if (!name || name === "Maya" || name === "Mom" || name === "Brother") {
      if (role === "Mother") {
        setName("Mom");
        setWakePhrase("Hey Mom");
        setGender("Female");
        setAvatarPreset("warm-hearth");
        setVoiceStyle("gentle-soprano");
        setGreeting("Sweetheart, I am here! Did you eat and take your medicine?");
      } else if (role === "Brother") {
        setName("Leo");
        setWakePhrase("Hey Brother");
        setGender("Male");
        setAvatarPreset("cyber-pulse");
        setVoiceStyle("bright-tenor");
        setGreeting("Yo Bhai! I'm awake. Ready to crush your coding sprint?");
      } else if (role === "Father") {
        setName("Dad");
        setWakePhrase("Hey Dad");
        setGender("Male");
        setAvatarPreset("zen-guardian");
        setVoiceStyle("steady-baritone");
        setGreeting("Hello son. I'm here. Let's make steady progress today.");
      }
    }
  };

  const playVoiceSample = (presetId: VoicePresetId, customText?: string) => {
    const preset = VOICE_PRESETS.find((v) => v.id === presetId);
    if (!preset) return;
    const textToSpeak = customText || preset.samplePhrase;
    setSimulatedVoiceSample(textToSpeak);

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(textToSpeak);
      utt.pitch = preset.pitch;
      utt.rate = preset.rate;
      setIsPlayingAudio(true);
      utt.onend = () => setIsPlayingAudio(false);
      utt.onerror = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utt);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (isEdit && initialData) {
      updatePersona(initialData.id, {
        name: name.trim(),
        relationship,
        customRelationshipLabel:
          relationship === "Custom" ? customRelationshipLabel : undefined,
        gender,
        wakePhrase: wakePhrase.trim() || `Hey ${name}`,
        personalityTraits: selectedTraits,
        speakingStyle,
        voiceStyle,
        avatarPreset,
        bio,
        greeting,
        proactiveFrequency,
      });
      router.push(`/companion/${initialData.id}`);
    } else {
      const created = addPersona({
        name: name.trim(),
        relationship,
        customRelationshipLabel:
          relationship === "Custom" ? customRelationshipLabel : undefined,
        gender,
        wakePhrase: wakePhrase.trim() || `Hey ${name}`,
        personalityTraits: selectedTraits,
        speakingStyle,
        voiceStyle,
        avatarPreset,
        accentColor: "#818cf8",
        bio,
        greeting,
        proactiveFrequency,
      });
      router.push(`/companion/${created.id}`);
    }
  };

  const selectedAvatar =
    AVATAR_STYLES.find((a) => a.id === avatarPreset) ?? AVATAR_STYLES[0];
  const selectedVoice =
    VOICE_PRESETS.find((v) => v.id === voiceStyle) ?? VOICE_PRESETS[0];

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-28 md:pb-12">
      {/* Studio Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-300 text-xs font-semibold border border-indigo-500/20 mb-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Persona Studio</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            {isEdit ? `Edit Persona: ${initialData?.name}` : "Create AI Companion"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Configure vocal cadence, wake-up cue, personality traits, and holographic avatar.
          </p>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="lg:hidden flex items-center p-1 rounded-2xl bg-[#0c101e] border border-white/10 text-xs">
          {[
            { id: "identity", label: "Identity", icon: User },
            { id: "voice", label: "Voice", icon: Volume2 },
            { id: "avatar", label: "Avatar", icon: Sparkles },
            { id: "preview", label: "Preview", icon: Eye },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeMobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveMobileTab(tab.id as typeof activeMobileTab)}
                className={`flex-1 py-1.5 px-2 rounded-xl font-medium flex items-center justify-center gap-1.5 transition ${
                  active
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="text-[11px]">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid Layout: Desktop 7/5 Split, Mobile Single Tab View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* FORM COLUMN (7 cols on Desktop) */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 space-y-5"
        >
          {/* SECTION 1: IDENTITY & ROLE */}
          <div
            className={`rounded-3xl bg-[#0c101e]/90 border border-white/[0.08] p-5 sm:p-6 space-y-4 shadow-xl backdrop-blur-xl ${
              activeMobileTab !== "identity" ? "hidden lg:block" : "block"
            }`}
          >
            <div className="flex items-center gap-2 pb-2 border-b border-white/[0.06]">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-400">
                <User className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-bold text-white tracking-wide">
                1. Identity & Wake Trigger
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Companion Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Maya, Mom, Leo"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/60 transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Relationship / Role *
                </label>
                <select
                  value={relationship}
                  onChange={(e) =>
                    handleRelationshipChange(e.target.value as RelationshipRole)
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-sm text-white focus:outline-none focus:border-indigo-500/60 transition"
                >
                  {RELATIONSHIP_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {relationship === "Custom" && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Custom Role Label
                </label>
                <input
                  type="text"
                  value={customRelationshipLabel}
                  onChange={(e) => setCustomRelationshipLabel(e.target.value)}
                  placeholder="e.g. Chief Executive Secretary, Fitness Coach"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/60 transition"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Gender Presentation
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as GenderOption)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-sm text-white focus:outline-none focus:border-indigo-500/60 transition"
                >
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Wake-Up Cue / Wake Phrase *
                </label>
                <div className="relative">
                  <Mic className="absolute left-3 top-3 w-4 h-4 text-amber-400" />
                  <input
                    type="text"
                    required
                    value={wakePhrase}
                    onChange={(e) => setWakePhrase(e.target.value)}
                    placeholder="e.g. Hey Maya"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-sm font-mono text-amber-300 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/60 transition"
                  />
                </div>
              </div>
            </div>

            <div className="lg:hidden pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveMobileTab("voice")}
                className="px-4 py-2 rounded-xl bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-xs font-semibold flex items-center gap-1.5"
              >
                <span>Next: Voice & Tone</span>
                <span>→</span>
              </button>
            </div>
          </div>

          {/* SECTION 2: VOICE & PERSONALITY */}
          <div
            className={`rounded-3xl bg-[#0c101e]/90 border border-white/[0.08] p-5 sm:p-6 space-y-4 shadow-xl backdrop-blur-xl ${
              activeMobileTab !== "voice" ? "hidden lg:block" : "block"
            }`}
          >
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                  <Volume2 className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-bold text-white tracking-wide">
                  2. Voice & Personality
                </h2>
              </div>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Tap speaker to test voice
              </span>
            </div>

            {/* Voice Presets Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {VOICE_PRESETS.map((voice) => {
                const isSelected = voiceStyle === voice.id;
                return (
                  <div
                    key={voice.id}
                    onClick={() => setVoiceStyle(voice.id)}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition flex flex-col justify-between gap-2.5 ${
                      isSelected
                        ? "bg-indigo-600/20 border-indigo-500/80 shadow-lg shadow-indigo-600/10 text-white"
                        : "bg-slate-900/70 border-white/[0.06] text-slate-300 hover:border-white/20"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">
                          {voice.label}
                        </span>
                        {isSelected ? (
                          <span className="w-4 h-4 rounded-full bg-indigo-500 flex items-center justify-center text-white">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {voice.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playVoiceSample(voice.id);
                      }}
                      className="self-start text-[11px] font-semibold text-indigo-300 hover:text-white flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 transition"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Hear Voice</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Personality Traits Chips */}
            <div className="space-y-2 pt-1">
              <label className="text-xs font-semibold text-slate-300">
                Personality Traits (Select up to 4)
              </label>
              <div className="flex flex-wrap gap-2">
                {TRAIT_OPTIONS.map((trait) => {
                  const active = selectedTraits.includes(trait);
                  return (
                    <button
                      type="button"
                      key={trait}
                      onClick={() => toggleTrait(trait)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                        active
                          ? "bg-gradient-to-r from-indigo-600 to-indigo-500 text-white border-indigo-400 shadow-md shadow-indigo-600/20"
                          : "bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {trait}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Speaking Style Prompt */}
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-semibold text-slate-300">
                Speaking Style Prompt & Tone
              </label>
              <input
                type="text"
                value={speakingStyle}
                onChange={(e) => setSpeakingStyle(e.target.value)}
                placeholder="e.g. Caring Bengali-English with protective tone"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/60 transition"
              />
            </div>

            <div className="lg:hidden pt-2 flex justify-between">
              <button
                type="button"
                onClick={() => setActiveMobileTab("identity")}
                className="px-3 py-2 rounded-xl text-slate-400 text-xs font-medium"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setActiveMobileTab("avatar")}
                className="px-4 py-2 rounded-xl bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-xs font-semibold flex items-center gap-1.5"
              >
                <span>Next: Avatar & Style</span>
                <span>→</span>
              </button>
            </div>
          </div>

          {/* SECTION 3: AVATAR & GREETING */}
          <div
            className={`rounded-3xl bg-[#0c101e]/90 border border-white/[0.08] p-5 sm:p-6 space-y-4 shadow-xl backdrop-blur-xl ${
              activeMobileTab !== "avatar" ? "hidden lg:block" : "block"
            }`}
          >
            <div className="flex items-center gap-2 pb-2 border-b border-white/[0.06]">
              <div className="w-7 h-7 rounded-lg bg-fuchsia-500/15 border border-fuchsia-500/25 flex items-center justify-center text-fuchsia-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-bold text-white tracking-wide">
                3. Holographic Avatar & Greeting
              </h2>
            </div>

            {/* Avatar Styles Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {AVATAR_STYLES.map((av) => {
                const isSelected = avatarPreset === av.id;
                return (
                  <div
                    key={av.id}
                    onClick={() => setAvatarPreset(av.id)}
                    className={`p-3 rounded-2xl border cursor-pointer transition flex items-center gap-3 ${
                      isSelected
                        ? "bg-fuchsia-600/20 border-fuchsia-500/80 shadow-lg shadow-fuchsia-600/10"
                        : "bg-slate-900/70 border-white/[0.06] hover:border-white/20"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-full bg-gradient-to-tr ${av.gradient} ring-2 ${av.ringColor} shrink-0 flex items-center justify-center`}
                    >
                      <Bot className="w-4 h-4 text-white drop-shadow" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white truncate">
                        {av.label}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {av.subtitle}
                      </p>
                    </div>
                    {isSelected && (
                      <span className="w-4 h-4 rounded-full bg-fuchsia-500 flex items-center justify-center text-white shrink-0">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Wake Greeting Message */}
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-semibold text-slate-300">
                Wake Greeting Speech (Read aloud upon wake-up)
              </label>
              <input
                type="text"
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                placeholder="What does the persona speak when woken up?"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/60 transition"
              />
            </div>

            {/* Persona Bio */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">
                Persona Background Bio
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Brief summary of their context and role..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/60 transition"
              />
            </div>

            <div className="lg:hidden pt-2 flex justify-between">
              <button
                type="button"
                onClick={() => setActiveMobileTab("voice")}
                className="px-3 py-2 rounded-xl text-slate-400 text-xs font-medium"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setActiveMobileTab("preview")}
                className="px-4 py-2 rounded-xl bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-xs font-semibold flex items-center gap-1.5"
              >
                <span>Next: Review Preview</span>
                <span>→</span>
              </button>
            </div>
          </div>

          {/* Submit Action Button */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 text-white font-bold text-sm shadow-xl shadow-indigo-600/30 transition transform active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4 text-amber-300" />
              <span>{isEdit ? "Save Persona Configuration" : "Deploy Persona Live"}</span>
            </button>
          </div>
        </form>

        {/* LIVE CHARACTER PREVIEW CARD (5 cols on Desktop, Tab on Mobile) */}
        <div
          className={`lg:col-span-5 sticky top-20 ${
            activeMobileTab !== "preview" ? "hidden lg:block" : "block"
          }`}
        >
          <div className="rounded-3xl bg-gradient-to-b from-[#11182c] via-[#0a0f1d] to-[#070a14] border border-white/10 p-6 shadow-2xl flex flex-col items-center text-center space-y-4 backdrop-blur-2xl">
            {/* Header */}
            <div className="w-full flex items-center justify-between text-xs text-slate-400 pb-3 border-b border-white/[0.08]">
              <span className="flex items-center gap-1.5 font-bold text-indigo-300">
                <Sparkles className="w-3.5 h-3.5" />
                Live Character Preview
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 text-[10px] font-mono">
                ● Ready to Wake
              </span>
            </div>

            {/* Gyroscopic Hologram Stage */}
            <div className="relative my-4 flex items-center justify-center">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-dashed border-cyan-400/40 animate-[spin_16s_linear_infinite]" />
                <div className="absolute inset-2 rounded-full border border-indigo-500/40 animate-[spin_10s_linear_infinite_reverse]" />
                <div
                  className={`absolute inset-4 rounded-full bg-gradient-to-tr ${selectedAvatar.gradient} opacity-25 blur-xl`}
                />

                {/* Core Avatar Sphere */}
                <div className="relative w-22 h-22 rounded-2xl bg-[#070a14]/95 border border-white/20 shadow-2xl flex flex-col items-center justify-center backdrop-blur-xl">
                  <div className="relative flex items-center justify-center">
                    <Bot className="w-9 h-9 text-cyan-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.8)]" />
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#070a14] animate-pulse" />
                  </div>
                  <div className="flex items-center gap-1 mt-1.5">
                    <span className="w-1 h-2 rounded-full bg-cyan-400 animate-pulse" />
                    <span className="w-1 h-3.5 rounded-full bg-indigo-400 animate-pulse delay-75" />
                    <span className="w-1 h-2 rounded-full bg-fuchsia-400 animate-pulse delay-150" />
                  </div>
                </div>
              </div>
            </div>

            {/* Persona Identity Title */}
            <div>
              <h3 className="text-xl font-bold text-white tracking-tight">
                {name || "Unnamed Companion"}
              </h3>
              <p className="text-xs text-indigo-300 font-medium mt-0.5">
                {relationship === "Custom"
                  ? customRelationshipLabel || "Custom"
                  : relationship}{" "}
                · {gender}
              </p>
            </div>

            {/* Wake Phrase Badge */}
            <div className="px-4 py-2.5 rounded-2xl bg-slate-900/80 border border-white/10 w-full">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Voice Wake Trigger
              </span>
              <p className="text-sm font-mono font-bold text-amber-300 mt-0.5">
                &ldquo;{wakePhrase || "Hey Companion"}&rdquo;
              </p>
            </div>

            {/* Live Audio Test Button */}
            <button
              type="button"
              onClick={() => playVoiceSample(voiceStyle, greeting)}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold flex items-center justify-center gap-2 transition"
            >
              <Volume2 className="w-4 h-4" />
              <span>{isPlayingAudio ? "Speaking Greeting..." : "Listen to Wake Greeting"}</span>
            </button>

            {/* Wake Greeting Message */}
            <div className="p-3.5 rounded-2xl bg-indigo-950/30 border border-indigo-500/20 text-xs text-slate-300 w-full text-left leading-relaxed">
              <span className="text-[10px] uppercase font-bold text-indigo-400 block mb-1">
                Wake Speech Text:
              </span>
              &ldquo;{greeting || "Hey! I am awake and right here."}&rdquo;
            </div>

            {/* Traits Pills */}
            <div className="w-full flex flex-wrap gap-1.5 justify-center pt-1">
              {selectedTraits.map((t) => (
                <span
                  key={t}
                  className="px-2.5 py-0.5 rounded-full bg-slate-900 text-[10px] text-slate-300 border border-white/10"
                >
                  {t}
                </span>
              ))}
            </div>

            <p className="text-[11px] text-slate-400 italic line-clamp-2">
              {bio || "Personal companion description will appear here."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
