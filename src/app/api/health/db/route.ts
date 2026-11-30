import { NextResponse } from "next/server";
import { testDbConnection } from "@/lib/db";

export async function GET() {
  try {
    const status = await testDbConnection();
    return NextResponse.json(status);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      {
        connected: false,
        dialect: "none",
        message: `Health check error: ${errorMsg}`,
      },
      { status: 500 }
    );
  }
}
