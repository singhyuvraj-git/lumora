import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { getAIStatus } from "@/server/ai/registry";

export const GET = route({ auth: true }, async () => {
  return NextResponse.json(getAIStatus());
});
