import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { submitTopicQuizAttempt } from "@/server/services/quiz.service";

const quizAttemptSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedIndex: z.number().int().min(-1).max(10),
      })
    )
    .min(1),
  durationSec: z.number().min(0).max(7200).optional().default(0),
});

export const POST = route<typeof quizAttemptSchema, undefined, { topicId: string }>(
  { auth: true, body: quizAttemptSchema },
  async ({ user, body, params }) => {
    const result = await submitTopicQuizAttempt(
      user!.id,
      params.topicId,
      body.answers,
      body.durationSec,
      user!.profile?.timezone ?? "Asia/Kolkata"
    );
    return NextResponse.json(result, { status: 201 });
  }
);
