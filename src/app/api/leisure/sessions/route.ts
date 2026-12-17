import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { startLeisureSession } from "@/server/services/leisure.service";

const startSchema = z.object({
  activitySlug: z.string().min(1).max(80),
});

export const POST = route(
  { auth: true, body: startSchema },
  async ({ user, body }) => {
    const res = await startLeisureSession(user!.id, body.activitySlug);
    return NextResponse.json(res, { status: 201 });
  }
);
