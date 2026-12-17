import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { askInlineDoubt } from "@/server/services/doubt.service";

export const maxDuration = 90;

const doubtBodySchema = z.object({
  source: z.object({
    type: z.enum(["lesson", "material", "document"]),
    id: z.string().min(1),
  }),
  selectedText: z.string().trim().min(1).max(1000),
  surroundingText: z.string().max(3000).optional(),
  heading: z.string().max(200).optional(),
});

export const POST = route(
  { auth: true, body: doubtBodySchema },
  async ({ user, body }) => {
    const res = await askInlineDoubt(user!.id, body);
    return NextResponse.json(res, { status: 201 });
  }
);
