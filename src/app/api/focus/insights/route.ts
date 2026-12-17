import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { getFocusInsightsForUser } from "@/server/services/focus.service";

export const GET = route({ auth: true }, async ({ user }) => {
  const data = await getFocusInsightsForUser(user!.id);
  return NextResponse.json(data);
});
