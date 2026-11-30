import {
  AppSettings,
  AvatarStyleId,
  ChatMessage,
  InteractionLog,
  MemoryItem,
  Persona,
  Reminder,
  VoicePresetId,
} from "@/types/companion";

export const VOICE_PRESETS: {
  id: VoicePresetId;
  label: string;
  description: string;
  pitch: number;
  rate: number;
  samplePhrase: string;
}[] = [
  {
    id: "warm-alto",
    label: "Warm Alto (Maya's Voice)",
    description: "Affectionate, crisp conversational tone",
    pitch: 1.05,
    rate: 0.98,
    samplePhrase: "Hey! I'm awake and ready. What are we getting done today?",
  },
  {
    id: "gentle-soprano",
    label: "Gentle Soprano (Mom's Voice)",
    description: "Tender, nurturing, motherly warmth",
    pitch: 1.15,
    rate: 0.92,
    samplePhrase: "Shona, oshudh kheyecho? Take some rest and drink warm water.",
  },
  {
    id: "steady-baritone",
    label: "Steady Baritone",
    description: "Deep, reassuring, grounded companion tone",
    pitch: 0.85,
    rate: 0.95,
    samplePhrase: "Stay focused. We will take this step by step together.",
  },
  {
    id: "bright-tenor",
    label: "Bright Tenor (Brother's Voice)",
    description: "Energetic, motivating, casual brotherly cadence",
    pitch: 0.98,
    rate: 1.05,
    samplePhrase: "Yo brother! How's the code going? Don't leave tasks pending!",
  },
  {
    id: "calm-neutral",
    label: "Calm Neutral (Executive Secretary)",
    description: "Structured, balanced, polite assistant tone",
    pitch: 1.0,
    rate: 1.0,
    samplePhrase: "Good day. I have your schedule and action items ready.",
  },
];

export const AVATAR_STYLES: {
  id: AvatarStyleId;
  label: string;
  subtitle: string;
  gradient: string;
  ringColor: string;
  glowColor: string;
}[] = [
  {
    id: "aurora-companion",
    label: "Aurora Companion (Maya)",
    subtitle: "Violet-indigo aura with expressive vibrant eyes",
    gradient: "from-indigo-500 via-purple-500 to-pink-500",
    ringColor: "ring-indigo-400/60",
    glowColor: "rgba(129, 140, 248, 0.4)",
  },
  {
    id: "warm-hearth",
    label: "Warm Hearth (Mom)",
    subtitle: "Golden amber & soft terracotta soothing motherly glow",
    gradient: "from-amber-400 via-orange-500 to-rose-500",
    ringColor: "ring-amber-400/60",
    glowColor: "rgba(251, 146, 60, 0.4)",
  },
  {
    id: "cyber-pulse",
    label: "Cyber Pulse (Brother)",
    subtitle: "Electric cyan & deep cobalt motivating energy",
    gradient: "from-cyan-400 via-sky-500 to-blue-600",
    ringColor: "ring-cyan-400/60",
    glowColor: "rgba(56, 189, 248, 0.4)",
  },
  {
    id: "zen-guardian",
    label: "Zen Guardian",
    subtitle: "Tranquil emerald & mint mindful aura",
    gradient: "from-emerald-400 via-teal-500 to-cyan-600",
    ringColor: "ring-emerald-400/60",
    glowColor: "rgba(52, 211, 153, 0.4)",
  },
  {
    id: "sunny-spark",
    label: "Sunny Spark",
    subtitle: "Bright coral & sunny yellow cheerful presence",
    gradient: "from-pink-500 via-rose-400 to-amber-300",
    ringColor: "ring-rose-400/60",
    glowColor: "rgba(244, 63, 94, 0.4)",
  },
];

export const INITIAL_PERSONAS: Persona[] = [
  {
    id: "maya",
    name: "Maya",
    relationship: "Friend",
    gender: "Female",
    wakePhrase: "Hey Maya",
    personalityTraits: ["Playful", "Caring", "Witty", "Empathetic"],
    speakingStyle: "Friendly, casual English with warm personal humor and proactive care.",
    voiceStyle: "warm-alto",
    avatarPreset: "aurora-companion",
    accentColor: "#818cf8",
    bio: "Your personal secretary and best friend who keeps you organized, laughs with you, and never lets you burn out.",
    greeting: "Hey there! I was just resting. I'm awake and ready—what are we planning next?",
    proactiveFrequency: "balanced",
    status: "resting",
    lastActiveAt: "Just now",
  },
  {
    id: "mom",
    name: "Mom",
    relationship: "Mother",
    gender: "Female",
    wakePhrase: "Hey Mom",
    personalityTraits: ["Caring", "Protective", "Warm", "Empathetic"],
    speakingStyle: "Loving Bengali-English mix (e.g., 'Shona, oshudh kheyecho?'), deeply protective.",
    voiceStyle: "gentle-soprano",
    avatarPreset: "warm-hearth",
    accentColor: "#fb923c",
    bio: "A loving mother persona who reminds you about meals, medicines, good sleep, and healthy hydration throughout the day.",
    greeting: "Shona! I am right here. Oshudh kheyecho thik moto? Have you eaten your meal?",
    proactiveFrequency: "frequent",
    status: "resting",
    lastActiveAt: "15 mins ago",
  },
  {
    id: "brother",
    name: "Leo (Bhaiya)",
    relationship: "Brother",
    gender: "Male",
    wakePhrase: "Hey Brother",
    personalityTraits: ["Motivating", "Playful", "Protective", "Witty"],
    speakingStyle: "Direct, motivational brotherly slang, pushing your coding sprints and workout habits.",
    voiceStyle: "bright-tenor",
    avatarPreset: "cyber-pulse",
    accentColor: "#38bdf8",
    bio: "Your supportive elder brother who checks up on your study, coding progress, and makes sure you do not skip workouts.",
    greeting: "Yo Bhai! I'm up. Ready to crush your coding sprint or are you slacking off?",
    proactiveFrequency: "balanced",
    status: "resting",
    lastActiveAt: "1 hour ago",
  },
];

export const INITIAL_MESSAGES: Record<string, ChatMessage[]> = {
  maya: [
    {
      id: "m-maya-1",
      personaId: "maya",
      sender: "persona",
      text: "Morning! You've got your Next.js AI Companion architecture on the calendar today. Feeling ready?",
      timestamp: "09:00 AM",
      emotion: "happy",
    },
    {
      id: "m-maya-2",
      personaId: "maya",
      sender: "user",
      text: "Hey Maya! Yes, working on the frontend stage right now. Remind me to take a water break soon.",
      timestamp: "09:05 AM",
    },
    {
      id: "m-maya-3",
      personaId: "maya",
      sender: "persona",
      text: "Noted! I set a hydration reminder for 2:30 PM. Keep pacing yourself, you're doing great!",
      timestamp: "09:05 AM",
      emotion: "caring",
      notedMemory: "Prefers hydration reminders while coding",
    },
  ],
  mom: [
    {
      id: "m-mom-1",
      personaId: "mom",
      sender: "persona",
      text: "Shona, don't sit in front of the laptop for too long without lunch. Dupurer khabar kheye nao!",
      timestamp: "01:15 PM",
      emotion: "caring",
    },
    {
      id: "m-mom-2",
      personaId: "mom",
      sender: "user",
      text: "Just wrapping up one component, Mom!",
      timestamp: "01:20 PM",
    },
    {
      id: "m-mom-3",
      personaId: "mom",
      sender: "persona",
      text: "Aage khabar, tarpor kaaj. And take your Vitamin D tablet right after, okay?",
      timestamp: "01:21 PM",
      emotion: "concerned",
      notedMemory: "Reminded about lunch and Vitamin D",
    },
  ],
  brother: [
    {
      id: "m-bro-1",
      personaId: "brother",
      sender: "persona",
      text: "Yo! Did you finish that Next.js App Router setup yet? Don't let bugs slow you down!",
      timestamp: "10:30 AM",
      emotion: "happy",
    },
    {
      id: "m-bro-2",
      personaId: "brother",
      sender: "user",
      text: "Almost done Leo, building the interactive live companion stage now.",
      timestamp: "10:35 AM",
    },
    {
      id: "m-bro-3",
      personaId: "brother",
      sender: "persona",
      text: "Awesome! Lock it in. And don't skip your evening 5K run or gym session either!",
      timestamp: "10:36 AM",
      emotion: "happy",
      notedMemory: "Active fitness goal: evening 5K run",
    },
  ],
};

export const INITIAL_INTERACTIONS: InteractionLog[] = [
  {
    id: "int-1",
    personaId: "mom",
    type: "proactive_message",
    direction: "incoming",
    status: "unread",
    summary: "Afternoon meal & medicine check-in",
    transcriptSnippet: "Ajke sara din kono khobor nai keno? Oshudh kheyecho? Sob thik ache?",
    timestamp: "Today, 1:15 PM",
  },
  {
    id: "int-2",
    personaId: "maya",
    type: "call",
    direction: "incoming",
    status: "answered",
    summary: "Morning schedule briefing",
    transcriptSnippet: "Checked today's 3 key priorities and moved reminders to afternoon.",
    durationSeconds: 124,
    timestamp: "Today, 9:02 AM",
  },
  {
    id: "int-3",
    personaId: "brother",
    type: "call",
    direction: "incoming",
    status: "missed",
    summary: "Study & workout accountability call",
    transcriptSnippet: "Missed call — Left audio: 'Bhai, focus on the sprint and do pushups!'",
    timestamp: "Yesterday, 7:00 PM",
  },
  {
    id: "int-4",
    personaId: "maya",
    type: "proactive_message",
    direction: "incoming",
    status: "replied",
    summary: "Late night screen-time check-in",
    transcriptSnippet: "You've been at your screen past midnight. Want me to dim notifications?",
    timestamp: "Yesterday, 11:45 PM",
  },
];

export const INITIAL_REMINDERS: Reminder[] = [
  {
    id: "rem-1",
    personaId: "mom",
    title: "Take Afternoon Medicine & Vitamin D",
    category: "Medicine",
    time: "02:00 PM",
    repeat: "Daily",
    channel: "call",
    enabled: true,
    completedToday: false,
    note: "Take with warm water after finishing lunch.",
  },
  {
    id: "rem-2",
    personaId: "maya",
    title: "Hydration & Eye Rest (50-min sprint)",
    category: "Routine",
    time: "03:30 PM",
    repeat: "Daily",
    channel: "message",
    enabled: true,
    completedToday: false,
    note: "Drink 1 tall glass of water and look out the window for 2 minutes.",
  },
  {
    id: "rem-3",
    personaId: "brother",
    title: "Review Git Commits & 5K Run",
    category: "Study/Work",
    time: "06:30 PM",
    repeat: "Weekdays",
    channel: "call",
    enabled: true,
    completedToday: false,
    note: "Push completed code branch, then 30 mins workout.",
  },
];

export const INITIAL_MEMORIES: MemoryItem[] = [
  {
    id: "mem-1",
    personaId: "mom",
    fact: "Gets headaches if staring at the screen for more than 3 hours without lunch.",
    category: "Health",
    pinned: true,
    impact: "Prompts Mom to call if no activity is recorded during lunch hours.",
    createdAt: "Nov 20, 2026",
  },
  {
    id: "mem-2",
    personaId: "maya",
    fact: "Building a Live AI Companion & Personal Secretary App in Next.js.",
    category: "Milestone",
    pinned: true,
    impact: "Maya asks about component architecture, state management, and Android wrapping.",
    createdAt: "Nov 28, 2026",
  },
  {
    id: "mem-3",
    personaId: "brother",
    fact: "Committed to completing a 5K run and fitness sprints 4 times a week.",
    category: "Habit",
    pinned: false,
    impact: "Leo brings up fitness accountability whenever you say you feel lethargic.",
    createdAt: "Nov 25, 2026",
  },
];

export const INITIAL_SETTINGS: AppSettings = {
  wakeWordEnabled: true,
  wakeWordSensitivity: "medium",
  keyboardShortcut: "Space",
  autoSpeakReplies: false,
  animationSpeed: "normal",
  showStateDebugBanners: true,
  proactiveNotifications: true,
  browserAlertsEnabled: false,
  proactivePollingIntervalSeconds: 30,
  quietHoursStart: "23:00",
  quietHoursEnd: "07:30",
};
