import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { prisma } from "@/server/db";
import { forgotPasswordSchema } from "@/lib/validation/auth";
import { generateToken, hashToken } from "@/server/auth/session";
import {
  isSmtpConfigured,
  sendPasswordResetEmail,
} from "@/server/services/mail.service";
import { AppError } from "@/server/errors";

export const POST = route(
  {
    body: forgotPasswordSchema,
    rateLimit: { name: "auth_forgot", limit: 5, windowSec: 3600, by: "ip" },
  },
  async ({ body }) => {
    // In production without SMTP, fail honestly before doing work
    if (!isSmtpConfigured() && process.env.NODE_ENV === "production") {
      throw new AppError(
        "EMAIL_NOT_CONFIGURED",
        "Password reset emails are not configured on this server yet."
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: body.email },
      select: { id: true, email: true, name: true },
    });

    let deliveredVia: "smtp" | "console" = isSmtpConfigured() ? "smtp" : "console";

    if (user) {
      const rawToken = generateToken();
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await prisma.passwordResetToken.create({
        data: {
          tokenHash,
          userId: user.id,
          expiresAt,
        },
      });

      const fallbackVercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : null;
      const appUrl = (
        process.env.APP_URL ||
        fallbackVercelUrl ||
        "http://localhost:3000"
      ).replace(/\/$/, "");
      const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

      const res = await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl,
      });
      deliveredVia = res.deliveredVia;
    }

    return NextResponse.json({
      ok: true,
      deliveredVia,
      message:
        deliveredVia === "console"
          ? "SMTP is not configured in local development. If an account exists for that email, the reset link was printed to the server console."
          : "If an account exists for that email, a password reset link was sent.",
    });
  }
);
