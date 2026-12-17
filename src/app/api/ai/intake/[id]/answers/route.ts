import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { answerStudyIntake } from "@/server/services/material.service";

export const maxDuration = 120;

const answersBodySchema = z.object({
  answers: z.record(z.string(), z.string()).default({}),
  editedUnderstood: z.record(z.string(), z.unknown()).optional(),
});

export const POST = route<typeof answersBodySchema, undefined, { id: string }>(
  { auth: true, body: answersBodySchema },
  async ({ user, body, params }) => {
    const res = await answerStudyIntake(
      user!.id,
      params.id,
      body.answers,
      body.editedUnderstood
    );
    return NextResponse.json(res);
  }
);
