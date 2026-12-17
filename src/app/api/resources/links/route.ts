import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { getExternalResourceLinks } from "@/server/resources/catalog";

const linksQuerySchema = z.object({
  topic: z.string().max(200).optional().default(""),
  level: z.enum(["SCHOOL", "COLLEGE"]).optional(),
});

export const GET = route(
  { auth: true, query: linksQuerySchema },
  async ({ user, query }) => {
    const level = query.level ?? user!.profile?.category ?? "COLLEGE";
    const links = getExternalResourceLinks(query.topic, level);
    return NextResponse.json({ level, topic: query.topic, links });
  }
);
