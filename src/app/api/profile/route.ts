import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { profileUpdateSchema } from "@/lib/validation/auth";
import { getProfile, updateProfile } from "@/server/services/profile.service";

export const GET = route({ auth: true }, async ({ user }) => {
  const data = await getProfile(user!.id);
  return NextResponse.json({ profile: data });
});

export const PATCH = route(
  { auth: true, body: profileUpdateSchema },
  async ({ user, body }) => {
    const updated = await updateProfile(user!.id, body);
    return NextResponse.json({ profile: updated });
  }
);
