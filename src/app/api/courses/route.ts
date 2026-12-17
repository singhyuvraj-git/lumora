import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { getSessionUser } from "@/server/auth/guards";
import { listCourses } from "@/server/services/course.service";

const coursesQuerySchema = z.object({
  q: z.string().optional(),
  level: z.enum(["SCHOOL", "COLLEGE"]).optional(),
  category: z.string().optional(),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
  gradeOrYear: z.coerce.number().int().min(1).max(12).optional(),
  duration: z.enum(["short", "medium", "long"]).optional(),
  sort: z.enum(["recommended", "title", "duration"]).optional(),
});

export const GET = route({ query: coursesQuerySchema }, async ({ query }) => {
  const user = await getSessionUser();
  const courses = await listCourses(query, user?.profile ?? null);
  return NextResponse.json({ courses });
});
