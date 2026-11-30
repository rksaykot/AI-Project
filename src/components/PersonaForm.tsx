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
  Check,
  MessageSquare,
  Sparkles,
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

  const playVoiceSample = (presetId: VoicePresetId) => {
    const preset = VOICE_PRESETS.find((v) => v.id === presetId);
    if (!preset) return;
    setSimulatedVoiceSample(preset.samplePhrase);

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(preset.samplePhrase);
      utt.pitch = preset.pitch;
      utt.rate = preset.rate;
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* FORM ON LEFT (7 COLS) */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 space-y-6 bg-[#0c111e] border border-slate-800/90 rounded-3xl p-6 shadow-xl"
      >
        <div>
          <h2 className="text-xl font-bold text-white">
            {isEdit ? `Edit Persona: ${initialData?.name}` : "Create New Persona"}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Configure character identity, relationship role, wake phrase, voice
            style, and visual presence.
          </p>
        </div>

        {/* Name & Role */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">
              Character Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Maya, Mom, Leo"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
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
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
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
              placeholder="e.g. Chief Executive Secretary, Fitness Guru"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        )}

        {/* Gender & Wake Phrase */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">
              Gender Presentation
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as GenderOption)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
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
              Wake-Up Phrase / Trigger *
            </label>
            <input
              type="text"
              required
              value={wakePhrase}
              onChange={(e) => setWakePhrase(e.target.value)}
              placeholder="e.g. Hey Maya, Hey Mom, Hey Brother"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>
        </div>

        {/* Personality Traits */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-300">
            Personality & Behavior Traits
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
                      ? "bg-indigo-600 border-indigo-500 text-white shadow-sm"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {trait}
                </button>
              );
            })}
          </div>
        </div>

        {/* Speaking Style */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300">
            Speaking Style & Tone Description
          </label>
          <input
            type="text"
            value={speakingStyle}
            onChange={(e) => setSpeakingStyle(e.target.value)}
            placeholder="e.g. Caring Bengali-English with protective tone"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Voice Preset Selector with Audio Preview */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-300">
              Voice Preset Style
            </label>
            <span className="text-[11px] text-indigo-400">
              Click &ldquo;Test Voice&rdquo; to hear audio preview
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {VOICE_PRESETS.map((voice) => (
              <div
                key={voice.id}
                onClick={() => setVoiceStyle(voice.id)}
                className={`p-3 rounded-2xl border cursor-pointer transition flex flex-col justify-between ${
                  voiceStyle === voice.id
                    ? "bg-indigo-600/15 border-indigo-500 text-white shadow-sm"
                    : "bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold">{voice.label}</p>
                    {voiceStyle === voice.id && (
                      <Check className="w-3.5 h-3.5 text-indigo-400" />
                    )}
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
                  className="mt-2 text-[11px] font-medium text-indigo-300 hover:text-white flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Test Voice
                </button>
              </div>
            ))}
          </div>

          {simulatedVoiceSample && (
            <p className="text-xs italic text-slate-400 bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
              Playing sample: &ldquo;{simulatedVoiceSample}&rdquo;
            </p>
          )}
        </div>

        {/* Visual Avatar Preset */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-300">
            Visual Avatar Preset
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {AVATAR_STYLES.map((av) => (
              <div
                key={av.id}
                onClick={() => setAvatarPreset(av.id)}
                className={`p-3 rounded-2xl border cursor-pointer transition flex items-center gap-3 ${
                  avatarPreset === av.id
                    ? "bg-indigo-600/15 border-indigo-500"
                    : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full bg-gradient-to-tr ${av.gradient} ring-2 ${av.ringColor} shrink-0`}
                />
                <div className="overflow-hidden">
                  <p className="text-xs font-semibold text-white truncate">
                    {av.label}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {av.subtitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Greeting & Bio */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300">
            Wake Greeting Message
          </label>
          <input
            type="text"
            value={greeting}
            onChange={(e) => setGreeting(e.target.value)}
            placeholder="What does the persona say upon waking up?"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300">
            Persona Bio & Character Note
          </label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition transform active:scale-98 flex items-center justify-center gap-2"
        >
          <Zap className="w-4 h-4" />
          {isEdit ? "Save Persona Changes" : "Create & Launch Persona"}
        </button>
      </form>

      {/* LIVE PREVIEW CARD ON RIGHT (5 COLS) */}
      <div className="lg:col-span-5 sticky top-20 space-y-4">
        <div className="rounded-3xl bg-gradient-to-b from-[#131b2e] to-[#0a0f1d] border border-slate-800/90 p-6 shadow-2xl flex flex-col items-center text-center space-y-5">
          <div className="w-full flex items-center justify-between text-xs text-slate-400 pb-2 border-b border-slate-800">
            <span className="flex items-center gap-1.5 font-semibold text-indigo-300">
              <Sparkles className="w-3.5 h-3.5" />
              Live Character Preview
            </span>
            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[10px]">
              Ready to Wake
            </span>
          </div>

          {/* Animated Avatar Sphere */}
          <div className="relative my-2">
            <div
              className={`w-28 h-28 rounded-full bg-gradient-to-tr ${selectedAvatar.gradient} p-1 ring-4 ${selectedAvatar.ringColor} shadow-2xl animate-float-slow`}
            >
              <div className="w-full h-full rounded-full bg-[#0a0f1d] flex flex-col items-center justify-center">
                <div className="flex items-center gap-5 mb-2">
                  <div className="w-3 h-3 rounded-full bg-white shadow-sm" />
                  <div className="w-3 h-3 rounded-full bg-white shadow-sm" />
                </div>
                <div className="w-5 h-2 border-b-2 border-white rounded-b-full" />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-bold text-white">
              {name || "Unnamed Persona"}
            </h3>
            <p className="text-xs text-indigo-300 font-medium mt-0.5">
              {relationship === "Custom" ? customRelationshipLabel || "Custom" : relationship} · {gender}
            </p>
          </div>

          {/* Wake Phrase Badge */}
          <div className="px-4 py-2 rounded-2xl bg-slate-900 border border-slate-800 w-full">
            <p className="text-[11px] text-slate-400">Wake-Up Cue</p>
            <p className="text-sm font-mono font-bold text-amber-300 mt-0.5">
              &ldquo;{wakePhrase || "Hey Companion"}&rdquo;
            </p>
          </div>

          {/* Greeting Box */}
          <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/30 text-xs text-slate-200 w-full text-left leading-relaxed">
            <p className="text-[10px] uppercase font-bold text-indigo-400 mb-1 flex items-center gap-1">
              <MessageSquare className="w-3 h-3" />
              Wake Greeting Preview:
            </p>
            &ldquo;{greeting || "Hey! I'm awake and ready to help."}&rdquo;
          </div>

          {/* Selected Traits Chips */}
          <div className="w-full flex flex-wrap gap-1.5 justify-center">
            {selectedTraits.map((t) => (
              <span
                key={t}
                className="px-2.5 py-0.5 rounded-full bg-slate-800 text-[10px] text-slate-300 border border-slate-700"
              >
                {t}
              </span>
            ))}
          </div>

          <p className="text-xs text-slate-400 italic px-2">
            {bio || "Personal companion description will appear here."}
          </p>
        </div>
      </div>
    </div>
  );
}
