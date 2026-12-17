import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { recordLessonProgress } from "@/server/services/progress.service";

const progressBodySchema = z.object({
  action: z.enum(["open", "heartbeat", "complete"]),
  activeSecondsDelta: z.number().min(0).max(300).optional().default(0),
  pausesDelta: z.number().int().min(0).max(50).optional().default(0),
  scrollFraction: z.number().min(0).max(1).optional().default(0),
});

export const POST = route<typeof progressBodySchema, undefined, { lessonId: string }>(
  { auth: true, body: progressBodySchema },
  async ({ user, body, params }) => {
    const result = await recordLessonProgress(
      user!.id,
      params.lessonId,
      body,
      user!.profile?.timezone ?? "Asia/Kolkata"
    );
    return NextResponse.json(result);
  }
);
