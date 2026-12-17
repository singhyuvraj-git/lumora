import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { updateRecommendationForOwner } from "@/server/services/recommendation.service";

const patchSchema = z.object({
  status: z.enum(["DISMISSED", "DONE"]),
});

export const PATCH = route<typeof patchSchema, undefined, { id: string }>(
  { auth: true, body: patchSchema },
  async ({ user, body, params }) => {
    const rec = await updateRecommendationForOwner(
      user!.id,
      params.id,
      body.status
    );
    return NextResponse.json({ recommendation: rec });
  }
);
