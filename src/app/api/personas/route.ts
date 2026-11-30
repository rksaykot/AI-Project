import { NextRequest, NextResponse } from "next/server";
import { dbCreatePersona, dbGetPersonas } from "@/lib/db";
import { Persona } from "@/types/companion";

export async function GET() {
  try {
    const personas = await dbGetPersonas();
    return NextResponse.json(personas);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<Persona>;
    if (!body.name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const id =
      body.id ||
      `${body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-4)}`;

    const newPersona: Persona = {
      id,
      name: body.name.trim(),
      relationship: body.relationship || "Friend",
      customRelationshipLabel: body.customRelationshipLabel,
      gender: body.gender || "Female",
      wakePhrase: body.wakePhrase || `Hey ${body.name}`,
      personalityTraits: body.personalityTraits || ["Caring"],
      speakingStyle: body.speakingStyle || "Warm and conversational",
      voiceStyle: body.voiceStyle || "warm-alto",
      avatarPreset: body.avatarPreset || "aurora-companion",
      accentColor: body.accentColor || "#818cf8",
      bio: body.bio || "",
      greeting: body.greeting || `Hey! I'm awake and right here.`,
      proactiveFrequency: body.proactiveFrequency || "balanced",
      status: body.status || "resting",
      lastActiveAt: "Active",
    };

    const saved = await dbCreatePersona(newPersona);
    return NextResponse.json(saved, { status: 201 });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
