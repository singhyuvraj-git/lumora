import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { markTopicOrLessonConfusing } from "@/server/services/doubt.service";

const confusingSchema = z.object({
  lessonId: z.string().optional(),
  topicId: z.string().optional(),
});

export const POST = route(
  { auth: true, body: confusingSchema },
  async ({ user, body }) => {
    const res = await markTopicOrLessonConfusing(user!.id, body);
    return NextResponse.json(res);
  }
);
