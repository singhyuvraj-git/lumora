import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { runStudyIntake } from "@/server/services/material.service";

export const maxDuration = 120;

const intakeBodySchema = z.object({
  query: z.string().trim().min(3, "Please describe what you want to learn.").max(2000),
  courseId: z.string().nullable().optional(),
  topicId: z.string().nullable().optional(),
});

export const POST = route(
  { auth: true, body: intakeBodySchema },
  async ({ user, body }) => {
    const res = await runStudyIntake(user!.id, body);
    return NextResponse.json(res, { status: 201 });
  }
);
