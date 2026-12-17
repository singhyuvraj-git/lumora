import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";

const patchSchema = z.object({
  published: z.boolean(),
});

export const PATCH = route<typeof patchSchema, undefined, { id: string }>(
  { auth: "admin", body: patchSchema },
  async ({ body, params }) => {
    const existing = await prisma.course.findUnique({
      where: { id: params.id },
    });
    if (!existing) throw new AppError("NOT_FOUND", "Course not found.");

    const updated = await prisma.course.update({
      where: { id: params.id },
      data: { published: body.published },
    });

    return NextResponse.json({ course: updated });
  }
);
