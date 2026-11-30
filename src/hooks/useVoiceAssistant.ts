"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Persona } from "@/types/companion";

interface UseVoiceAssistantOptions {
  persona: Persona;
  enabled?: boolean;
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
  enabled = false,
  isSleeping = false,
  onWakeWordDetected,
  onSpeechFinal,
}: UseVoiceAssistantOptions) {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [wakePhraseDetected, setWakePhraseDetected] = useState(false);
  const [detectedPhraseText, setDetectedPhraseText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const shouldListenRef = useRef(enabled);
  const isSleepingRef = useRef(isSleeping);
  const personaRef = useRef(persona);

  useEffect(() => {
    personaRef.current = persona;
  }, [persona]);

  useEffect(() => {
    isSleepingRef.current = isSleeping;
  }, [isSleeping]);

  useEffect(() => {
    shouldListenRef.current = enabled;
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

  // Normalize phonetic & phrasing match for wake phrases
  const matchesWakePhrase = useCallback((speech: string, targetPhrase: string) => {
    const cleanSpeech = speech.toLowerCase().replace(/[^a-z0-9\s]/g, "");
    const cleanTarget = targetPhrase.toLowerCase().replace(/[^a-z0-9\s]/g, "");

    if (cleanSpeech.includes(cleanTarget)) return true;

    // Check individual name parts (e.g. if target is "Hey Maya", matches "hey maya", "maya", "ok maya", "hi maya")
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

  // Initialize and manage recognition instance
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
        setIsListening(true);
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

        setInterimTranscript(currentInterim || finalChunk);

        const fullSpoken = (finalChunk || currentInterim).trim();
        const currentPersona = personaRef.current;

        // 1. Check for wake phrase if persona is sleeping or idling
        if (matchesWakePhrase(fullSpoken, currentPersona.wakePhrase)) {
          setWakePhraseDetected(true);
          setDetectedPhraseText(fullSpoken);

          onWakeWordDetected?.();

          // Flash wake phrase banner for 3 seconds
          setTimeout(() => {
            setWakePhraseDetected(false);
          }, 3200);

          setInterimTranscript("");
          return;
        }

        // 2. If it's a final user speech turn and persona is awake, submit speech
        if (finalChunk && !isSleepingRef.current) {
          const cleanedText = finalChunk.trim();
          if (cleanedText.length > 1) {
            setInterimTranscript("");
            onSpeechFinal?.(cleanedText);
          }
        }
      };

      rec.onerror = (e: SpeechRecognitionErrorEvent) => {
        if (e.error === "no-speech") {
          // Normal timeout waiting for speech, ignore
          return;
        }
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          setErrorMsg("Microphone access was denied. Please allow microphone permissions.");
          setIsListening(false);
          shouldListenRef.current = false;
        } else {
          setErrorMsg(`Voice recognition: ${e.error}`);
        }
      };

      rec.onend = () => {
        // Auto-restart if user still wants it enabled
        if (shouldListenRef.current) {
          try {
            rec.start();
          } catch {
            setIsListening(false);
          }
        } else {
          setIsListening(false);
        }
      };

      return rec;
    } catch (err) {
      console.warn("Could not construct SpeechRecognition:", err);
      return null;
    }
  }, [matchesWakePhrase, onWakeWordDetected, onSpeechFinal]);

  // Start / stop based on enabled prop
  useEffect(() => {
    if (enabled && isSupported) {
      shouldListenRef.current = true;
      if (!recognitionRef.current) {
        recognitionRef.current = initRecognition();
      }
      try {
        recognitionRef.current?.start();
      } catch {
        // Already started or busy
      }
    } else {
      shouldListenRef.current = false;
      try {
        recognitionRef.current?.stop();
      } catch {
        // Already stopped
      }
      setIsListening(false);
    }

    return () => {
      shouldListenRef.current = false;
      try {
        recognitionRef.current?.stop();
      } catch {}
    };
  }, [enabled, isSupported, initRecognition]);

  const toggleListening = useCallback(() => {
    if (!isSupported) {
      setErrorMsg("Web Speech API is not supported in this browser. Use manual simulation.");
      return;
    }

    if (isListening) {
      shouldListenRef.current = false;
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      shouldListenRef.current = true;
      if (!recognitionRef.current) {
        recognitionRef.current = initRecognition();
      }
      try {
        recognitionRef.current?.start();
      } catch (e) {
        console.warn("Failed to start voice recognition:", e);
      }
    }
  }, [isListening, isSupported, initRecognition]);

  // Simulation fallback trigger for testing wake words with 1 click
  const simulateWakeWord = useCallback(() => {
    setWakePhraseDetected(true);
    setDetectedPhraseText(persona.wakePhrase);
    onWakeWordDetected?.();
    setTimeout(() => {
      setWakePhraseDetected(false);
    }, 3200);
  }, [persona.wakePhrase, onWakeWordDetected]);

  // Simulation fallback trigger for speech turn
  const simulateSpeechInput = useCallback(
    (text: string) => {
      setInterimTranscript(text);
      setTimeout(() => {
        setInterimTranscript("");
        onSpeechFinal?.(text);
      }, 700);
    },
    [onSpeechFinal]
  );

  return {
    isSupported,
    isListening,
    interimTranscript,
    wakePhraseDetected,
    detectedPhraseText,
    errorMsg,
    toggleListening,
    simulateWakeWord,
    simulateSpeechInput,
  };
}
