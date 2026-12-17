import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { getAIStatus } from "@/server/ai/registry";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const ai = getAIStatus();
    return NextResponse.json({
      ok: true,
      db: "connected",
      aiConfigured: ai.configured,
      primaryAI: ai.primary,
      fallbackAIs: ai.fallbacks,
      youtubeConfigured: Boolean(process.env.YOUTUBE_API_KEY?.trim()),
    });
  } catch (err) {
    console.error("[Health Check Error]", err);
    return NextResponse.json(
      { ok: false, db: "error" },
      { status: 503 }
    );
  }
}
