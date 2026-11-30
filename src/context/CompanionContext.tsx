"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import {
  ActiveOverlayEvent,
  AppSettings,
  ChatMessage,
  ChatSession,
  CompanionStageState,
  EmotionState,
  InteractionLog,
  MemoryItem,
  Persona,
  Reminder,
} from "@/types/companion";
import {
  INITIAL_INTERACTIONS,
  INITIAL_MEMORIES,
  INITIAL_MESSAGES,
  INITIAL_PERSONAS,
  INITIAL_REMINDERS,
  INITIAL_SETTINGS,
} from "@/data/mockCompanions";
import { speakPersonaResponse, stopSpeaking } from "@/lib/voicePlayer";

const STORAGE_KEYS = {
  PERSONAS: "auracompanion_personas_v2",
  MESSAGES: "auracompanion_messages_v2",
  CHAT_SESSIONS: "auracompanion_chat_sessions_v2",
  INTERACTIONS: "auracompanion_interactions_v2",
  REMINDERS: "auracompanion_reminders_v2",
  MEMORIES: "auracompanion_memories_v2",
  SETTINGS: "auracompanion_settings_v2",
};

export interface DbStatusState {
  connected: boolean;
  dialect: "postgresql" | "mysql" | "none";
  message: string;
}

export interface CompanionContextValue {
  personas: Persona[];
  messagesByPersona: Record<string, ChatMessage[]>;
  interactions: InteractionLog[];
  reminders: Reminder[];
  memories: MemoryItem[];
  settings: AppSettings;
  activeOverlay: ActiveOverlayEvent | null;
  setActiveOverlay: (overlay: ActiveOverlayEvent | null) => void;

  // Active Stage State
  activePersonaId: string;
  setActivePersonaId: (id: string) => void;
  stageState: CompanionStageState;
  setStageState: (state: CompanionStageState) => void;
  activeEmotion: EmotionState;
  setActiveEmotion: (emotion: EmotionState) => void;

  // AI & Voice State
  lastModelUsed: string;
  isRealAiActive: boolean;
  isSpeakingAudio: boolean;
  activeVoiceEngine: "elevenlabs" | "openai" | "browser_tts" | "none";
  stopAudioSpeaking: () => void;
  speakTextNow: (text: string, persona: Persona, emotion?: EmotionState) => Promise<void>;

  // Database Connection State (Stage 4)
  dbStatus: DbStatusState;
  isDbLoading: boolean;
  refreshFromDb: () => Promise<void>;

  // Wake & Talk Action
  wakeUpPersona: (personaId: string) => void;

  // Persona Actions
  addPersona: (
    persona: Omit<Persona, "id" | "lastActiveAt" | "status"> & {
      status?: "online" | "idle" | "resting";
    }
  ) => Persona;
  updatePersona: (id: string, updates: Partial<Persona>) => void;
  deletePersona: (id: string) => void;

  // Chat & AI Replies (calls /api/chat)
  chatSessions: ChatSession[];
  activeSessionId: string | null;
  setActiveSessionId: (sessionId: string | null) => void;
  createNewChatSession: (personaId: string, initialTitle?: string) => string;
  renameChatSession: (sessionId: string, newTitle: string) => void;
  deleteChatSession: (sessionId: string) => void;
  editMessage: (personaId: string, messageId: string, newText: string) => Promise<void>;
  deleteMessage: (personaId: string, messageId: string) => void;
  regenerateResponse: (personaId: string) => Promise<void>;
  clearChatHistory: (personaId: string) => void;

  sendMessageToPersona: (
    personaId: string,
    text: string,
    options?: { viaVoice?: boolean }
  ) => Promise<{
    replyText: string;
    emotion: EmotionState;
    notedMemory?: string;
    modelUsed?: string;
    isRealAi?: boolean;
  }>;

  // AI-generated Call Dialogue helper
  generateCallGreeting: (
    personaId: string,
    reason?: string,
    contextMode?: "incoming_call" | "proactive_message" | "reminder_call"
  ) => Promise<string>;

  // Simulated Calls & Proactive Messages
  triggerIncomingCall: (personaId: string, reason?: string, reminderId?: string) => void;
  triggerProactiveMessage: (personaId: string, messageText?: string) => void;
  dismissOverlay: (outcome?: "answered" | "declined" | "replied", replyText?: string) => void;
  markInteractionRead: (id: string) => void;

  // Reminders
  addReminder: (reminder: Omit<Reminder, "id" | "completedToday">) => void;
  updateReminder: (id: string, updates: Partial<Reminder>) => void;
  toggleReminderEnabled: (id: string) => void;
  toggleReminderCompleted: (id: string) => void;
  deleteReminder: (id: string) => void;
  triggerReminderImmediately: (reminderId: string) => void;
  triggerSpontaneousCheckIn: (personaId: string) => void;

  // Memory
  addMemory: (memory: Omit<MemoryItem, "id" | "createdAt">) => void;
  togglePinMemory: (id: string) => void;
  deleteMemory: (id: string) => void;
  clearPersonaMemories: (personaId: string) => void;

  // Settings & Reset
  updateSettings: (updates: Partial<AppSettings>) => void;
  resetDemoData: () => void;
}

const CompanionContext = createContext<CompanionContextValue | null>(null);

function formatTimeNow(): string {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function CompanionProvider({ children }: { children: React.ReactNode }) {
  const [isClient, setIsClient] = useState(false);

  const [personas, setPersonas] = useState<Persona[]>(INITIAL_PERSONAS);
  const [messagesByPersona, setMessagesByPersona] =
    useState<Record<string, ChatMessage[]>>(INITIAL_MESSAGES);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [interactions, setInteractions] =
    useState<InteractionLog[]>(INITIAL_INTERACTIONS);
  const [reminders, setReminders] = useState<Reminder[]>(INITIAL_REMINDERS);
  const [memories, setMemories] = useState<MemoryItem[]>(INITIAL_MEMORIES);
  const [settings, setSettings] = useState<AppSettings>(INITIAL_SETTINGS);

  const [activePersonaId, setActivePersonaId] = useState<string>("maya");
  const [stageState, setStageState] =
    useState<CompanionStageState>("sleeping");
  const [activeEmotion, setActiveEmotion] = useState<EmotionState>("neutral");
  const [activeOverlay, setActiveOverlay] =
    useState<ActiveOverlayEvent | null>(null);

  const [lastModelUsed, setLastModelUsed] = useState<string>("gemini-3.1-flash-lite");
  const [isRealAiActive, setIsRealAiActive] = useState<boolean>(true);
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);
  const [activeVoiceEngine, setActiveVoiceEngine] = useState<
    "elevenlabs" | "openai" | "browser_tts" | "none"
  >("none");

  // Database Connection State (Stage 4)
  const [isDbLoading, setIsDbLoading] = useState(true);
  const [dbStatus, setDbStatus] = useState<DbStatusState>({
    connected: false,
    dialect: "none",
    message: "Checking database connectivity...",
  });

  // Fetch all data from Database API endpoints
  const refreshFromDb = useCallback(async () => {
    try {
      setIsDbLoading(true);

      // 1. Health check
      const healthRes = await fetch("/api/health/db");
      if (healthRes.ok) {
        const healthData = await healthRes.json();
        setDbStatus({
          connected: Boolean(healthData.connected),
          dialect: healthData.dialect || "none",
          message: healthData.message || "",
        });
      }

      // 2. Fetch Personas
      const pRes = await fetch("/api/personas");
      if (pRes.ok) {
        const pData: Persona[] = await pRes.json();
        if (Array.isArray(pData) && pData.length > 0) {
          setPersonas(pData);
        }
      }

      // 3. Fetch Memories
      const memRes = await fetch("/api/memories");
      if (memRes.ok) {
        const memData: MemoryItem[] = await memRes.json();
        if (Array.isArray(memData)) {
          setMemories(memData);
        }
      }

      // 4. Fetch Reminders
      const remRes = await fetch("/api/reminders");
      if (remRes.ok) {
        const remData: Reminder[] = await remRes.json();
        if (Array.isArray(remData)) {
          setReminders(remData);
        }
      }

      // 5. Fetch Interactions
      const intRes = await fetch("/api/interactions");
      if (intRes.ok) {
        const intData: InteractionLog[] = await intRes.json();
        if (Array.isArray(intData)) {
          setInteractions(intData);
        }
      }
    } catch (err) {
      console.warn("Could not load from DB endpoints, using local fallback:", err);
    } finally {
      setIsDbLoading(false);
    }
  }, []);

  // Fetch messages when activePersonaId changes
  useEffect(() => {
    async function loadActiveMessages() {
      if (!activePersonaId) return;
      try {
        const res = await fetch(`/api/messages?personaId=${activePersonaId}`);
        if (res.ok) {
          const msgs: ChatMessage[] = await res.json();
          if (Array.isArray(msgs) && msgs.length > 0) {
            setMessagesByPersona((prev) => {
              const existing = prev[activePersonaId] || [];
              const merged = msgs.map((m) => {
                if (m.sessionId) return m;
                const match = existing.find((e) => e.id === m.id);
                return match?.sessionId ? { ...m, sessionId: match.sessionId } : m;
              });
              return {
                ...prev,
                [activePersonaId]: merged,
              };
            });
          }
        }
      } catch {}
    }
    loadActiveMessages();
  }, [activePersonaId]);

  // Load from LocalStorage and DB on Mount
  useEffect(() => {
    setIsClient(true);
    try {
      const p = localStorage.getItem(STORAGE_KEYS.PERSONAS);
      if (p) setPersonas(JSON.parse(p));
      const m = localStorage.getItem(STORAGE_KEYS.MESSAGES);
      if (m) setMessagesByPersona(JSON.parse(m));
      const i = localStorage.getItem(STORAGE_KEYS.INTERACTIONS);
      if (i) setInteractions(JSON.parse(i));
      const r = localStorage.getItem(STORAGE_KEYS.REMINDERS);
      if (r) setReminders(JSON.parse(r));
      const mem = localStorage.getItem(STORAGE_KEYS.MEMORIES);
      if (mem) setMemories(JSON.parse(mem));
      const s = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (s) setSettings(JSON.parse(s));
      const sess = localStorage.getItem(STORAGE_KEYS.CHAT_SESSIONS);
      if (sess) {
        setChatSessions(JSON.parse(sess));
      } else {
        setChatSessions([]);
      }
    } catch (e) {
      console.warn("Could not parse saved storage, using defaults", e);
    }

    refreshFromDb();
  }, [refreshFromDb]);

  // Save to LocalStorage as secondary local cache
  useEffect(() => {
    if (!isClient) return;
    try {
      localStorage.setItem(STORAGE_KEYS.PERSONAS, JSON.stringify(personas));
    } catch {}
  }, [personas, isClient]);

  useEffect(() => {
    if (!isClient) return;
    try {
      localStorage.setItem(
        STORAGE_KEYS.MESSAGES,
        JSON.stringify(messagesByPersona)
      );
    } catch {}
  }, [messagesByPersona, isClient]);

  useEffect(() => {
    if (!isClient) return;
    try {
      localStorage.setItem(
        STORAGE_KEYS.CHAT_SESSIONS,
        JSON.stringify(chatSessions)
      );
    } catch {}
  }, [chatSessions, isClient]);

  useEffect(() => {
    if (!isClient) return;
    try {
      localStorage.setItem(
        STORAGE_KEYS.INTERACTIONS,
        JSON.stringify(interactions)
      );
    } catch {}
  }, [interactions, isClient]);

  useEffect(() => {
    if (!isClient) return;
    try {
      localStorage.setItem(STORAGE_KEYS.REMINDERS, JSON.stringify(reminders));
    } catch {}
  }, [reminders, isClient]);

  useEffect(() => {
    if (!isClient) return;
    try {
      localStorage.setItem(STORAGE_KEYS.MEMORIES, JSON.stringify(memories));
    } catch {}
  }, [memories, isClient]);

  useEffect(() => {
    if (!isClient) return;
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {}
  }, [settings, isClient]);

  const stopAudioSpeaking = useCallback(() => {
    stopSpeaking();
    setIsSpeakingAudio(false);
    setActiveVoiceEngine("none");
    setStageState((prev) => (prev === "speaking" ? "standing_active" : prev));
  }, []);

  const speakTextNow = useCallback(
    async (text: string, persona: Persona, emotion?: EmotionState) => {
      const engine = await speakPersonaResponse({
        text,
        persona,
        emotion: emotion || "neutral",
        autoSpeakEnabled: true,
        onStart: () => {
          setIsSpeakingAudio(true);
          setStageState("speaking");
        },
        onEnd: () => {
          setIsSpeakingAudio(false);
          setActiveVoiceEngine("none");
          setStageState("standing_active");
        },
      });

      if (engine !== "muted") {
        setActiveVoiceEngine(engine);
      }
    },
    []
  );

  // Wake Up Persona Action
  const wakeUpPersona = useCallback((personaId: string) => {
    setActivePersonaId(personaId);
    setStageState("waking_up");
    setActiveEmotion("surprised");

    setTimeout(() => {
      setStageState("standing_active");
      setActiveEmotion("happy");
    }, 1200);
  }, []);

  // Persona Actions (with optimistic state & DB persistence)
  const addPersona = useCallback(
    (
      data: Omit<Persona, "id" | "lastActiveAt" | "status"> & {
        status?: "online" | "idle" | "resting";
      }
    ) => {
      const id = `${data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-4)}`;
      const newPersona: Persona = {
        status: "resting",
        ...data,
        id,
        lastActiveAt: "Just created",
      };

      // Optimistic update
      setPersonas((prev) => [newPersona, ...prev]);
      setMessagesByPersona((prev) => ({
        ...prev,
        [id]: [
          {
            id: `welcome-${id}`,
            personaId: id,
            sender: "persona",
            text: data.greeting,
            timestamp: formatTimeNow(),
            emotion: "happy",
          },
        ],
      }));

      // Async DB call
      fetch("/api/personas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPersona),
      }).catch((e) => console.warn("Failed to persist persona to DB:", e));

      return newPersona;
    },
    []
  );

  const updatePersona = useCallback((id: string, updates: Partial<Persona>) => {
    setPersonas((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );

    fetch(`/api/personas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }).catch((e) => console.warn("Failed to update persona in DB:", e));
  }, []);

  const deletePersona = useCallback((id: string) => {
    setPersonas((prev) => prev.filter((p) => p.id !== id));

    fetch(`/api/personas/${id}`, {
      method: "DELETE",
    }).catch((e) => console.warn("Failed to delete persona from DB:", e));
  }, []);

  // Chat & AI Reply with Database Persistence & Memory Auto-Save
  const sendMessageToPersona = useCallback(
    async (
      personaId: string,
      text: string,
      options?: { viaVoice?: boolean }
    ) => {
      const persona =
        personas.find((p) => p.id === personaId) ?? personas[0];
      const now = formatTimeNow();

      // Ensure active session exists and is auto-titled upon first user message
      let currentSessionId = activeSessionId;
      const sessionExists = chatSessions.some((s) => s.id === currentSessionId);
      if (!currentSessionId || !sessionExists) {
        currentSessionId = currentSessionId || `sess-${Date.now()}`;
        const newSession: ChatSession = {
          id: currentSessionId,
          personaId,
          title: text.length > 36 ? `${text.slice(0, 36)}...` : text,
          createdAt: "Today",
          updatedAt: "Just now",
        };
        setChatSessions((prev) => [newSession, ...prev]);
        setActiveSessionId(currentSessionId);
      } else {
        setChatSessions((prev) =>
          prev.map((s) =>
            s.id === currentSessionId &&
            (s.title === "New Conversation" || s.title === "New Chat" || s.title.startsWith("New Chat"))
              ? {
                  ...s,
                  title: text.length > 36 ? `${text.slice(0, 36)}...` : text,
                  updatedAt: "Just now",
                }
              : s
          )
        );
      }

      // Set user message immediately
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        personaId,
        sessionId: currentSessionId,
        sender: "user",
        text,
        timestamp: now,
        viaVoice: options?.viaVoice,
      };

      const currentMessages = [...(messagesByPersona[personaId] ?? []), userMsg];
      setMessagesByPersona((prev) => ({
        ...prev,
        [personaId]: currentMessages,
      }));

      // Trigger listening state
      setStageState("listening");

      let replyText = persona.greeting;
      let emotion: EmotionState = "caring";
      let notedMemory: string | null = null;
      let modelUsed = "gemini-2.5-flash";
      let isRealAi = false;
      let savedMemoryItem: MemoryItem | null = null;

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            persona,
            messages: currentMessages,
            memories,
            contextMode: "stage_chat",
            userPrompt: text,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          replyText = data.replyText || replyText;
          emotion = data.emotion || emotion;
          notedMemory = data.shouldSaveMemory || null;
          savedMemoryItem = data.savedMemory || null;
          modelUsed = data.modelUsed || "gemini-2.5-flash";
          isRealAi = Boolean(data.isRealAi);

          setLastModelUsed(modelUsed);
          setIsRealAiActive(isRealAi);
        } else {
          throw new Error(`API responded with status ${response.status}`);
        }
      } catch (err) {
        console.warn("[CompanionContext] Error calling /api/chat, falling back", err);
        replyText =
          persona.relationship === "Mother"
            ? `Shona, I'm right here with you. Take a deep breath and have some water.`
            : persona.relationship === "Brother"
            ? `Yo Bhai! I hear you. Keep your focus sharp, we've got this!`
            : `I'm right here with you. Let's tackle this step by step.`;
        emotion = "caring";
        modelUsed = "fallback-client";
        isRealAi = false;
        setIsRealAiActive(false);
      }

      // Add persona message to chat
      const replyMsg: ChatMessage = {
        id: `p-${Date.now() + 1}`,
        personaId,
        sessionId: currentSessionId,
        sender: "persona",
        text: replyText,
        timestamp: formatTimeNow(),
        emotion,
        notedMemory: notedMemory || undefined,
      };

      setMessagesByPersona((prev) => ({
        ...prev,
        [personaId]: [...(prev[personaId] ?? []), replyMsg],
      }));

      // If AI determined a new fact to remember, persist it to memory state
      if (savedMemoryItem) {
        setMemories((prev) => [savedMemoryItem!, ...prev]);
      } else if (notedMemory) {
        const fallbackMem: MemoryItem = {
          id: `mem-ai-${Date.now()}`,
          personaId,
          fact: notedMemory,
          category: "Habit",
          pinned: false,
          impact: `Learned dynamically by AI from conversation: "${text.slice(0, 30)}..."`,
          createdAt: new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
        };
        setMemories((prev) => [fallbackMem, ...prev]);
      }

      // Stage visual state transition
      setActiveEmotion(emotion);

      // Play audio synchronized with character mouth and postures
      if (settings.autoSpeakReplies) {
        speakTextNow(replyText, persona, emotion);
      } else {
        setStageState("speaking");
        setTimeout(() => {
          setStageState("standing_active");
        }, 2200);
      }

      return {
        replyText,
        emotion,
        notedMemory: notedMemory || undefined,
        modelUsed,
        isRealAi,
      };
    },
    [personas, messagesByPersona, memories, settings.autoSpeakReplies, speakTextNow]
  );

  // Chat Sessions and Message Operations
  const createNewChatSession = useCallback((personaId: string, initialTitle?: string) => {
    const id = `sess-${Date.now()}`;
    const newSession: ChatSession = {
      id,
      personaId,
      title: initialTitle || "New Conversation",
      createdAt: "Today",
      updatedAt: "Just now",
    };
    setChatSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(id);
    return id;
  }, []);

  const renameChatSession = useCallback((sessionId: string, newTitle: string) => {
    const clean = newTitle.trim();
    if (!clean) return;
    setChatSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, title: clean, updatedAt: "Just now" } : s))
    );
  }, []);

  const deleteChatSession = useCallback((sessionId: string) => {
    setChatSessions((prev) => prev.filter((s) => s.id !== sessionId));
    setActiveSessionId((cur) => (cur === sessionId ? null : cur));
  }, []);

  const editMessage = useCallback(async (personaId: string, messageId: string, newText: string) => {
    const clean = newText.trim();
    if (!clean) return;
    setMessagesByPersona((prev) => {
      const list = prev[personaId] || [];
      return {
        ...prev,
        [personaId]: list.map((m) => (m.id === messageId ? { ...m, text: clean } : m)),
      };
    });
  }, []);

  const deleteMessage = useCallback((personaId: string, messageId: string) => {
    setMessagesByPersona((prev) => {
      const list = prev[personaId] || [];
      return {
        ...prev,
        [personaId]: list.filter((m) => m.id !== messageId),
      };
    });
  }, []);

  const clearChatHistory = useCallback((personaId: string) => {
    setMessagesByPersona((prev) => ({
      ...prev,
      [personaId]: [],
    }));
  }, []);

  const regenerateResponse = useCallback(
    async (personaId: string) => {
      const currentMsgs = messagesByPersona[personaId] || [];
      if (currentMsgs.length === 0) return;
      const lastUserIdx = [...currentMsgs].reverse().findIndex((m) => m.sender === "user");
      if (lastUserIdx === -1) return;
      const actualIdx = currentMsgs.length - 1 - lastUserIdx;
      const userMsg = currentMsgs[actualIdx];

      const truncated = currentMsgs.slice(0, actualIdx + 1);
      setMessagesByPersona((prev) => ({
        ...prev,
        [personaId]: truncated,
      }));

      await sendMessageToPersona(personaId, userMsg.text);
    },
    [messagesByPersona, sendMessageToPersona]
  );

  // AI-generated Call Dialogue helper
  const generateCallGreeting = useCallback(
    async (
      personaId: string,
      reason?: string,
      contextMode: "incoming_call" | "proactive_message" | "reminder_call" = "incoming_call"
    ): Promise<string> => {
      const persona = personas.find((p) => p.id === personaId) ?? personas[0];
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            persona,
            messages: messagesByPersona[personaId] || [],
            memories,
            contextMode,
            reminderNote: reason,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          if (data.replyText) {
            return data.replyText;
          }
        }
      } catch (e) {
        console.warn("Could not generate AI call greeting, using preset", e);
      }

      if (persona.relationship === "Mother") {
        return `Shona! Got 2 minutes? Just calling to make sure you had lunch and took your medicine.`;
      } else if (persona.relationship === "Brother") {
        return `Yo Bhai! Quick check-in on today's sprint. How's the progress looking?`;
      }
      return `Hey! Got a minute to connect and check in on your schedule?`;
    },
    [personas, messagesByPersona, memories]
  );

  // Trigger Incoming Call
  const triggerIncomingCall = useCallback(
    async (personaId: string, reason?: string, reminderId?: string) => {
      const persona =
        personas.find((p) => p.id === personaId) ?? personas[0];
      if (!persona) return;

      const callReason = reason || "Daily check-in & reminder";

      setActiveOverlay({
        id: `call-${Date.now()}`,
        personaId: persona.id,
        type: "incoming_call",
        reason: callReason,
        messageText: `${persona.name} is calling...`,
        startedAt: formatTimeNow(),
        reminderId,
      });

      const greeting = await generateCallGreeting(persona.id, callReason, "incoming_call");
      setActiveOverlay((prev) =>
        prev && prev.personaId === persona.id
          ? { ...prev, messageText: `${persona.name} is calling: "${greeting}"` }
          : prev
      );
    },
    [personas, generateCallGreeting]
  );

  // Trigger Proactive Message
  const triggerProactiveMessage = useCallback(
    async (personaId: string, messageText?: string) => {
      const persona =
        personas.find((p) => p.id === personaId) ?? personas[0];
      if (!persona) return;

      let body = messageText;
      if (!body) {
        body = await generateCallGreeting(
          persona.id,
          "Checking in on user's energy and hydration",
          "proactive_message"
        );
      }

      setActiveOverlay({
        id: `proactive-${Date.now()}`,
        personaId: persona.id,
        type: "proactive_message",
        reason: "Proactive care check-in",
        messageText: body,
        startedAt: formatTimeNow(),
      });
    },
    [personas, generateCallGreeting]
  );

  // Dismiss / Handle Overlay
  const dismissOverlay = useCallback(
    (
      outcome?: "answered" | "declined" | "replied",
      replyText?: string
    ) => {
      if (!activeOverlay) return;

      const log: InteractionLog = {
        id: `int-${Date.now()}`,
        personaId: activeOverlay.personaId,
        type:
          activeOverlay.type === "incoming_call"
            ? "call"
            : "proactive_message",
        direction: "incoming",
        status:
          outcome ||
          (activeOverlay.type === "incoming_call" ? "declined" : "unread"),
        summary: activeOverlay.reason,
        transcriptSnippet: replyText
          ? `${activeOverlay.messageText} — You replied: "${replyText}"`
          : activeOverlay.messageText,
        durationSeconds: outcome === "answered" ? 42 : undefined,
        timestamp: `Today, ${activeOverlay.startedAt}`,
      };

      setInteractions((prev) => [log, ...prev]);

      // Save to database
      fetch("/api/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(log),
      }).catch((e) => console.warn("Failed to persist interaction:", e));

      // Realistic human missed-call follow-up message when user declines a call
      if (outcome === "declined" && activeOverlay.type === "incoming_call") {
        const persona = personas.find((p) => p.id === activeOverlay.personaId);
        const followUpText =
          persona?.relationship === "Mother"
            ? "Shona, call dhorli na je? Busy acho bujhi? Shob thik ache to? Free hoye call dis kintu!"
            : persona?.relationship === "Brother"
            ? "Yo Bhai, saw you missed my call. Hit me back once you wrap up that sprint!"
            : "Hey, saw you couldn't pick up just now! Ping me back whenever you have a minute.";

        const missedMsg: ChatMessage = {
          id: `m-missed-${Date.now()}`,
          personaId: activeOverlay.personaId,
          sender: "persona",
          text: followUpText,
          timestamp: formatTimeNow(),
          emotion: "concerned",
        };

        setMessagesByPersona((prev) => ({
          ...prev,
          [activeOverlay.personaId]: [...(prev[activeOverlay.personaId] ?? []), missedMsg],
        }));

        fetch("/api/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(missedMsg),
        }).catch((e) => console.warn("Failed to persist missed-call follow up:", e));
      }

      if (replyText) {
        sendMessageToPersona(activeOverlay.personaId, replyText);
      }

      setActiveOverlay(null);
    },
    [activeOverlay, personas, sendMessageToPersona]
  );

  const markInteractionRead = useCallback((id: string) => {
    setInteractions((prev) =>
      prev.map((i) =>
        i.id === id && i.status === "unread" ? { ...i, status: "replied" } : i
      )
    );
  }, []);

  // Reminders
  const addReminder = useCallback(
    (reminder: Omit<Reminder, "id" | "completedToday">) => {
      const newRem: Reminder = {
        ...reminder,
        id: `rem-${Date.now()}`,
        completedToday: false,
      };

      setReminders((prev) => [newRem, ...prev]);

      fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newRem),
      }).catch((e) => console.warn("Failed to persist reminder to DB:", e));
    },
    []
  );

  const updateReminder = useCallback(
    (id: string, updates: Partial<Reminder>) => {
      setReminders((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...updates } : r))
      );

      fetch(`/api/reminders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      }).catch((e) => console.warn("Failed to update reminder in DB:", e));
    },
    []
  );

  const toggleReminderEnabled = useCallback((id: string) => {
    setReminders((prev) => {
      const target = prev.find((r) => r.id === id);
      const nextEnabled = target ? !target.enabled : true;

      fetch(`/api/reminders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: nextEnabled }),
      }).catch((e) => console.warn("Failed to toggle reminder:", e));

      return prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
    });
  }, []);

  const toggleReminderCompleted = useCallback((id: string) => {
    setReminders((prev) => {
      const target = prev.find((r) => r.id === id);
      const nextCompleted = target ? !target.completedToday : true;

      fetch(`/api/reminders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completedToday: nextCompleted }),
      }).catch((e) => console.warn("Failed to toggle reminder completion:", e));

      return prev.map((r) =>
        r.id === id ? { ...r, completedToday: !r.completedToday } : r
      );
    });
  }, []);

  const deleteReminder = useCallback((id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));

    fetch(`/api/reminders/${id}`, {
      method: "DELETE",
    }).catch((e) => console.warn("Failed to delete reminder from DB:", e));
  }, []);

  const triggerReminderImmediately = useCallback(
    (reminderId: string) => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("mypersonalai:simulate-trigger", {
            detail: { forceReminderId: reminderId },
          })
        );
        window.dispatchEvent(
          new CustomEvent("auracompanion:simulate-trigger", {
            detail: { forceReminderId: reminderId },
          })
        );
      }
    },
    []
  );

  const triggerSpontaneousCheckIn = useCallback(
    (personaId: string) => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("mypersonalai:simulate-trigger", {
            detail: { forcePersonaId: personaId },
          })
        );
        window.dispatchEvent(
          new CustomEvent("auracompanion:simulate-trigger", {
            detail: { forcePersonaId: personaId },
          })
        );
      }
    },
    []
  );

  // Memory
  const addMemory = useCallback(
    (memory: Omit<MemoryItem, "id" | "createdAt">) => {
      const today = new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      const newMem: MemoryItem = {
        ...memory,
        id: `mem-${Date.now()}`,
        createdAt: today,
      };

      setMemories((prev) => [newMem, ...prev]);

      fetch("/api/memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newMem),
      }).catch((e) => console.warn("Failed to persist memory to DB:", e));
    },
    []
  );

  const togglePinMemory = useCallback((id: string) => {
    setMemories((prev) =>
      prev.map((m) => (m.id === id ? { ...m, pinned: !m.pinned } : m))
    );

    fetch(`/api/memories/${id}`, {
      method: "PATCH",
    }).catch((e) => console.warn("Failed to toggle pin memory:", e));
  }, []);

  const deleteMemory = useCallback((id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));

    fetch(`/api/memories/${id}`, {
      method: "DELETE",
    }).catch((e) => console.warn("Failed to delete memory from DB:", e));
  }, []);

  const clearPersonaMemories = useCallback((personaId: string) => {
    setMemories((prev) => prev.filter((m) => m.personaId !== personaId));
  }, []);

  // Settings & Reset Demo Data
  const updateSettings = useCallback((updates: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
  }, []);

  const resetDemoData = useCallback(() => {
    setPersonas(INITIAL_PERSONAS);
    setMessagesByPersona(INITIAL_MESSAGES);
    setInteractions(INITIAL_INTERACTIONS);
    setReminders(INITIAL_REMINDERS);
    setMemories(INITIAL_MEMORIES);
    setSettings(INITIAL_SETTINGS);
    setActivePersonaId("maya");
    setStageState("sleeping");
    setActiveEmotion("neutral");

    try {
      localStorage.removeItem(STORAGE_KEYS.PERSONAS);
      localStorage.removeItem(STORAGE_KEYS.MESSAGES);
      localStorage.removeItem(STORAGE_KEYS.INTERACTIONS);
      localStorage.removeItem(STORAGE_KEYS.REMINDERS);
      localStorage.removeItem(STORAGE_KEYS.MEMORIES);
      localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    } catch {}

    refreshFromDb();
  }, [refreshFromDb]);

  return (
    <CompanionContext.Provider
      value={{
        personas,
        messagesByPersona,
        interactions,
        reminders,
        memories,
        settings,
        activeOverlay,
        setActiveOverlay,
        activePersonaId,
        setActivePersonaId,
        stageState,
        setStageState,
        activeEmotion,
        setActiveEmotion,
        lastModelUsed,
        isRealAiActive,
        isSpeakingAudio,
        activeVoiceEngine,
        stopAudioSpeaking,
        speakTextNow,
        dbStatus,
        isDbLoading,
        refreshFromDb,
        wakeUpPersona,
        addPersona,
        updatePersona,
        deletePersona,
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
        sendMessageToPersona,
        generateCallGreeting,
        triggerIncomingCall,
        triggerProactiveMessage,
        dismissOverlay,
        markInteractionRead,
        addReminder,
        updateReminder,
        toggleReminderEnabled,
        toggleReminderCompleted,
        deleteReminder,
        triggerReminderImmediately,
        triggerSpontaneousCheckIn,
        addMemory,
        togglePinMemory,
        deleteMemory,
        clearPersonaMemories,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </CompanionContext.Provider>
  );
}

export function useCompanion() {
  const ctx = useContext(CompanionContext);
  if (!ctx) {
    throw new Error("useCompanion must be used within a CompanionProvider");
  }
  return ctx;
}
