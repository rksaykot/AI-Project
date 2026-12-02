"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Bot,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Cpu,
  Edit2,
  Eye,
  History,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  Phone,
  Pill,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  SquarePen,
  Trash2,
  Volume2,
  VolumeX,
  X,
  Zap,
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
    chatSessions,
    activeSessionId,
    setActiveSessionId,
    createNewChatSession,
    renameChatSession,
    deleteChatSession,
    editMessage,
    deleteMessage,
    regenerateResponse,
    clearChatHistory,
    settings,
    updateSettings,
    sendMessageToPersona,
    triggerIncomingCall,
    isSpeakingAudio,
    stopAudioSpeaking,
    wakeUpPersona,
  } = useCompanion();

  const persona =
    personas.find((p) => p.id === params.id) ?? personas[0] ?? null;

  const [stageState, setStageState] =
    useState<CompanionStageState>("standing_active");
  const [emotion, setEmotion] = useState<EmotionState>("neutral");
  const [inputText, setInputText] = useState("");
  const [isAiThinking, setIsAiThinking] = useState(false);

  // Gemini-style UI States
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isPersonaMenuOpen, setIsPersonaMenuOpen] = useState(false);
  const [isStageModalOpen, setIsStageModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [renamingSessionId, setRenamingSessionId] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState("");

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const isInitialMount = useRef(true);

  // All messages for this persona
  const allPersonaMessages = persona ? messagesByPersona[persona.id] ?? [] : [];

  // Filter messages for current active session
  const personaSessions = chatSessions.filter((s) => s.personaId === persona?.id);
  const currentMessages = React.useMemo(() => {
    if (!persona) return [];
    // No sessions at all → show nothing (welcome/empty state)
    if (personaSessions.length === 0) return [];
    // No active session selected yet → empty until one is selected or created
    if (!activeSessionId) return [];
    return allPersonaMessages.filter((m) => m.sessionId === activeSessionId);
  }, [persona, allPersonaMessages, activeSessionId, personaSessions.length]);

  // Only scroll inner message container when new messages arrive; NEVER scroll or jump window on mount
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [currentMessages.length, isAiThinking]);

  // Session selection: pick existing session, or clear if deleted
  useEffect(() => {
    if (!persona) return;
    if (personaSessions.length === 0) {
      // All sessions deleted → clear activeSessionId so welcome state shows
      if (activeSessionId) setActiveSessionId(null);
      return;
    }
    // If active session no longer exists for this persona, switch to the first one
    const activeExists = personaSessions.some((s) => s.id === activeSessionId);
    if (!activeExists) {
      setActiveSessionId(personaSessions[0].id);
    }
  }, [persona?.id, personaSessions.length, activeSessionId, setActiveSessionId]);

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

  // Voice assistant final speech callback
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

  const {
    isListening,
    interimTranscript,
    wakePhraseDetected,
    detectedPhraseText,
    systemVoiceNotice,
    toggleListening,
  } = useVoiceAssistant({
    persona: persona ?? personas[0],
    enabled: settings.wakeWordEnabled,
    isSleeping: stageState === "sleeping",
    onWakeWordDetected: handleWakeUp,
    onSpeechFinal: handleVoiceFinal,
  });

  if (!persona) {
    return (
      <div className="h-full flex items-center justify-center p-8 text-center text-slate-400">
        <div className="space-y-3">
          <Bot className="w-12 h-12 text-indigo-400 mx-auto animate-pulse" />
          <p>No personas found.</p>
          <Link
            href="/personas/new"
            className="inline-block px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
          >
            Create Persona
          </Link>
        </div>
      </div>
    );
  }

  // Quick 1-click New Chat action (Prepares fresh session without creating empty phantom threads)
  const handleStartNewChat = () => {
    const newId = `sess-${Date.now()}`;
    setActiveSessionId(newId);
    setInputText("");
    setIsSidebarOpen(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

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

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveEdit = async (msgId: string) => {
    if (!editingText.trim()) return;
    await editMessage(persona.id, msgId, editingText.trim());
    setEditingMsgId(null);
  };

  // Quick suggestion prompts for this persona
  const quickPrompts = [
    {
      icon: Calendar,
      title: "Schedule & Tasks",
      prompt: `Hey ${persona.name}, what's on my priority schedule today?`,
    },
    {
      icon: Pill,
      title: "Health & Routine",
      prompt:
        persona.relationship === "Mother"
          ? "Mom, dupurer khabar kheyechi. Oshudh kheye nao!"
          : "Remind me to hydrate, stretch, and take my afternoon medicine.",
    },
    {
      icon: Zap,
      title: "Energy & Focus",
      prompt: "Amar matha betha korche ar khub klanto lagche. Need a short reset.",
    },
    {
      icon: MessageSquare,
      title: "Daily Catch-Up",
      prompt:
        persona.relationship === "Brother"
          ? "Yo Bhai, I am coding my Next.js AI companion app! How is your day going?"
          : `Hey ${persona.name}, let's plan my weekly sprint milestones together.`,
    },
  ];

  return (
    <div className="relative flex flex-1 min-h-0 w-full bg-[#070913] text-slate-100 overflow-hidden">
      {/* 1. SLIDE-OUT HISTORY & THREADS DRAWER (Gemini Style) */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-[84vw] max-w-72 md:w-80 bg-[#080b16]/98 border-r border-white/10 flex flex-col backdrop-blur-2xl transition-transform duration-300 ease-in-out shadow-2xl shadow-black/90 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Drawer Header */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-indigo-400" />
            <h2 className="font-bold text-sm text-white">Conversation History</h2>
          </div>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Big Prominent '+ New Chat' Button */}
        <div className="p-4 border-b border-white/5">
          <button
            onClick={handleStartNewChat}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 transition transform active:scale-98"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-1">
          <p className="px-2 py-1 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Recent with {persona.name}
          </p>

          {personaSessions.length === 0 ? (
            <p className="p-4 text-xs text-slate-500 text-center italic">
              No saved threads yet. Click &ldquo;New Chat&rdquo; above.
            </p>
          ) : (
            personaSessions.map((session) => {
              const isCurrent = activeSessionId === session.id;
              const isRenaming = renamingSessionId === session.id;

              return (
                <div
                  key={session.id}
                  className={`group rounded-xl p-2.5 border text-xs transition flex items-center justify-between gap-2 cursor-pointer ${
                    isCurrent
                      ? "bg-indigo-600/20 border-indigo-500/50 text-white font-medium"
                      : "bg-transparent border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-200"
                  }`}
                  onClick={() => {
                    setActiveSessionId(session.id);
                    setIsSidebarOpen(false);
                  }}
                >
                  {isRenaming ? (
                    <div
                      className="flex items-center gap-1.5 flex-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={renameInput}
                        onChange={(e) => setRenameInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            renameChatSession(session.id, renameInput);
                            setRenamingSessionId(null);
                          }
                        }}
                        className="flex-1 px-2 py-1 bg-slate-900 border border-indigo-500 rounded text-xs text-white"
                        autoFocus
                      />
                      <button
                        onClick={() => {
                          renameChatSession(session.id, renameInput);
                          setRenamingSessionId(null);
                        }}
                        className="p-1 text-emerald-400 hover:bg-emerald-500/20 rounded"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 truncate flex-1">
                      <MessageSquare className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span className="truncate">{session.title}</span>
                    </div>
                  )}

                  {!isRenaming && (
                    <div
                      className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => {
                          setRenamingSessionId(session.id);
                          setRenameInput(session.title);
                        }}
                        className="p-1 text-slate-400 hover:text-white rounded"
                        title="Rename"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => deleteChatSession(session.id)}
                        className="p-1 text-slate-400 hover:text-rose-400 rounded"
                        title="Delete"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-400 bg-slate-950/40">
          <button
            onClick={() => {
              if (confirm(`Clear all conversation messages for ${persona.name}?`)) {
                clearChatHistory(persona.id);
              }
            }}
            className="text-rose-400 hover:underline flex items-center gap-1.5 text-[11px]"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear Current Chat</span>
          </button>

          <Link
            href="/personas/new"
            className="text-indigo-400 hover:underline flex items-center gap-1 text-[11px]"
          >
            <Plus className="w-3 h-3" />
            <span>New Persona</span>
          </Link>
        </div>
      </aside>

      {/* 2. MAIN CHAT CONTAINER (Full Width & Clean) */}
      <div className="flex-1 flex flex-col min-h-0 min-w-0 overflow-hidden">
        {/* TOP MINIMAL APP BAR (Gemini Style - Sticky Top) */}
        <header className="sticky top-0 h-14 px-2.5 sm:px-5 border-b border-white/[0.08] bg-[#080b16]/95 backdrop-blur-xl flex items-center justify-between gap-2 shrink-0 z-30">
          {/* Left: Menu Toggle & Persona Dropdown Selector */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="w-9 h-9 rounded-xl text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition shrink-0"
              title="Open Chat History & Sessions"
              aria-label="Open Chat History"
            >
              <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Persona Dropdown (Like 'Gemini Auto ▾') */}
            <div className="relative min-w-0">
              <button
                onClick={() => setIsPersonaMenuOpen(!isPersonaMenuOpen)}
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-semibold transition max-w-full min-w-0"
              >
                <div className="relative flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-cyan-300" />
                  <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400 ring-1 ring-slate-900" />
                </div>
                <span className="truncate">{persona.name}</span>
                <span className="text-[10px] text-indigo-300 opacity-80 hidden sm:inline shrink-0">
                  ({persona.relationship})
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {/* Persona Switcher Popup Menu */}
              {isPersonaMenuOpen && (
                <>
                  <div
                    onClick={() => setIsPersonaMenuOpen(false)}
                    className="fixed inset-0 z-30"
                  />
                  <div className="absolute top-full left-0 mt-1.5 w-56 rounded-2xl bg-[#0b0f1d] border border-white/15 shadow-2xl p-2 z-40 space-y-1">
                    <p className="px-2 py-1 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                      Switch Active Persona
                    </p>
                    {personas.map((p) => {
                      const isSelected = p.id === persona.id;
                      return (
                        <button
                          key={p.id}
                          onClick={() => {
                            setIsPersonaMenuOpen(false);
                            router.push(`/companion/${p.id}`);
                          }}
                          className={`w-full px-3 py-2 rounded-xl text-xs flex items-center justify-between transition ${
                            isSelected
                              ? "bg-indigo-600/20 text-white border border-indigo-500/40 font-semibold"
                              : "text-slate-300 hover:bg-white/5 hover:text-white"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Bot className="w-3.5 h-3.5 text-indigo-400" />
                            <span>{p.name}</span>
                          </div>
                          <span className="text-[10px] text-slate-500">
                            {p.relationship}
                          </span>
                        </button>
                      );
                    })}

                    <div className="pt-1 border-t border-white/5">
                      <Link
                        href="/personas/new"
                        onClick={() => setIsPersonaMenuOpen(false)}
                        className="w-full px-3 py-2 rounded-xl text-xs text-indigo-300 hover:bg-indigo-500/10 flex items-center gap-2"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Create Custom Persona</span>
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right: Quick Action Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Instant New Chat Button (1-Click) */}
            <button
              onClick={handleStartNewChat}
              className="h-9 px-2.5 sm:px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/25 transition transform active:scale-95 shrink-0"
              title="Start a fresh conversation"
              aria-label="New Chat"
            >
              <SquarePen className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="hidden sm:inline text-xs font-semibold">New Chat</span>
            </button>

            {/* Simulate Call Button */}
            <button
              onClick={() =>
                triggerIncomingCall(
                  persona.id,
                  `Spontaneous Care Check-In Call from ${persona.name}`
                )
              }
              className="w-9 h-9 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 flex items-center justify-center transition shrink-0"
              title="Simulate Instant Voice Call"
              aria-label="Voice Call"
            >
              <Phone className="w-4 h-4" />
            </button>

            {/* 3D Holographic Stage Toggle */}
            <button
              onClick={() => setIsStageModalOpen(true)}
              className="w-9 h-9 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 flex items-center justify-center transition shrink-0"
              title="Open 3D Holographic Character Stage"
              aria-label="Open Holographic Stage"
            >
              <Bot className="w-4 h-4" />
            </button>

            {/* Auto-Speak Toggle */}
            <button
              onClick={() => {
                if (settings.autoSpeakReplies) stopAudioSpeaking();
                updateSettings({ autoSpeakReplies: !settings.autoSpeakReplies });
              }}
              className={`w-9 h-9 rounded-xl border flex items-center justify-center transition shrink-0 ${
                settings.autoSpeakReplies
                  ? "bg-indigo-500/20 border-indigo-500/40 text-indigo-300"
                  : "bg-slate-900 border-slate-800 text-slate-500"
              }`}
              title={settings.autoSpeakReplies ? "Voice Output Active" : "Voice Output Muted"}
              aria-label="Toggle Voice Output"
            >
              {settings.autoSpeakReplies ? (
                <Volume2 className="w-4 h-4 text-indigo-400" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        {/* 3. DIALOGUE MESSAGE STREAM (Full Width Scrollable, Centered Content) */}
        <div
          ref={messagesContainerRef}
          className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden custom-scrollbar"
        >
          <div className="max-w-4xl w-full mx-auto px-3 py-4 sm:px-6 sm:py-5 min-h-full flex flex-col">
            {/* Wake Phrase Detection Banner */}
            {wakePhraseDetected && (
              <div className="mb-4 p-3 rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-indigo-500/20 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between shadow-lg animate-bounce">
                <span className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Wake phrase detected: &ldquo;{detectedPhraseText}&rdquo;! Character is active.</span>
                </span>
              </div>
            )}

            {/* EMPTY STATE: GEMINI STYLE GREETING & SUGGESTION CARDS */}
            {currentMessages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-2 sm:py-6 px-1 space-y-5">
                {/* Center Persona Avatar (Single clean border) */}
                <div className="relative flex items-center justify-center">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 border border-white/20 flex items-center justify-center shadow-xl shadow-indigo-600/30">
                    <Bot className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                  </div>
                </div>

                <div className="space-y-1.5 px-2">
                  <h3 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                    Hey! I&apos;m {persona.name}.
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed line-clamp-3">
                    {persona.bio}
                  </p>
                </div>

                {/* 4 Gemini-Style Quick Prompt Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 w-full max-w-xl text-left pt-1">
                  {quickPrompts.map((card, idx) => {
                    const Icon = card.icon;
                    return (
                      <button
                        key={idx}
                        onClick={() => handleSend(card.prompt)}
                        disabled={isAiThinking}
                        className="p-3 sm:p-3.5 rounded-2xl bg-[#0b0f1e]/90 hover:bg-[#12182d] border border-white/10 hover:border-indigo-500/40 transition active:scale-[0.99] group flex flex-col justify-between text-left shadow-lg"
                      >
                        <div className="flex items-center gap-2 text-indigo-400 mb-1">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="text-xs font-semibold text-slate-300 group-hover:text-white">
                            {card.title}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                          &ldquo;{card.prompt}&rdquo;
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {currentMessages.map((msg) => {
              const isUser = msg.sender === "user";
              const isEditing = editingMsgId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`group flex flex-col w-full ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`flex items-start gap-2.5 sm:gap-3 max-w-[92%] sm:max-w-[82%] md:max-w-[76%] min-w-0 ${
                      isUser ? "flex-row-reverse" : "flex-row"
                    }`}
                  >
                    {/* Desktop Persona Avatar on AI messages */}
                    {!isUser && (
                      <div className="hidden sm:flex w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 items-center justify-center text-white shrink-0 shadow-md shadow-indigo-600/30 mt-0.5">
                        <Bot className="w-4 h-4" />
                      </div>
                    )}

                    {/* Message Bubble */}
                    <div className="space-y-1 min-w-0 max-w-full">
                      {!isUser && (
                        <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] text-slate-400 font-mono pl-0.5 flex-wrap">
                          <span className="sm:hidden w-5 h-5 rounded-md bg-gradient-to-tr from-indigo-600 to-purple-600 inline-flex items-center justify-center text-white shrink-0">
                            <Bot className="w-3 h-3" />
                          </span>
                          <span className="font-bold text-slate-300">{persona.name}</span>
                          <span>· {msg.timestamp}</span>
                          {msg.emotion && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                              {msg.emotion}
                            </span>
                          )}
                        </div>
                      )}

                      <div
                        className={`rounded-2xl px-3.5 py-2.5 sm:p-4 text-[13.5px] sm:text-sm leading-relaxed break-words overflow-hidden ${
                          isUser
                            ? "bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-tr-sm shadow-lg shadow-indigo-600/20"
                            : "bg-[#0b0f1d] border border-white/10 text-slate-200 rounded-tl-sm shadow-md"
                        }`}
                      >
                        {isEditing ? (
                          <div className="space-y-2 min-w-[200px]">
                            <textarea
                              rows={2}
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-base sm:text-xs"
                            />
                            <div className="flex items-center gap-2 justify-end">
                              <button
                                onClick={() => setEditingMsgId(null)}
                                className="px-2.5 py-1 text-xs text-slate-400 hover:text-white"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => handleSaveEdit(msg.id)}
                                className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                        )}
                      </div>

                      {/* Under-Message Action Buttons (Gemini Style) */}
                      <div
                        className={`flex items-center gap-1 sm:gap-1.5 pt-0.5 text-slate-500 ${
                          isUser ? "justify-end" : "justify-start pl-0.5"
                        }`}
                      >
                        {/* Audio Playback for AI */}
                        {!isUser && (
                          <button
                            onClick={() => {
                              if (isSpeakingAudio) stopAudioSpeaking();
                              else {
                                if (typeof window !== "undefined" && "speechSynthesis" in window) {
                                  window.speechSynthesis.cancel();
                                  const utt = new SpeechSynthesisUtterance(msg.text);
                                  window.speechSynthesis.speak(utt);
                                }
                              }
                            }}
                            className="p-1.5 hover:text-indigo-300 transition rounded-lg hover:bg-white/5"
                            title="Play Voice Audio"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Copy Button */}
                        <button
                          onClick={() => handleCopy(msg.text, msg.id)}
                          className="p-1.5 hover:text-slate-300 transition rounded-lg hover:bg-white/5"
                          title="Copy message"
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {/* Regenerate for last AI message */}
                        {!isUser && (
                          <button
                            onClick={() => regenerateResponse(persona.id)}
                            className="p-1.5 hover:text-indigo-300 transition rounded-lg hover:bg-white/5"
                            title="Regenerate reply"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Edit for user */}
                        {isUser && !isEditing && (
                          <button
                            onClick={() => {
                              setEditingMsgId(msg.id);
                              setEditingText(msg.text);
                            }}
                            className="p-1.5 hover:text-slate-300 transition rounded-lg hover:bg-white/5"
                            title="Edit prompt"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Delete Message */}
                        <button
                          onClick={() => deleteMessage(persona.id, msg.id)}
                          className="p-1.5 hover:text-rose-400 transition rounded-lg hover:bg-white/5"
                          title="Delete message"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
              </div>
            )}

          {/* AI Thinking Indicator */}
          {isAiThinking && (
            <div className="mt-4 flex items-center gap-3 p-3 rounded-2xl bg-[#0b0f1d] border border-white/10 text-xs text-indigo-300 font-mono animate-pulse w-fit">
              <Cpu className="w-4 h-4 animate-spin text-indigo-400 shrink-0" />
              <span>{persona.name} is composing response...</span>
            </div>
          )}

          <div ref={chatEndRef} />
          </div>
        </div>

        {/* 4. FLOATING INPUT DOCK (Gemini Floating Pill) */}
        <div className="px-2.5 py-2 sm:p-4 shrink-0 bg-gradient-to-t from-[#070913] via-[#070913]/95 to-transparent">
          <div className="max-w-3xl mx-auto space-y-2">
            {/* System Voice Notice Toast */}
            {systemVoiceNotice && (
              <div className="p-2 px-3 rounded-xl bg-slate-900/90 border border-white/10 text-xs text-indigo-300 flex items-center gap-2 shadow-lg w-fit mx-auto animate-in fade-in duration-200">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>{systemVoiceNotice}</span>
              </div>
            )}

            {/* Interim Voice Speech Banner */}
            {isListening && (
              <div className="p-2.5 rounded-2xl bg-indigo-950/90 border border-cyan-500/40 text-xs text-cyan-200 flex items-center justify-between gap-2 shadow-xl shadow-cyan-500/10 animate-pulse">
                <span className="flex items-center gap-2 min-w-0">
                  <Mic className="w-3.5 h-3.5 text-cyan-400 animate-bounce shrink-0" />
                  <span className="truncate">
                    {interimTranscript
                      ? `Listening: "${interimTranscript}"`
                      : `Mic active! Speak to ${persona.name}...`}
                  </span>
                </span>
                <span className="text-[10px] text-cyan-400 font-mono font-bold bg-cyan-500/20 px-2 py-0.5 rounded-md shrink-0">
                  Live
                </span>
              </div>
            )}

            {/* Floating Input Pill */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="relative flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-2xl md:rounded-3xl bg-[#0d1222] border border-white/15 shadow-2xl shadow-black/80 focus-within:border-indigo-500/60 transition"
            >
              {/* Mic Toggle Button */}
              <button
                type="button"
                onClick={toggleListening}
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition shrink-0 ${
                  isListening
                    ? "bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 shadow-lg shadow-cyan-500/25 animate-pulse"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
                title={
                  isListening
                    ? "Microphone is ON. Click to mute or say 'okay close'"
                    : `Microphone is OFF. Click to speak or say "${persona.wakePhrase}"`
                }
              >
                {isListening ? (
                  <Mic className="w-4 h-4 text-cyan-300" />
                ) : (
                  <MicOff className="w-4 h-4 text-slate-500 hover:text-slate-300" />
                )}
              </button>

              {/* Chat Input Field (text-base on mobile prevents iOS auto-zoom) */}
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`Message ${persona.name}...`}
                className="flex-1 min-w-0 bg-transparent text-base sm:text-sm text-white placeholder:text-slate-500 focus:outline-none px-1.5 sm:px-2"
              />

              {/* Send Button */}
              <button
                type="submit"
                disabled={!inputText.trim() || isAiThinking}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white flex items-center justify-center shadow-md shadow-indigo-600/30 transition transform active:scale-95 shrink-0"
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* 5. HOLOGRAPHIC CHARACTER STAGE MODAL (Open via Bot Icon) */}
      {isStageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-xl animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-3xl bg-[#060810]/95 border border-white/15 p-4 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <h3 className="font-bold text-sm text-white">
                  {persona.name} · Holographic Neural Stage
                </h3>
              </div>
              <button
                onClick={() => setIsStageModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Hologram Character Stage */}
            <div className="py-2">
              <CharacterStage
                persona={persona}
                stageState={stageState}
                emotion={emotion}
                isSpeakingAudio={isSpeakingAudio}
                onWakeUp={handleWakeUp}
              />
            </div>

            {/* Quick Voice & Stand Controls */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5">
              <button
                onClick={handleWakeUp}
                className="py-2.5 px-3 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 font-semibold text-xs flex items-center justify-center gap-2 transition"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Wake & Stand Up</span>
              </button>
              <button
                onClick={() => {
                  stopAudioSpeaking();
                  setStageState("sleeping");
                  setEmotion("neutral");
                }}
                className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs flex items-center justify-center gap-2 transition"
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Put to Rest</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
