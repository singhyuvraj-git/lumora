import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { route } from "@/server/http";
import {
  clearSessionCookie,
  deleteSessionByToken,
  SESSION_COOKIE_NAME,
} from "@/server/auth/session";

export const POST = route({}, async () => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await deleteSessionByToken(token).catch(() => {});
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
});
