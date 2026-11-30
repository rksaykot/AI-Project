import { NextRequest, NextResponse } from "next/server";
import {
  dbGetPersonas,
  dbGetReminders,
  dbGetMemories,
  dbGetInteractions,
  dbSaveInteraction,
  dbUpdateReminder,
} from "@/lib/db";
import { getGeminiClient, isGeminiConfigured } from "@/lib/geminiClient";
import { EmotionState, Persona, ProactiveTriggerItem, Reminder } from "@/types/companion";

/**
 * Parses user-facing time formats like "02:00 PM", "2:00 PM", "14:00" into minutes from midnight.
 */
function parseTimeToMinutes(timeStr: string): number | null {
  if (!timeStr) return null;
  const clean = timeStr.trim().toUpperCase();

  const match12 = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const period = match12[3];

    if (period === "PM" && hours < 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }

  const match24 = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours = parseInt(match24[1], 10);
    const minutes = parseInt(match24[2], 10);
    return hours * 60 + minutes;
  }

  return null;
}

/**
 * Checks if a reminder should trigger based on current time and repetition rule.
 */
function isReminderDue(
  reminder: Reminder,
  nowMinutes: number,
  dayOfWeek: number, // 0 = Sun, 1 = Mon ... 6 = Sat
  todayIsoDate: string
): boolean {
  if (!reminder.enabled || reminder.completedToday) return false;

  // Day filter
  if (reminder.repeat === "Weekdays" && (dayOfWeek === 0 || dayOfWeek === 6)) {
    return false;
  }

  // Duplicate protection: if already triggered today
  if (reminder.lastTriggeredAt) {
    const lastDate = reminder.lastTriggeredAt.slice(0, 10);
    if (lastDate === todayIsoDate) {
      return false;
    }
  }

  const targetMinutes = parseTimeToMinutes(reminder.time);
  if (targetMinutes === null) return false;

  // Due if target time is within 15 minutes past or 2 minutes ahead
  const diff = nowMinutes - targetMinutes;
  return diff >= -2 && diff <= 30;
}

/**
 * Generates an in-character opening line using Gemini or rich human relationship templates.
 */
async function generateProactiveSpeech(
  persona: Persona,
  reason: string,
  channel: "call" | "message",
  relevantMemories: string[]
): Promise<{ text: string; emotion: EmotionState }> {
  if (isGeminiConfigured()) {
    try {
      const client = getGeminiClient();
      const prompt = `You are ${persona.name}, acting as the user's ${persona.relationship}.
Personality traits: ${persona.personalityTraits.join(", ")}.
Speaking style: ${persona.speakingStyle}.
Known facts/memories: ${relevantMemories.length ? relevantMemories.join("; ") : "None recorded yet."}

You are initiating an incoming ${channel === "call" ? "spoken voice phone call" : "proactive care message"} because: "${reason}".
Write an authentic, human-like opening line (1 to 2 sentences) that you say as soon as the line connects or message pops up.
If the relationship is Mother/Brother/Family in Bengali context, use natural warm Bengali/Banglish phrases (e.g. "Shona, raat 10ta baje, oshudh kheyechis?" or "Kire bhai, break nili na ekbaro?").
Return strictly a valid JSON object matching:
{"text": "your spoken text", "emotion": "caring" | "happy" | "concerned" | "neutral"}`;

      const response = await client.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.7,
        },
      });

      const responseText = response.text?.trim() || "";
      const parsed = JSON.parse(responseText);
      if (parsed.text) {
        return {
          text: parsed.text,
          emotion: parsed.emotion || "caring",
        };
      }
    } catch (e) {
      console.warn("[ProactiveCheck] Gemini generation error, using relationship fallback:", e);
    }
  }

  // Realistic relationship-specific fallbacks
  if (persona.relationship === "Mother") {
    return {
      text: `Shona, ${reason.toLowerCase()}. Ekbar phone ta dhor ar jol kheye nish thik moto!`,
      emotion: "caring",
    };
  } else if (persona.relationship === "Brother") {
    return {
      text: `Yo Bhai! Quick ping for "${reason}". Shob done to, naki procrastinate korchis?`,
      emotion: "happy",
    };
  }

  return {
    text: `Hey there! Maya here with a quick check-in for your "${reason}". Got 2 minutes to review?`,
    emotion: "caring",
  };
}

export async function GET(req: NextRequest) {
  return handleCheck(req);
}

export async function POST(req: NextRequest) {
  return handleCheck(req);
}

async function handleCheck(req: NextRequest) {
  try {
    // 1. Optional CRON_SECRET authentication
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret) {
      const authHeader = req.headers.get("authorization");
      const urlSecret = req.nextUrl.searchParams.get("secret");
      const isInternal = req.headers.get("x-app-request") === "true";

      const isAuthorized =
        authHeader === `Bearer ${cronSecret}` ||
        urlSecret === cronSecret ||
        isInternal;

      if (!isAuthorized) {
        return NextResponse.json(
          { error: "Unauthorized cron/scheduler request" },
          { status: 401 }
        );
      }
    }

    // 2. Parse request parameters
    const url = req.nextUrl;
    let forceReminderId = url.searchParams.get("forceReminderId");
    let forcePersonaId = url.searchParams.get("forcePersonaId");

    if (req.method === "POST") {
      try {
        const body = await req.json();
        if (body.forceReminderId) forceReminderId = body.forceReminderId;
        if (body.forcePersonaId) forcePersonaId = body.forcePersonaId;
      } catch {
        // Ignore JSON parse errors for empty POST
      }
    }

    // 3. Load DB records
    const [personas, reminders, memories, interactions] = await Promise.all([
      dbGetPersonas(),
      dbGetReminders(),
      dbGetMemories(),
      dbGetInteractions(30),
    ]);

    const now = new Date();
    const todayIsoDate = now.toISOString().slice(0, 10);
    const dayOfWeek = now.getDay();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    const pendingTriggers: ProactiveTriggerItem[] = [];

    // 4. Check Forced or Due Reminders
    for (const reminder of reminders) {
      const isForced = forceReminderId && reminder.id === forceReminderId;
      const isDue = isForced || isReminderDue(reminder, nowMinutes, dayOfWeek, todayIsoDate);

      if (isDue) {
        const persona = personas.find((p) => p.id === reminder.personaId) ?? personas[0];
        const personaMemories = memories
          .filter((m) => m.personaId === persona.id)
          .map((m) => m.fact);

        const channel = reminder.channel || "call";
        const reason = reminder.title + (reminder.note ? ` (${reminder.note})` : "");

        const { text: openingLine, emotion } = await generateProactiveSpeech(
          persona,
          reason,
          channel,
          personaMemories
        );

        const triggerItem: ProactiveTriggerItem = {
          id: `trig-${Date.now()}-${reminder.id}`,
          reminderId: reminder.id,
          personaId: persona.id,
          type: channel === "call" ? "incoming_call" : "proactive_message",
          reason,
          openingLine,
          emotion,
          scheduledTime: reminder.time,
        };

        pendingTriggers.push(triggerItem);

        // Update reminder's lastTriggeredAt
        await dbUpdateReminder(reminder.id, {
          lastTriggeredAt: now.toISOString(),
        });

        // Log to interaction_logs
        await dbSaveInteraction({
          id: `int-${Date.now()}-${reminder.id}`,
          personaId: persona.id,
          type: channel === "call" ? "call" : "proactive_message",
          direction: "incoming",
          status: "unread",
          summary: `Scheduled Reminder: ${reminder.title}`,
          transcriptSnippet: openingLine,
          timestamp: `Today, ${now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`,
        });

        // If forced, process this one immediately and return
        if (isForced) break;
      }
    }

    // 5. Check Spontaneous Care Check-Ins (if no reminder triggered and forcePersonaId or due)
    if (pendingTriggers.length === 0 && (forcePersonaId || personas.length > 0)) {
      for (const persona of personas) {
        const isForced = forcePersonaId && persona.id === forcePersonaId;
        const wantsProactive = persona.proactiveFrequency && persona.proactiveFrequency !== "off";

        if (isForced || wantsProactive) {
          // Check last interaction with this persona
          const lastInteraction = interactions.find((i) => i.personaId === persona.id);
          const hasInteractionToday =
            lastInteraction && lastInteraction.timestamp.includes("Today");

          // For spontaneous check-ins, only trigger if user has had no conversations today,
          // between 10 AM and 9 PM (unless forced)
          const currentHour = now.getHours();
          const isDaytime = currentHour >= 10 && currentHour <= 21;

          if (isForced || (!hasInteractionToday && isDaytime)) {
            const personaMemories = memories
              .filter((m) => m.personaId === persona.id)
              .map((m) => m.fact);

            const reason = "Daily wellness & hydration check-in";
            const channel = persona.relationship === "Mother" ? "call" : "message";

            const { text: openingLine, emotion } = await generateProactiveSpeech(
              persona,
              reason,
              channel,
              personaMemories
            );

            const triggerItem: ProactiveTriggerItem = {
              id: `trig-spont-${Date.now()}-${persona.id}`,
              personaId: persona.id,
              type: channel === "call" ? "incoming_call" : "proactive_message",
              reason,
              openingLine,
              emotion,
            };

            pendingTriggers.push(triggerItem);

            await dbSaveInteraction({
              id: `int-spont-${Date.now()}-${persona.id}`,
              personaId: persona.id,
              type: channel === "call" ? "call" : "proactive_message",
              direction: "incoming",
              status: "unread",
              summary: `Spontaneous Care Check-In`,
              transcriptSnippet: openingLine,
              timestamp: `Today, ${now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`,
            });

            break; // Fire at most 1 spontaneous check-in per poll
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      serverTime: now.toISOString(),
      triggersCount: pendingTriggers.length,
      triggers: pendingTriggers,
    });
  } catch (error) {
    console.error("[api/proactive/check] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to execute proactive check",
      },
      { status: 500 }
    );
  }
}
