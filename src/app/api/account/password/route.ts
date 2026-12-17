import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { changePasswordSchema } from "@/lib/validation/auth";
import { changePassword } from "@/server/services/account.service";

export const POST = route(
  { auth: true, body: changePasswordSchema },
  async ({ user, body }) => {
    await changePassword(user!.id, body.currentPassword, body.newPassword);
    return NextResponse.json({ ok: true });
  }
);
