import { NextRequest, NextResponse } from "next/server";
import { dbClearMessages, dbGetMessages, dbSaveMessage } from "@/lib/db";
import { ChatMessage } from "@/types/companion";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const personaId = searchParams.get("personaId");
    const limit = parseInt(searchParams.get("limit") || "50", 10);

    if (!personaId) {
      return NextResponse.json(
        { error: "personaId query parameter is required" },
        { status: 400 }
      );
    }

    const messages = await dbGetMessages(personaId, limit);
    return NextResponse.json(messages);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatMessage;

    if (!body.personaId || !body.text) {
      return NextResponse.json(
        { error: "personaId and text are required" },
        { status: 400 }
      );
    }

    const newMsg: ChatMessage = {
      id: body.id || `msg-${Date.now()}`,
      personaId: body.personaId,
      sender: body.sender || "user",
      text: body.text,
      timestamp:
        body.timestamp ||
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      emotion: body.emotion,
      viaVoice: Boolean(body.viaVoice),
      notedMemory: body.notedMemory,
    };

    const saved = await dbSaveMessage(newMsg);
    return NextResponse.json(saved, { status: 201 });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const personaId = searchParams.get("personaId");

    if (!personaId) {
      return NextResponse.json(
        { error: "personaId query parameter is required" },
        { status: 400 }
      );
    }

    await dbClearMessages(personaId);
    return NextResponse.json({ success: true, clearedPersonaId: personaId });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
