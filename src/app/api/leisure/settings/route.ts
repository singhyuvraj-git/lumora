import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { updateUserLeisureSettings } from "@/server/services/leisure.service";

const putSchema = z.object({
  sessionMinutes: z.coerce.number().int().min(1).max(60),
  dailyMinutes: z.coerce.number().int().min(1).max(120),
});

export const PUT = route(
  { auth: true, body: putSchema },
  async ({ user, body }) => {
    const settings = await updateUserLeisureSettings(user!.id, body);
    return NextResponse.json({ settings });
  }
);
