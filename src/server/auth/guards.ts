import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionFromCookie } from "./session";
import { safeNext } from "@/lib/utils";

export const getSessionUser = cache(async () => {
  const result = await getSessionFromCookie();
  if (!result) return null;
  return result.user;
});

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;

export async function requireUser(explicitNext?: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    const hdrs = await headers();
    const rawPath = explicitNext ?? hdrs.get("x-pathname") ?? "/dashboard";
    const next = safeNext(rawPath, "/dashboard");
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser("/admin");
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }
  return user;
}
