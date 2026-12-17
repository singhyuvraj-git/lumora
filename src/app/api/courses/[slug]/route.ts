import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { getSessionUser } from "@/server/auth/guards";
import { getCourseDetailBySlug } from "@/server/services/course.service";

export const GET = route<undefined, undefined, { slug: string }>(
  {},
  async ({ params }) => {
    const user = await getSessionUser();
    const detail = await getCourseDetailBySlug(params.slug, user?.id);
    return NextResponse.json(detail);
  }
);
