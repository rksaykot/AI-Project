"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Brain,
  Cpu,
  Database,
  Ear,
  Mic,
  MicOff,
  Moon,
  PhoneIncoming,
  Radio,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCompanion } from "@/context/CompanionContext";
import { CharacterStage } from "@/components/CharacterStage";
import { CompanionStageState, EmotionState } from "@/types/companion";
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";

export default function LiveCompanionStagePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    personas,
    messagesByPersona,
    settings,
    updateSettings,
    sendMessageToPersona,
    triggerIncomingCall,
    lastModelUsed,
    isRealAiActive,
    isSpeakingAudio,
    activeVoiceEngine,
    stopAudioSpeaking,
    wakeUpPersona,
    dbStatus,
  } = useCompanion();

  const persona =
    personas.find((p) => p.id === params.id) ?? personas[0] ?? null;

  const [stageState, setStageState] =
    useState<CompanionStageState>("sleeping");
  const [emotion, setEmotion] = useState<EmotionState>("neutral");
  const [inputText, setInputText] = useState("");
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(settings.wakeWordEnabled);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const messages = persona ? messagesByPersona[persona.id] ?? [] : [];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isAiThinking]);

  const handleWakeUp = React.useCallback(() => {
    if (!persona) return;
    wakeUpPersona(persona.id);
    setStageState("waking_up");
    setEmotion("surprised");

    setTimeout(() => {
      setStageState("standing_active");
      setEmotion("happy");
    }, 1100);
  }, [persona, wakeUpPersona]);

  // Handle final speech captured by voice assistant
  const handleVoiceFinal = React.useCallback(
    async (transcript: string) => {
      if (!persona || !transcript.trim()) return;

      if (stageState === "sleeping") {
        handleWakeUp();
      }

      setStageState("listening");
      setIsAiThinking(true);

      try {
        const result = await sendMessageToPersona(persona.id, transcript, {
          viaVoice: true,
        });
        setIsAiThinking(false);
        setEmotion(result.emotion);
      } catch (err) {
        console.error(err);
        setIsAiThinking(false);
        setStageState("standing_active");
      }
    },
    [persona, stageState, handleWakeUp, sendMessageToPersona]
  );

  // Hook up full voice assistant (wake-word + speech turn capture)
  const {
    isSupported,
    isListening,
    interimTranscript,
    wakePhraseDetected,
    detectedPhraseText,
    errorMsg,
    toggleListening,
    simulateWakeWord,
    simulateSpeechInput,
  } = useVoiceAssistant({
    persona: persona ?? personas[0],
    enabled: wakeWordEnabled,
    isSleeping: stageState === "sleeping",
    onWakeWordDetected: handleWakeUp,
    onSpeechFinal: handleVoiceFinal,
  });

  // Keyboard shortcut (Space or W) to wake up when not typing in textboxes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.code === "Space" || e.code === "KeyW") {
        e.preventDefault();
        handleWakeUp();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleWakeUp]);

  if (!persona) {
    return (
      <div className="p-8 text-center text-slate-400">
        No personas found.{" "}
        <Link href="/personas/new" className="text-indigo-400 underline">
          Create one
        </Link>
        .
      </div>
    );
  }

  const handleSend = async (textToSend?: string, viaVoice = false) => {
    const clean = (textToSend ?? inputText).trim();
    if (!clean) return;

    if (stageState === "sleeping") {
      setStageState("waking_up");
    }

    setInputText("");
    setStageState("listening");
    setIsAiThinking(true);

    try {
      const result = await sendMessageToPersona(persona.id, clean, { viaVoice });
      setIsAiThinking(false);
      setEmotion(result.emotion);
    } catch (err) {
      console.error(err);
      setIsAiThinking(false);
      setStageState("standing_active");
    }
  };

  const quickPrompts = [
    `Hey ${persona.name}, are you awake?`,
    "I feel very tired and have a headache today.",
    "Did I take my afternoon medicine?",
    persona.relationship === "Mother"
      ? "Mom, dupurer khabar kheyechi. Oshudh kheye nao!"
      : persona.relationship === "Brother"
      ? "Yo Bhai, I am coding my Next.js AI project!"
      : "What is on my schedule for today?",
  ];

  return (
    <div className="space-y-5">
      {/* Wake Phrase Detection Visual Banner */}
      {wakePhraseDetected && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 p-3.5 text-slate-950 font-bold text-xs flex items-center justify-between shadow-xl animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 animate-spin text-white" />
            <span>
              Wake phrase detected: &ldquo;{detectedPhraseText || persona.wakePhrase}&rdquo;!
            </span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-black/20 text-[10px] text-white">
            Waking Up & Standing
          </span>
        </div>
      )}

      {/* Persona Switcher Bar & AI Status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {personas.map((p) => (
            <button
              key={p.id}
              onClick={() => router.push(`/companion/${p.id}`)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                p.id === persona.id
                  ? "bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/20"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              {p.name} ({p.relationship})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* AI Model Badge */}
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-medium border ${
              isRealAiActive
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                : "bg-indigo-500/15 border-indigo-500/30 text-indigo-300"
            }`}
          >
            <Cpu className="w-3.5 h-3.5 text-emerald-400" />
            <span>AI: {lastModelUsed}</span>
          </span>

          {/* Database Sync Status Badge */}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border ${
              dbStatus.connected
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-slate-900 border-slate-800 text-slate-400"
            }`}
            title={dbStatus.message}
          >
            <Database className={`w-3.5 h-3.5 ${dbStatus.connected ? "text-emerald-400" : "text-slate-500"}`} />
            <span>DB: {dbStatus.connected ? dbStatus.dialect : "local"}</span>
          </span>

          {/* TTS Audio Engine Badge */}
          {settings.autoSpeakReplies && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
              <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Voice: {activeVoiceEngine !== "none" ? activeVoiceEngine : "auto"}</span>
            </span>
          )}

          {/* Stop Speaking button if active */}
          {isSpeakingAudio && (
            <button
              onClick={stopAudioSpeaking}
              className="px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-rose-600/30 transition animate-pulse"
            >
              <Square className="w-3 h-3 fill-current" />
              Stop Speaking
            </button>
          )}

          <button
            onClick={() =>
              triggerIncomingCall(persona.id, "Live stage check-in call")
            }
            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <PhoneIncoming className="w-3.5 h-3.5" />
            Simulate Call
          </button>
        </div>
      </div>

      {/* Main 2-Column Stage + Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Character Stage & Wake Controls */}
        <div className="lg:col-span-5 space-y-4">
          <CharacterStage
            persona={persona}
            stageState={stageState}
            emotion={emotion}
            showDebugBanner={settings.showStateDebugBanners}
          />

          {/* Voice Pipeline & Wake-Word Control Box */}
          <div className="rounded-3xl bg-[#0c111e] border border-slate-800/90 p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className={`w-4 h-4 ${isListening ? "text-cyan-400 animate-pulse" : "text-slate-500"}`} />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Wake-Word & Voice Listener
                </span>
              </div>

              {/* Toggle switch for Wake-word continuous listener */}
              <button
                onClick={() => {
                  const next = !wakeWordEnabled;
                  setWakeWordEnabled(next);
                  updateSettings({ wakeWordEnabled: next });
                  if (!next && isListening) toggleListening();
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition ${
                  wakeWordEnabled
                    ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                    : "bg-slate-900 border-slate-800 text-slate-400"
                }`}
              >
                {wakeWordEnabled ? "Wake Listener Active" : "Wake Listener Off"}
              </button>
            </div>

            {/* Live Interim Transcript Bubble */}
            {interimTranscript && (
              <div className="p-3 rounded-2xl bg-cyan-950/50 border border-cyan-800/40 text-xs text-cyan-200 flex items-center gap-2 animate-in fade-in">
                <Ear className="w-4 h-4 text-cyan-400 animate-pulse shrink-0" />
                <span className="italic">&ldquo;{interimTranscript}&rdquo;</span>
              </div>
            )}

            {errorMsg && (
              <p className="text-[11px] text-rose-400 bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20">
                {errorMsg}
              </p>
            )}

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={simulateWakeWord}
                className="py-3 px-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20 transition transform active:scale-95"
                title="Trigger wake phrase simulation"
              >
                <Sparkles className="w-4 h-4" />
                Say &ldquo;{persona.wakePhrase}&rdquo;
              </button>

              <button
                onClick={toggleListening}
                className={`py-3 px-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  isListening
                    ? "bg-rose-500/20 border-rose-500/40 text-rose-200 animate-pulse"
                    : "bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-500/30 text-cyan-200"
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-4 h-4" /> Pause Mic
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" /> Start Mic Listen
                  </>
                )}
              </button>
            </div>

            {/* Audio Toggle & Test Voice */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs text-slate-400">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.autoSpeakReplies}
                  onChange={(e) => updateSettings({ autoSpeakReplies: e.target.checked })}
                  className="w-3.5 h-3.5 accent-indigo-500 rounded"
                />
                <span>Auto-Speak AI Replies</span>
              </label>

              <button
                onClick={() => {
                  setStageState("sleeping");
                  setEmotion("neutral");
                  stopAudioSpeaking();
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-400 flex items-center gap-1"
              >
                <Moon className="w-3 h-3" /> Put to Rest
              </button>
            </div>
          </div>
        </div>

        {/* Right: Live Conversation */}
        <div className="lg:col-span-7 rounded-3xl bg-[#0c111e] border border-slate-800/90 flex flex-col h-[560px] overflow-hidden shadow-xl">
          <div className="px-5 py-3.5 border-b border-slate-800/80 bg-slate-900/40 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>Conversation with {persona.name}</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              </h3>
              <p className="text-[11px] text-slate-400">
                Voice preset: {persona.voiceStyle} · {persona.speakingStyle.split(",")[0]}
              </p>
            </div>

            {isSpeakingAudio && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-indigo-300 animate-pulse">
                <Volume2 className="w-4 h-4 text-indigo-400" />
                Speaking...
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    msg.sender === "user"
                      ? "bg-indigo-600 text-white rounded-br-none shadow-md shadow-indigo-600/20"
                      : "bg-slate-900 text-slate-100 border border-slate-800 rounded-bl-none shadow-md"
                  }`}
                >
                  <p>{msg.text}</p>

                  {/* Learned Memory Banner */}
                  {msg.notedMemory && (
                    <div className="mt-2 pt-2 border-t border-slate-800/90 flex items-center gap-1.5 text-[11px] text-amber-300 font-medium">
                      <Brain className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Learned memory: &ldquo;{msg.notedMemory}&rdquo;</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 mt-1 px-1 text-[10px] text-slate-500">
                  <span>{msg.timestamp}</span>
                  {msg.viaVoice && (
                    <span className="text-cyan-400 font-semibold">via Voice</span>
                  )}
                  {msg.emotion && msg.sender === "persona" && (
                    <span className="capitalize text-slate-400">({msg.emotion})</span>
                  )}
                </div>
              </div>
            ))}

            {isAiThinking && (
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900 border border-slate-800 w-fit text-xs text-indigo-300">
                <Sparkles className="w-4 h-4 animate-spin text-indigo-400" />
                <span>{persona.name} is thinking with Gemini...</span>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-4 py-2 border-t border-slate-800/60 bg-slate-900/30 flex gap-2 overflow-x-auto no-scrollbar">
            {quickPrompts.map((chip) => (
              <button
                key={chip}
                onClick={() => handleSend(chip)}
                className="shrink-0 px-3 py-1 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs text-slate-300 hover:text-white transition"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input Bar with Mic button */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 border-t border-slate-800 bg-[#070b14] flex gap-2"
          >
            <button
              type="button"
              onClick={toggleListening}
              className={`p-2.5 rounded-xl border transition ${
                isListening
                  ? "bg-rose-500/25 border-rose-500 text-rose-300 animate-pulse"
                  : "bg-slate-900 border-slate-700 text-slate-400 hover:text-white"
              }`}
              title={isListening ? "Mic active (listening)" : "Click to speak"}
            >
              {isListening ? <Mic className="w-4 h-4 text-rose-400" /> : <MicOff className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={`Message ${persona.name} (English, Bengali, or Banglish)...`}
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isAiThinking}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm font-semibold flex items-center gap-1.5 transition shadow-lg shadow-indigo-600/25"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
