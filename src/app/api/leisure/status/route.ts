import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { getLeisureStatus } from "@/server/services/leisure.service";

export const GET = route({ auth: true }, async ({ user }) => {
  const status = await getLeisureStatus(user!.id);
  return NextResponse.json(status);
});
