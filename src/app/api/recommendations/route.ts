import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { getRecommendationsForUser } from "@/server/services/recommendation.service";

export const GET = route({ auth: true }, async ({ req, user }) => {
  const force = req.nextUrl.searchParams.get("refresh") === "1";
  const recommendations = await getRecommendationsForUser(user!.id, force);
  return NextResponse.json({ recommendations });
});
