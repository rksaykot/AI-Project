export type RelationshipRole =
  | "Friend"
  | "Mother"
  | "Father"
  | "Brother"
  | "Sister"
  | "Cousin"
  | "Mentor"
  | "Custom";

export type GenderOption = "Female" | "Male" | "Custom";

export type PersonalityTrait =
  | "Caring"
  | "Playful"
  | "Protective"
  | "Warm"
  | "Strict"
  | "Calm"
  | "Motivating"
  | "Witty"
  | "Empathetic";

export type VoicePresetId =
  | "warm-alto"
  | "gentle-soprano"
  | "steady-baritone"
  | "bright-tenor"
  | "calm-neutral";

export type AvatarStyleId =
  | "aurora-companion"
  | "warm-hearth"
  | "cyber-pulse"
  | "zen-guardian"
  | "sunny-spark";

export type CompanionStageState =
  | "sleeping"
  | "waking_up"
  | "standing_active"
  | "listening"
  | "speaking"
  | "reacting";

export type EmotionState =
  | "neutral"
  | "happy"
  | "caring"
  | "surprised"
  | "concerned";

export type ProactiveFrequency = "off" | "low" | "balanced" | "frequent";

export interface Persona {
  id: string;
  name: string;
  relationship: RelationshipRole;
  customRelationshipLabel?: string;
  gender: GenderOption;
  wakePhrase: string; // e.g. "Hey Maya", "Hey Mom", "Hey Brother"
  personalityTraits: PersonalityTrait[];
  speakingStyle: string; // e.g., "Warm Bengali/English, nurturing and protective"
  voiceStyle: VoicePresetId;
  avatarPreset: AvatarStyleId;
  accentColor: string;
  bio: string;
  greeting: string;
  proactiveFrequency: ProactiveFrequency;
  status: "online" | "idle" | "resting";
  lastActiveAt: string;
}

export interface ChatSession {
  id: string;
  personaId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  personaId: string;
  sessionId?: string;
  sender: "user" | "persona";
  text: string;
  timestamp: string;
  emotion?: EmotionState;
  viaVoice?: boolean;
  notedMemory?: string;
}

export interface InteractionLog {
  id: string;
  personaId: string;
  type: "call" | "proactive_message";
  direction: "incoming" | "outgoing";
  status: "answered" | "missed" | "declined" | "unread" | "replied";
  summary: string;
  transcriptSnippet?: string;
  durationSeconds?: number;
  timestamp: string;
}

export interface Reminder {
  id: string;
  personaId: string;
  title: string;
  category: "Medicine" | "Study/Work" | "Routine" | "Personal" | "Check-in";
  time: string;
  repeat: "Once" | "Daily" | "Weekdays" | "Weekly";
  channel?: "call" | "message";
  enabled: boolean;
  completedToday: boolean;
  note?: string;
  lastTriggeredAt?: string | null;
}

export interface ProactiveTriggerItem {
  id: string;
  reminderId?: string;
  personaId: string;
  type: "incoming_call" | "proactive_message";
  reason: string;
  openingLine: string;
  emotion?: EmotionState;
  scheduledTime?: string;
}

export interface MemoryItem {
  id: string;
  personaId: string;
  fact: string;
  category: "Preference" | "Routine" | "Milestone" | "Health" | "Habit";
  pinned: boolean;
  impact: string; // e.g., "Influences medicine reminders & sleep advice"
  createdAt: string;
}

export interface AppSettings {
  wakeWordEnabled: boolean;
  wakeWordSensitivity: "low" | "medium" | "high";
  keyboardShortcut: string; // "Space" or "KeyW"
  autoSpeakReplies: boolean;
  animationSpeed: "slow" | "normal" | "energetic";
  showStateDebugBanners: boolean;
  proactiveNotifications: boolean;
  browserAlertsEnabled?: boolean;
  proactivePollingIntervalSeconds?: number;
  quietHoursStart: string;
  quietHoursEnd: string;
}

export interface ActiveOverlayEvent {
  id: string;
  personaId: string;
  type: "incoming_call" | "proactive_message";
  reason: string;
  messageText: string;
  startedAt: string;
  reminderId?: string;
}
