import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import {
  getActiveFocusSession,
  listFocusSessions,
  startFocusSession,
} from "@/server/services/focus.service";

export const GET = route({ auth: true }, async ({ user }) => {
  const [active, sessions] = await Promise.all([
    getActiveFocusSession(user!.id),
    listFocusSessions(user!.id),
  ]);
  return NextResponse.json({ active, sessions });
});

const startSchema = z.object({
  kind: z.enum(["POMODORO", "CUSTOM"]).default("POMODORO"),
  focusMinutes: z.coerce.number().int().min(5).max(90),
  shortBreakMinutes: z.coerce.number().int().min(1).max(30),
  longBreakMinutes: z.coerce.number().int().min(1).max(45).default(15),
  plannedCycles: z.coerce.number().int().min(1).max(8).default(1),
  goal: z.string().max(200).nullable().optional(),
  courseId: z.string().nullable().optional(),
  lessonId: z.string().nullable().optional(),
});

export const POST = route(
  { auth: true, body: startSchema },
  async ({ user, body }) => {
    const session = await startFocusSession(
      user!.id,
      body,
      user!.profile?.timezone ?? "Asia/Kolkata"
    );
    return NextResponse.json({ session }, { status: 201 });
  }
);
