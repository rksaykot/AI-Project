import { NextRequest, NextResponse } from "next/server";
import { getGeminiClient, isGeminiConfigured } from "@/lib/geminiClient";
import { buildPersonaSystemPrompt, ContextMode } from "@/lib/personaPrompt";
import { ChatMessage, EmotionState, MemoryItem, Persona } from "@/types/companion";
import { dbGetMemories, dbSaveMemory, dbSaveMessage } from "@/lib/db";

interface ChatRequestBody {
  persona: Persona;
  messages: ChatMessage[];
  memories?: MemoryItem[];
  contextMode?: ContextMode;
  reminderNote?: string;
  userPrompt?: string;
}

interface AIResponsePayload {
  replyText: string;
  emotion: EmotionState;
  shouldSaveMemory: string | null;
  savedMemory?: MemoryItem | null;
  stageAction: "stay_standing" | "react_strongly" | "check_reminder_tone";
  modelUsed: string;
  isRealAi: boolean;
  notice?: string;
}

function getFallbackResponse(
  persona: Persona,
  userMessage: string,
  reason: string
): AIResponsePayload {
  const lower = userMessage.toLowerCase();
  const isMom = persona.relationship === "Mother";
  const isBro = persona.relationship === "Brother";

  let replyText = `I hear you! "${userMessage.slice(0, 60)}" — let's tackle this step by step.`;
  let emotion: EmotionState = "caring";
  let shouldSaveMemory: string | null = null;

  if (lower.includes("tired") || lower.includes("sleep") || lower.includes("exhausted") || lower.includes("matha betha")) {
    emotion = isMom ? "concerned" : "caring";
    replyText = isMom
      ? "Oh shona, don't push yourself too hard. Step away from the screen for 10 minutes, wash your face, and drink warm water. Did you take your medicine?"
      : isBro
      ? "Take a quick 10-minute cooldown, Bhai! Rest your eyes, do a quick stretch, then finish what you started!"
      : "I hear you. Let's take a 5-minute breather. Close your eyes and drink some water—I'll keep watch over your tasks.";
    shouldSaveMemory = "Reported feeling tired or screen fatigue";
  } else if (lower.includes("medicine") || lower.includes("oshudh") || lower.includes("tablet")) {
    emotion = "caring";
    replyText = isMom
      ? "Good! Make sure you took it with a full glass of water after lunch, and rest for a bit."
      : "Awesome discipline. Keep your health priority number one!";
    shouldSaveMemory = "Tracked daily medicine dose";
  } else if (lower.includes("code") || lower.includes("sprint") || lower.includes("project") || lower.includes("bug")) {
    emotion = "happy";
    replyText = isBro
      ? "That's my brother! Break the bug down into small functions and test one by one. You've got this!"
      : "Great focus! Stay locked in, and I'll keep your reminders queued up.";
    shouldSaveMemory = "Working on core programming milestone";
  } else if (lower.includes("wake") || lower.includes("hey") || lower.includes("hello")) {
    emotion = "happy";
    replyText = persona.greeting || `Hey! I'm awake and right here. What are we doing next?`;
  }

  return {
    replyText,
    emotion,
    shouldSaveMemory,
    stageAction: "stay_standing",
    modelUsed: "fallback-mock",
    isRealAi: false,
    notice: reason,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatRequestBody;
    const { persona, messages = [], memories: clientMemories = [], contextMode = "stage_chat", reminderNote, userPrompt } = body;

    if (!persona || !persona.name) {
      return NextResponse.json(
        { error: "Invalid persona object provided" },
        { status: 400 }
      );
    }

    // Determine the latest user message text
    const rawUserText =
      userPrompt ||
      messages.filter((m) => m.sender === "user").slice(-1)[0]?.text ||
      "Hello!";

    // Handle special call-start sentinel: replace with a natural call-opening instruction
    const latestUserText = rawUserText === "__call_start__"
      ? `You just called the user on their phone. Greet them naturally as ${persona.name} would, as if you just initiated a live voice call. Keep it warm, brief (1-2 sentences), and in character. Don't mention being an AI.`
      : rawUserText;

    // Query database memories for this persona (prioritizing pinned and recent)
    let combinedMemories: MemoryItem[] = clientMemories;
    try {
      const dbMems = await dbGetMemories(persona.id);
      const seenIds = new Set<string>();
      const merged: MemoryItem[] = [];

      for (const m of [...dbMems, ...clientMemories]) {
        if (!seenIds.has(m.id)) {
          seenIds.add(m.id);
          merged.push(m);
        }
      }

      // Sort: pinned first, then chronological
      merged.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
      combinedMemories = merged;
    } catch (e) {
      console.warn("Could not load DB memories for prompt:", e);
    }

    // Persist incoming user message to Database (skip internal sentinels)
    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (rawUserText !== "__call_start__") {
      try {
        await dbSaveMessage({
          id: `u-${Date.now()}`,
          personaId: persona.id,
          sender: "user",
          text: rawUserText,
          timestamp: nowTime,
        });
      } catch (e) {
        console.warn("Could not persist user message:", e);
      }
    }

    // Check if GEMINI_API_KEY is configured
    if (!isGeminiConfigured()) {
      const fallback = getFallbackResponse(
        persona,
        latestUserText,
        "GEMINI_API_KEY is not set in .env.local. Operating in smart mock mode."
      );

      // Persist fallback assistant message
      try {
        await dbSaveMessage({
          id: `p-${Date.now()}`,
          personaId: persona.id,
          sender: "persona",
          text: fallback.replyText,
          timestamp: nowTime,
          emotion: fallback.emotion,
          notedMemory: fallback.shouldSaveMemory || undefined,
        });

        if (fallback.shouldSaveMemory) {
          const newMem: MemoryItem = {
            id: `mem-fb-${Date.now()}`,
            personaId: persona.id,
            fact: fallback.shouldSaveMemory,
            category: "Habit",
            pinned: false,
            impact: "Extracted during fallback mode",
            createdAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
          };
          await dbSaveMemory(newMem);
          fallback.savedMemory = newMem;
        }
      } catch {}

      return NextResponse.json(fallback);
    }

    // Initialize Gemini client
    const ai = getGeminiClient();

    // Build the system prompt with rich DB memories
    const systemInstruction = buildPersonaSystemPrompt({
      persona,
      memories: combinedMemories,
      contextMode,
      currentTime: new Date().toLocaleString(),
      reminderNote,
    });

    // Format recent conversation history for Gemini (last 12 messages)
    const recentMessages = messages.slice(-12);
    const contents = recentMessages.map((msg) => ({
      role: msg.sender === "user" ? ("user" as const) : ("model" as const),
      parts: [{ text: msg.text }],
    }));

    if (contents.length === 0 || contents[contents.length - 1].role !== "user") {
      contents.push({
        role: "user" as const,
        parts: [{ text: latestUserText }],
      });
    }

    // Call Gemini with automatic model resilience
    const candidateModels = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-2.5-flash"];
    let responseText = "";
    let activeModelName = "gemini-3.1-flash-lite";

    for (const model of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            temperature: 0.85,
          },
        });
        const txt = response.text?.trim() || "";
        if (txt) {
          responseText = txt;
          activeModelName = model;
          break;
        }
      } catch (modelErr) {
        console.warn(`Gemini model ${model} failed, trying next candidate:`, modelErr);
      }
    }

    if (!responseText) {
      throw new Error("Could not retrieve text response from Gemini API models");
    }

    // Safely parse JSON
    let parsed: {
      replyText?: string;
      emotion?: EmotionState;
      shouldSaveMemory?: string | null;
      stageAction?: "stay_standing" | "react_strongly" | "check_reminder_tone";
    };

    try {
      parsed = JSON.parse(responseText);
    } catch {
      const cleanJson = responseText.replace(/^```json\s*/, "").replace(/\s*```$/, "");
      parsed = JSON.parse(cleanJson);
    }

    const emotionList: EmotionState[] = ["neutral", "happy", "caring", "surprised", "concerned"];
    const validEmotion: EmotionState = emotionList.includes(parsed.emotion as EmotionState)
      ? (parsed.emotion as EmotionState)
      : "caring";

    const replyText = parsed.replyText || persona.greeting;
    const shouldSaveMemory = parsed.shouldSaveMemory || null;

    // Persist Assistant response to Database
    try {
      await dbSaveMessage({
        id: `p-${Date.now() + 1}`,
        personaId: persona.id,
        sender: "persona",
        text: replyText,
        timestamp: nowTime,
        emotion: validEmotion,
        notedMemory: shouldSaveMemory || undefined,
      });
    } catch (e) {
      console.warn("Could not persist assistant message:", e);
    }

    // If Gemini identified a new memory, persist to Database
    let savedMemoryItem: MemoryItem | null = null;
    if (shouldSaveMemory) {
      try {
        const newMem: MemoryItem = {
          id: `mem-ai-${Date.now()}`,
          personaId: persona.id,
          fact: shouldSaveMemory,
          category: "Habit",
          pinned: false,
          impact: `Learned dynamically by Gemini AI: "${latestUserText.slice(0, 30)}..."`,
          createdAt: new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
        };
        await dbSaveMemory(newMem);
        savedMemoryItem = newMem;
      } catch (e) {
        console.warn("Could not persist memory item:", e);
      }
    }

    const finalPayload: AIResponsePayload = {
      replyText,
      emotion: validEmotion,
      shouldSaveMemory,
      savedMemory: savedMemoryItem,
      stageAction: parsed.stageAction || "stay_standing",
      modelUsed: activeModelName,
      isRealAi: true,
    };

    return NextResponse.json(finalPayload);
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error("[/api/chat Error]:", errorMessage);

    const fallback = getFallbackResponse(
      {
        id: "fallback",
        name: "Companion",
        relationship: "Friend",
        gender: "Female",
        wakePhrase: "Hey",
        personalityTraits: ["Caring"],
        speakingStyle: "Friendly",
        voiceStyle: "warm-alto",
        avatarPreset: "aurora-companion",
        accentColor: "#818cf8",
        bio: "",
        greeting: "Hello!",
        proactiveFrequency: "balanced",
        status: "online",
        lastActiveAt: "Now",
      },
      "Hello",
      `API error: ${errorMessage}`
    );

    return NextResponse.json(fallback, { status: 200 });
  }
}
