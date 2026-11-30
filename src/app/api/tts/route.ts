import { NextRequest, NextResponse } from "next/server";

interface TTSRequestBody {
  text: string;
  gender?: "Female" | "Male" | "Custom";
  relationship?: string;
  voiceStyle?: string;
  emotion?: string;
}

// Default ElevenLabs voice IDs
const ELEVENLABS_VOICES = {
  female_warm: "21m00Tcm4TlvDq8ikWAM", // Rachel
  female_bright: "EXAVITQu4vr4xnSDxMaL", // Bella
  male_deep: "VR6AewLTigWG4xSOukaG", // Arnold
  male_bright: "ErXwobaYiN019PkySvjV", // Antoni
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TTSRequestBody;
    const { text, gender = "Female", voiceStyle = "warm-alto" } = body;

    if (!text || !text.trim()) {
      return NextResponse.json(
        { error: "Text is required for TTS synthesis" },
        { status: 400 }
      );
    }

    const elevenLabsKey = process.env.ELEVENLABS_API_KEY?.trim();
    const openAiKey = process.env.OPENAI_API_KEY?.trim();

    // 1. Check ElevenLabs if configured
    if (elevenLabsKey) {
      try {
        const isMale = gender === "Male" || voiceStyle.includes("tenor") || voiceStyle.includes("baritone");
        const voiceId = isMale ? ELEVENLABS_VOICES.male_bright : ELEVENLABS_VOICES.female_warm;

        const response = await fetch(
          `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "xi-api-key": elevenLabsKey,
            },
            body: JSON.stringify({
              text,
              model_id: "eleven_monolingual_v1",
              voice_settings: {
                stability: 0.65,
                similarity_boost: 0.75,
              },
            }),
          }
        );

        if (response.ok) {
          const audioBuffer = await response.arrayBuffer();
          return new NextResponse(audioBuffer, {
            status: 200,
            headers: {
              "Content-Type": "audio/mpeg",
              "X-Voice-Engine": "elevenlabs",
            },
          });
        }
      } catch (e) {
        console.warn("ElevenLabs TTS failed, attempting fallback:", e);
      }
    }

    // 2. Check OpenAI TTS if configured
    if (openAiKey) {
      try {
        const isMale = gender === "Male" || voiceStyle.includes("tenor") || voiceStyle.includes("baritone");
        const voice = isMale ? "alloy" : "nova";

        const response = await fetch("https://api.openai.com/v1/audio/speech", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openAiKey}`,
          },
          body: JSON.stringify({
            model: "tts-1",
            voice,
            input: text,
          }),
        });

        if (response.ok) {
          const audioBuffer = await response.arrayBuffer();
          return new NextResponse(audioBuffer, {
            status: 200,
            headers: {
              "Content-Type": "audio/mpeg",
              "X-Voice-Engine": "openai",
            },
          });
        }
      } catch (e) {
        console.warn("OpenAI TTS failed, attempting fallback:", e);
      }
    }

    // 3. Fallback to browser Web Speech API
    return NextResponse.json({
      fallback: true,
      voiceEngine: "browser_tts",
      message:
        "External TTS API keys (ELEVENLABS_API_KEY / OPENAI_API_KEY) not configured. Using client Web Speech Synthesis.",
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error("[/api/tts Error]:", errorMsg);
    return NextResponse.json({
      fallback: true,
      voiceEngine: "browser_tts",
      error: errorMsg,
    });
  }
}
