import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { sendConversationFollowUp } from "@/server/services/doubt.service";

export const maxDuration = 90;

const messageBodySchema = z.object({
  message: z.string().trim().min(1).max(2000),
});

export const POST = route<typeof messageBodySchema, undefined, { id: string }>(
  { auth: true, body: messageBodySchema },
  async ({ user, body, params }) => {
    const res = await sendConversationFollowUp(
      user!.id,
      params.id,
      body.message
    );
    return NextResponse.json(res, { status: 201 });
  }
);
