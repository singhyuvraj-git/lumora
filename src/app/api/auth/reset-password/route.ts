import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { resetPasswordSchema } from "@/lib/validation/auth";
import { hashPassword } from "@/server/auth/password";
import { deleteAllUserSessions, hashToken } from "@/server/auth/session";

export const POST = route(
  {
    body: resetPasswordSchema,
    rateLimit: { name: "auth_reset", limit: 10, windowSec: 3600, by: "ip" },
  },
  async ({ body }) => {
    const tokenHash = hashToken(body.token);
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (
      !record ||
      record.usedAt !== null ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      throw new AppError(
        "VALIDATION",
        "This password reset link is invalid or has expired. Please request a new one."
      );
    }

    const passwordHash = await hashPassword(body.password);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ]);

    await deleteAllUserSessions(record.userId);

    return NextResponse.json({
      ok: true,
      message: "Your password has been updated. Please log in with your new password.",
    });
  }
);
