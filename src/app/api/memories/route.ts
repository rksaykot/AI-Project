import { NextRequest, NextResponse } from "next/server";
import { dbGetMemories, dbSaveMemory } from "@/lib/db";
import { MemoryItem } from "@/types/companion";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const personaId = searchParams.get("personaId") || undefined;
    const memories = await dbGetMemories(personaId);
    return NextResponse.json(memories);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<MemoryItem>;

    if (!body.personaId || !body.fact) {
      return NextResponse.json(
        { error: "personaId and fact are required" },
        { status: 400 }
      );
    }

    const newMem: MemoryItem = {
      id: body.id || `mem-${Date.now()}`,
      personaId: body.personaId,
      fact: body.fact.trim(),
      category: body.category || "Health",
      pinned: Boolean(body.pinned),
      impact: body.impact || "Saved to long-term memory",
      createdAt:
        body.createdAt ||
        new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
    };

    const saved = await dbSaveMemory(newMem);
    return NextResponse.json(saved, { status: 201 });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
