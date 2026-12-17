import { NextResponse } from "next/server";
import { route } from "@/server/http";
import {
  enrollInCourse,
  unenrollFromCourse,
} from "@/server/services/enrollment.service";

export const POST = route<undefined, undefined, { slug: string }>(
  { auth: true },
  async ({ user, params }) => {
    const result = await enrollInCourse(user!.id, params.slug);
    return NextResponse.json(result, { status: 201 });
  }
);

export const DELETE = route<undefined, undefined, { slug: string }>(
  { auth: true },
  async ({ user, params }) => {
    await unenrollFromCourse(user!.id, params.slug);
    return NextResponse.json({ ok: true });
  }
);
