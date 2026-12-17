import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { startTutorConversation } from "@/server/services/doubt.service";

export const maxDuration = 90;

const tutorBodySchema = z.object({
  message: z.string().trim().min(1).max(2000),
  courseId: z.string().nullable().optional(),
  topicId: z.string().nullable().optional(),
});

export const POST = route(
  { auth: true, body: tutorBodySchema },
  async ({ user, body }) => {
    const res = await startTutorConversation(user!.id, body);
    return NextResponse.json(res, { status: 201 });
  }
);
