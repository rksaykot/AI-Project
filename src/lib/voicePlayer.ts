import { EmotionState, Persona, VoicePresetId } from "@/types/companion";
import { VOICE_PRESETS } from "@/data/mockCompanions";

let currentAudio: HTMLAudioElement | null = null;

export interface SpeakOptions {
  text: string;
  persona: Persona;
  emotion?: EmotionState;
  onStart?: () => void;
  onEnd?: () => void;
  autoSpeakEnabled?: boolean;
}

/**
 * Stops any active speech audio immediately (both HTML5 Audio and Web SpeechSynthesis).
 */
export function stopSpeaking() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }

  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Speaks text using server-side neural TTS (/api/tts) if available,
 * or gracefully falls back to browser SpeechSynthesis.
 */
export async function speakPersonaResponse({
  text,
  persona,
  emotion = "neutral",
  onStart,
  onEnd,
  autoSpeakEnabled = true,
}: SpeakOptions): Promise<"elevenlabs" | "openai" | "browser_tts" | "muted"> {
  if (!autoSpeakEnabled || !text || !text.trim()) {
    onEnd?.();
    return "muted";
  }

  // Stop any currently playing audio before starting new turn
  stopSpeaking();

  try {
    // 1. Try server-side TTS endpoint first
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        gender: persona.gender,
        relationship: persona.relationship,
        voiceStyle: persona.voiceStyle,
        emotion,
      }),
    });

    const contentType = response.headers.get("content-type") || "";

    // If server returned audio stream (ElevenLabs or OpenAI)
    if (response.ok && contentType.includes("audio")) {
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      currentAudio = audio;

      const engine = (response.headers.get("x-voice-engine") || "elevenlabs") as
        | "elevenlabs"
        | "openai";

      audio.onplay = () => {
        onStart?.();
      };

      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        currentAudio = null;
        onEnd?.();
      };

      audio.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        currentAudio = null;
        fallbackBrowserTTS(text, persona.voiceStyle, persona.gender, onStart, onEnd);
      };

      await audio.play();
      return engine;
    }
  } catch (err) {
    console.warn("Server TTS route error, falling back to browser speech synthesis:", err);
  }

  // 2. Client-side Web Speech Synthesis fallback
  fallbackBrowserTTS(text, persona.voiceStyle, persona.gender, onStart, onEnd);
  return "browser_tts";
}

function fallbackBrowserTTS(
  text: string,
  voicePresetId: VoicePresetId,
  gender: "Female" | "Male" | "Custom",
  onStart?: () => void,
  onEnd?: () => void
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);

  const preset = VOICE_PRESETS.find((v) => v.id === voicePresetId);
  utterance.rate = preset?.rate ?? 1.0;
  utterance.pitch = preset?.pitch ?? (gender === "Male" ? 0.9 : 1.1);

  // Attempt to select an appropriate browser voice if loaded
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    if (gender === "Female") {
      const femaleVoice = voices.find(
        (v) =>
          v.name.toLowerCase().includes("female") ||
          v.name.toLowerCase().includes("zira") ||
          v.name.toLowerCase().includes("samantha") ||
          v.name.toLowerCase().includes("karen")
      );
      if (femaleVoice) utterance.voice = femaleVoice;
    } else if (gender === "Male") {
      const maleVoice = voices.find(
        (v) =>
          v.name.toLowerCase().includes("male") ||
          v.name.toLowerCase().includes("david") ||
          v.name.toLowerCase().includes("george") ||
          v.name.toLowerCase().includes("daniel")
      );
      if (maleVoice) utterance.voice = maleVoice;
    }
  }

  utterance.onstart = () => {
    onStart?.();
  };

  utterance.onend = () => {
    onEnd?.();
  };

  utterance.onerror = () => {
    onEnd?.();
  };

  window.speechSynthesis.speak(utterance);
}
