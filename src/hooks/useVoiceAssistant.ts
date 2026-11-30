"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Persona } from "@/types/companion";

interface UseVoiceAssistantOptions {
  persona: Persona;
  enabled?: boolean; // Wake-word background listener enabled
  isSleeping?: boolean;
  onWakeWordDetected?: () => void;
  onSpeechFinal?: (transcript: string) => void;
}

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      length: number;
      [index: number]: {
        transcript: string;
        confidence: number;
      };
    };
  };
}

interface SpeechRecognitionErrorEvent {
  error: string;
  message?: string;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

export function useVoiceAssistant({
  persona,
  enabled = true,
  isSleeping = false,
  onWakeWordDetected,
  onSpeechFinal,
}: UseVoiceAssistantOptions) {
  const [isSupported, setIsSupported] = useState(false);
  // By default: voice recording is OFF until user activates it or says "Hey [name]"
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [wakePhraseDetected, setWakePhraseDetected] = useState(false);
  const [detectedPhraseText, setDetectedPhraseText] = useState("");
  const [systemVoiceNotice, setSystemVoiceNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const isVoiceActiveRef = useRef(isVoiceActive);
  const isSleepingRef = useRef(isSleeping);
  const personaRef = useRef(persona);
  const enabledRef = useRef(enabled);

  useEffect(() => {
    isVoiceActiveRef.current = isVoiceActive;
  }, [isVoiceActive]);

  useEffect(() => {
    personaRef.current = persona;
  }, [persona]);

  useEffect(() => {
    isSleepingRef.current = isSleeping;
  }, [isSleeping]);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  // Check browser support for Web Speech API
  useEffect(() => {
    if (typeof window !== "undefined") {
      const win = window as unknown as {
        SpeechRecognition?: new () => BrowserSpeechRecognition;
        webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
      };
      const hasSupport = Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
      setIsSupported(hasSupport);
    }
  }, []);

  // Check if spoken phrase matches "Hey [name]"
  const matchesWakePhrase = useCallback((speech: string, targetPhrase: string) => {
    const cleanSpeech = speech.toLowerCase().replace(/[^a-z0-9\s]/g, "");
    const cleanTarget = targetPhrase.toLowerCase().replace(/[^a-z0-9\s]/g, "");

    if (cleanSpeech.includes(cleanTarget)) return true;

    const words = cleanTarget.split(/\s+/).filter(Boolean);
    const mainName = words[words.length - 1]; // e.g. "maya", "brother", "mom"
    if (mainName && cleanSpeech.includes(mainName)) {
      if (
        cleanSpeech.includes("hey") ||
        cleanSpeech.includes("hi") ||
        cleanSpeech.includes("hello") ||
        cleanSpeech.includes("ok") ||
        cleanSpeech.includes("suncho") ||
        cleanSpeech.includes("uthso")
      ) {
        return true;
      }
    }
    return false;
  }, []);

  // Check if spoken phrase is a close/stop command
  const matchesClosePhrase = useCallback((speech: string) => {
    const clean = speech.toLowerCase().trim().replace(/[^a-z0-9\s]/g, "");
    return (
      clean.includes("okay close") ||
      clean.includes("ok close") ||
      clean.includes("close mic") ||
      clean.includes("close") ||
      clean.includes("stop") ||
      clean.includes("okay stop") ||
      clean.includes("stop listening") ||
      clean.includes("mute") ||
      clean.includes("thamo") ||
      clean.includes("bondho koro")
    );
  }, []);

  // Initialize browser speech recognition instance
  const initRecognition = useCallback(() => {
    if (typeof window === "undefined") return null;

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRecConstructor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecConstructor) return null;

    try {
      const rec = new SpeechRecConstructor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        setErrorMsg(null);
      };

      rec.onresult = (event: SpeechRecognitionEvent) => {
        let currentInterim = "";
        let finalChunk = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          const transcript = item[0]?.transcript || "";
          if (item.isFinal) {
            finalChunk += transcript;
          } else {
            currentInterim += transcript;
          }
        }

        const fullSpoken = (finalChunk || currentInterim).trim();
        if (!fullSpoken) return;

        const currentPersona = personaRef.current;

        // 1. Check for CLOSE command ("okay close", "close", "stop")
        if (matchesClosePhrase(fullSpoken)) {
          setIsVoiceActive(false);
          setInterimTranscript("");
          setSystemVoiceNotice("Microphone closed (Okay close)");
          setTimeout(() => setSystemVoiceNotice(null), 2500);
          return;
        }

        // 2. Check for WAKE command ("Hey Maya", "Hey Mom", "Hey Brother")
        if (matchesWakePhrase(fullSpoken, currentPersona.wakePhrase)) {
          setWakePhraseDetected(true);
          setDetectedPhraseText(fullSpoken);
          setIsVoiceActive(true); // TURN MIC ON!

          onWakeWordDetected?.();

          setSystemVoiceNotice(`Wake phrase detected: "${currentPersona.wakePhrase}"! Mic is listening.`);
          setTimeout(() => {
            setWakePhraseDetected(false);
            setSystemVoiceNotice(null);
          }, 3000);

          setInterimTranscript("");
          return;
        }

        // 3. If mic is currently active, capture speech
        if (isVoiceActiveRef.current) {
          setInterimTranscript(currentInterim || finalChunk);

          if (finalChunk) {
            const cleanedText = finalChunk.trim();
            // Verify it wasn't just the wake phrase repeated
            if (
              cleanedText.length > 1 &&
              !matchesWakePhrase(cleanedText, currentPersona.wakePhrase) &&
              !matchesClosePhrase(cleanedText)
            ) {
              setInterimTranscript("");
              onSpeechFinal?.(cleanedText);
            }
          }
        }
      };

      rec.onerror = (e: SpeechRecognitionErrorEvent) => {
        if (e.error === "no-speech") return;
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          setErrorMsg("Microphone access was denied. Please allow microphone permissions.");
          setIsVoiceActive(false);
        } else {
          setErrorMsg(`Voice recognition: ${e.error}`);
        }
      };

      rec.onend = () => {
        // If wake detection is enabled or voice is active, keep background listening alive
        if (enabledRef.current || isVoiceActiveRef.current) {
          try {
            rec.start();
          } catch {
            // Wait for next interaction
          }
        }
      };

      return rec;
    } catch (err) {
      console.warn("Could not construct SpeechRecognition:", err);
      return null;
    }
  }, [matchesWakePhrase, matchesClosePhrase, onWakeWordDetected, onSpeechFinal]);

  // Keep recognition instance alive for wake detection or active turn
  useEffect(() => {
    if (!isSupported) return;

    if (!recognitionRef.current) {
      recognitionRef.current = initRecognition();
    }

    try {
      recognitionRef.current?.start();
    } catch {}

    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {}
    };
  }, [isSupported, initRecognition]);

  // Manual Toggle: click mic icon to immediately turn ON or OFF
  const toggleListening = useCallback(() => {
    if (!isSupported) {
      setErrorMsg("Web Speech API is not supported in this browser.");
      return;
    }

    if (isVoiceActive) {
      // Turn OFF
      setIsVoiceActive(false);
      setInterimTranscript("");
      setSystemVoiceNotice("Microphone turned off");
      setTimeout(() => setSystemVoiceNotice(null), 2000);
    } else {
      // Turn ON
      setIsVoiceActive(true);
      setSystemVoiceNotice("Microphone active! Speak now...");
      setTimeout(() => setSystemVoiceNotice(null), 2500);

      try {
        recognitionRef.current?.start();
      } catch {}
    }
  }, [isVoiceActive, isSupported]);

  const stopListening = useCallback(() => {
    setIsVoiceActive(false);
    setInterimTranscript("");
  }, []);

  const startListening = useCallback(() => {
    setIsVoiceActive(true);
    try {
      recognitionRef.current?.start();
    } catch {}
  }, []);

  return {
    isSupported,
    isListening: isVoiceActive, // true ONLY when mic is actively listening/recording speech
    interimTranscript,
    wakePhraseDetected,
    detectedPhraseText,
    systemVoiceNotice,
    errorMsg,
    toggleListening,
    stopListening,
    startListening,
  };
}
