import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import {
  deleteLearningGoal,
  toggleLearningGoalComplete,
} from "@/server/services/goal.service";

const patchGoalSchema = z.object({
  completed: z.boolean(),
});

export const PATCH = route<typeof patchGoalSchema, undefined, { id: string }>(
  { auth: true, body: patchGoalSchema },
  async ({ user, body, params }) => {
    const goal = await toggleLearningGoalComplete(
      user!.id,
      params.id,
      body.completed
    );
    return NextResponse.json({ goal });
  }
);

export const DELETE = route<undefined, undefined, { id: string }>(
  { auth: true },
  async ({ user, params }) => {
    await deleteLearningGoal(user!.id, params.id);
    return NextResponse.json({ ok: true });
  }
);
