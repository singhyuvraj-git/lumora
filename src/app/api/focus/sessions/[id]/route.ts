import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { updateFocusSession } from "@/server/services/focus.service";

const patchSessionSchema = z.object({
  action: z.enum(["pause", "resume", "cycle_complete", "tab_leave", "end"]),
  focusSecondsDelta: z.number().min(0).max(7200).optional(),
  pausedSecondsDelta: z.number().min(0).max(7200).optional(),
  focusRating: z.number().int().min(1).max(5).nullable().optional(),
  goalAchieved: z.boolean().nullable().optional(),
});

export const PATCH = route<typeof patchSessionSchema, undefined, { id: string }>(
  { auth: true, body: patchSessionSchema },
  async ({ user, body, params }) => {
    const session = await updateFocusSession(
      user!.id,
      params.id,
      body,
      user!.profile?.timezone ?? "Asia/Kolkata"
    );
    return NextResponse.json({ session });
  }
);
