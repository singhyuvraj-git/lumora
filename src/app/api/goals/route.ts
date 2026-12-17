import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import {
  createLearningGoal,
  listGoalsWithProgress,
} from "@/server/services/goal.service";

export const GET = route({ auth: true }, async ({ user }) => {
  const goals = await listGoalsWithProgress(
    user!.id,
    user!.profile?.timezone ?? "Asia/Kolkata"
  );
  return NextResponse.json({ goals });
});

const createGoalSchema = z.object({
  type: z.enum([
    "LESSONS_PER_WEEK",
    "FOCUS_MINUTES_PER_WEEK",
    "COMPLETE_COURSE",
    "CUSTOM",
  ]),
  title: z.string().trim().min(2).max(120),
  targetValue: z.coerce.number().int().min(1).max(10_000),
  courseId: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
});

export const POST = route(
  { auth: true, body: createGoalSchema },
  async ({ user, body }) => {
    const goal = await createLearningGoal(user!.id, body);
    return NextResponse.json({ goal }, { status: 201 });
  }
);
