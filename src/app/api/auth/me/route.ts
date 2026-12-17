import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { getSessionUser } from "@/server/auth/guards";

export const GET = route({}, async () => {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      profile: user.profile,
    },
  });
});
