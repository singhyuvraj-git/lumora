import "server-only";
import nodemailer from "nodemailer";
import { AppError } from "@/server/errors";

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  resetUrl: string;
}): Promise<{ deliveredVia: "smtp" | "console" }> {
  if (!isSmtpConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new AppError(
        "EMAIL_NOT_CONFIGURED",
        "Email delivery is not configured on this server yet. Please contact the site administrator."
      );
    }
    console.log(
      `\n[Lumora Dev Email] Password reset link for ${params.to} (${params.name}):\n${params.resetUrl}\n`
    );
    return { deliveredVia: "console" };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || "587"),
    secure: Number(process.env.SMTP_PORT || "587") === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || "Lumora <no-reply@lumora.local>",
    to: params.to,
    subject: "Reset your Lumora password",
    text: `Hi ${params.name},\n\nWe received a request to reset your Lumora password. Open the link below within 1 hour to choose a new password:\n\n${params.resetUrl}\n\nIf you didn't request this, you can safely ignore this message.\n\n— Lumora`,
  });

  return { deliveredVia: "smtp" };
}
