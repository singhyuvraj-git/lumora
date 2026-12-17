import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { submitMaterialQuizAttempt } from "@/server/services/material.service";

const attemptSchema = z.object({
  selectedIndices: z.array(z.number().int().min(-1).max(10)).min(1),
  durationSec: z.number().min(0).max(7200).optional().default(0),
});

export const POST = route<typeof attemptSchema, undefined, { id: string }>(
  { auth: true, body: attemptSchema },
  async ({ user, body, params }) => {
    const result = await submitMaterialQuizAttempt(
      user!.id,
      params.id,
      body.selectedIndices,
      body.durationSec,
      user!.profile?.timezone ?? "Asia/Kolkata"
    );
    return NextResponse.json(result, { status: 201 });
  }
);
