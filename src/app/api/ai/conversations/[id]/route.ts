import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { getConversationForOwner } from "@/server/services/doubt.service";

export const GET = route<undefined, undefined, { id: string }>(
  { auth: true },
  async ({ user, params }) => {
    const conversation = await getConversationForOwner(user!.id, params.id);
    return NextResponse.json({ conversation });
  }
);
