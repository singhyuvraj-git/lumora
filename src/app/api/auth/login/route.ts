import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { loginSchema } from "@/lib/validation/auth";
import { verifyPassword } from "@/server/auth/password";
import { createSession, setSessionCookie } from "@/server/auth/session";

export const POST = route(
  {
    body: loginSchema,
    rateLimit: {
      name: "auth_login",
      limit: 10,
      windowSec: 900,
      by: "ip+email",
    },
  },
  async ({ req, body }) => {
    const user = await prisma.user.findUnique({
      where: { email: body.email },
      include: { profile: true },
    });

    if (!user) {
      throw new AppError(
        "ACCOUNT_NOT_FOUND",
        "We couldn't find an account with this email. You may need to create one."
      );
    }

    const ok = await verifyPassword(body.password, user.passwordHash);
    if (!ok) {
      throw new AppError(
        "INVALID_PASSWORD",
        "That password doesn't match. Try again or reset it."
      );
    }

    const { token, expiresAt } = await createSession(
      user.id,
      req.headers.get("user-agent")
    );
    await setSessionCookie(token, expiresAt);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        profile: user.profile,
      },
    });
  }
);
