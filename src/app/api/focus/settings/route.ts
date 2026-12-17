import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import {
  getFocusSettings,
  updateFocusSettings,
} from "@/server/services/focus.service";

export const GET = route({ auth: true }, async ({ user }) => {
  const settings = await getFocusSettings(user!.id);
  return NextResponse.json({ settings });
});

const putSettingsSchema = z.object({
  focusMinutes: z.coerce.number().int().min(5).max(90),
  shortBreakMinutes: z.coerce.number().int().min(1).max(30),
  longBreakMinutes: z.coerce.number().int().min(1).max(45),
  cyclesBeforeLong: z.coerce.number().int().min(1).max(8),
  autoStartBreaks: z.boolean(),
  sound: z.boolean(),
  notifications: z.boolean(),
});

export const PUT = route(
  { auth: true, body: putSettingsSchema },
  async ({ user, body }) => {
    const settings = await updateFocusSettings(user!.id, body);
    return NextResponse.json({ settings });
  }
);
