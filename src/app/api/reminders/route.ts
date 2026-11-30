import { NextRequest, NextResponse } from "next/server";
import { dbGetReminders, dbSaveReminder } from "@/lib/db";
import { Reminder } from "@/types/companion";

export async function GET() {
  try {
    const reminders = await dbGetReminders();
    return NextResponse.json(reminders);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<Reminder>;

    if (!body.personaId || !body.title) {
      return NextResponse.json(
        { error: "personaId and title are required" },
        { status: 400 }
      );
    }

    const newReminder: Reminder = {
      id: body.id || `rem-${Date.now()}`,
      personaId: body.personaId,
      title: body.title.trim(),
      category: body.category || "Routine",
      time: body.time || "03:00 PM",
      repeat: body.repeat || "Daily",
      enabled: body.enabled !== undefined ? body.enabled : true,
      completedToday: Boolean(body.completedToday),
      note: body.note,
    };

    const saved = await dbSaveReminder(newReminder);
    return NextResponse.json(saved, { status: 201 });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
