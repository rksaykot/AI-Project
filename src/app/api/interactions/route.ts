import { NextRequest, NextResponse } from "next/server";
import { dbGetInteractions, dbSaveInteraction } from "@/lib/db";
import { InteractionLog } from "@/types/companion";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const interactions = await dbGetInteractions(limit);
    return NextResponse.json(interactions);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<InteractionLog>;

    if (!body.personaId || !body.summary) {
      return NextResponse.json(
        { error: "personaId and summary are required" },
        { status: 400 }
      );
    }

    const newLog: InteractionLog = {
      id: body.id || `int-${Date.now()}`,
      personaId: body.personaId,
      type: body.type || "call",
      direction: body.direction || "incoming",
      status: body.status || "answered",
      summary: body.summary,
      transcriptSnippet: body.transcriptSnippet,
      durationSeconds: body.durationSeconds,
      timestamp:
        body.timestamp ||
        `Today, ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
    };

    const saved = await dbSaveInteraction(newLog);
    return NextResponse.json(saved, { status: 201 });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
