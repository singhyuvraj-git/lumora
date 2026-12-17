import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { updateLeisureSession } from "@/server/services/leisure.service";

const patchSchema = z.object({
  action: z.enum(["heartbeat", "end"]),
  elapsedSeconds: z.number().min(0).max(7200).optional(),
  completedRound: z.boolean().optional(),
});

export const PATCH = route<typeof patchSchema, undefined, { id: string }>(
  { auth: true, body: patchSchema },
  async ({ user, body, params }) => {
    const res = await updateLeisureSession(user!.id, params.id, body);
    return NextResponse.json(res);
  }
);
