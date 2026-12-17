import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { prisma } from "@/server/db";

const leisureDefaultsSchema = z.object({
  schoolSessionMin: z.coerce.number().int().min(1).max(15),
  schoolDailyMin: z.coerce.number().int().min(1).max(30),
  collegeSessionMin: z.coerce.number().int().min(1).max(20),
  collegeDailyMin: z.coerce.number().int().min(1).max(45),
});

export const PUT = route(
  { auth: "admin", body: leisureDefaultsSchema },
  async ({ body }) => {
    const setting = await prisma.appSetting.upsert({
      where: { key: "leisure_defaults" },
      update: { value: body },
      create: { key: "leisure_defaults", value: body },
    });
    return NextResponse.json({ setting });
  }
);
