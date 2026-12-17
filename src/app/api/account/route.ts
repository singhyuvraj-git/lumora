import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { deleteAccountSchema } from "@/lib/validation/auth";
import { deleteAccount } from "@/server/services/account.service";
import { clearSessionCookie } from "@/server/auth/session";

export const DELETE = route(
  { auth: true, body: deleteAccountSchema },
  async ({ user, body }) => {
    await deleteAccount(user!.id, body.password);
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  }
);
