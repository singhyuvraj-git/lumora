import "server-only";
import type { Difficulty, Prisma, StudentCategory } from "@prisma/client";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";

export interface CourseListFilters {
  q?: string;
  level?: StudentCategory;
  category?: string;
  difficulty?: Difficulty;
  gradeOrYear?: number;
  duration?: "short" | "medium" | "long";
  sort?: "recommended" | "title" | "duration";
}

export async function listCategories() {
  return prisma.category.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: {
          courses: { where: { published: true } },
        },
      },
    },
  });
}

export async function listCourses(
  filters: CourseListFilters = {},
  userProfile?: {
    category: StudentCategory;
    schoolGrade: number | null;
    collegeYear: number | null;
    subjects: string[];
  } | null
) {
  const where: Prisma.CourseWhereInput = { published: true };

  if (filters.level) where.level = filters.level;
  if (filters.difficulty) where.difficulty = filters.difficulty;
  if (filters.category) {
    where.category = { slug: filters.category };
  }

  if (filters.duration === "short") {
    where.estimatedHours = { lt: 7 };
  } else if (filters.duration === "medium") {
    where.estimatedHours = { gte: 7, lte: 9 };
  } else if (filters.duration === "long") {
    where.estimatedHours = { gt: 9 };
  }

  if (filters.gradeOrYear) {
    const gy = filters.gradeOrYear;
    if (filters.level === "SCHOOL") {
      where.gradeMin = { lte: gy };
      where.gradeMax = { gte: gy };
    } else if (filters.level === "COLLEGE") {
      where.yearMin = { lte: gy };
      where.yearMax = { gte: gy };
    } else {
      where.OR = [
        { gradeMin: { lte: gy }, gradeMax: { gte: gy } },
        { yearMin: { lte: gy }, yearMax: { gte: gy } },
      ];
    }
  }

  if (filters.q?.trim()) {
    const q = filters.q.trim();
    const searchOr: Prisma.CourseWhereInput[] = [
      { title: { contains: q, mode: "insensitive" } },
      { subtitle: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { tags: { has: q.toLowerCase() } },
    ];
    if (where.OR) {
      where.AND = [{ OR: where.OR }, { OR: searchOr }];
      delete where.OR;
    } else {
      where.OR = searchOr;
    }
  }

  let orderBy: Prisma.CourseOrderByWithRelationInput = { createdAt: "asc" };
  if (filters.sort === "title") orderBy = { title: "asc" };
  else if (filters.sort === "duration") orderBy = { estimatedHours: "asc" };

  const courses = await prisma.course.findMany({
    where,
    orderBy,
    include: {
      category: true,
      _count: {
        select: { modules: true, topics: true, enrollments: true },
      },
    },
  });

  if (
    (!filters.sort || filters.sort === "recommended") &&
    userProfile
  ) {
    const lowerSubjects = userProfile.subjects.map((s) => s.toLowerCase());
    return [...courses].sort((a, b) => {
      const score = (c: (typeof courses)[number]) => {
        let s = 0;
        if (c.level === userProfile.category) s += 10;
        if (
          userProfile.category === "SCHOOL" &&
          userProfile.schoolGrade &&
          c.gradeMin &&
          c.gradeMax &&
          userProfile.schoolGrade >= c.gradeMin &&
          userProfile.schoolGrade <= c.gradeMax
        ) {
          s += 8;
        }
        if (
          userProfile.category === "COLLEGE" &&
          userProfile.collegeYear &&
          c.yearMin &&
          c.yearMax &&
          userProfile.collegeYear >= c.yearMin &&
          userProfile.collegeYear <= c.yearMax
        ) {
          s += 8;
        }
        const hay = `${c.title} ${c.category.name} ${c.tags.join(" ")}`.toLowerCase();
        for (const sub of lowerSubjects) {
          if (hay.includes(sub)) s += 5;
        }
        return s;
      };
      return score(b) - score(a);
    });
  }

  return courses;
}

export async function getCourseDetailBySlug(slug: string, userId?: string | null) {
  const course = await prisma.course.findUnique({
    where: { slug },
    include: {
      category: true,
      modules: {
        orderBy: { order: "asc" },
        include: {
          topics: {
            orderBy: { order: "asc" },
            include: {
              lessons: {
                orderBy: { order: "asc" },
                select: {
                  id: true,
                  title: true,
                  order: true,
                  estimatedMinutes: true,
                },
              },
              quiz: {
                select: { id: true, title: true },
              },
            },
          },
        },
      },
    },
  });

  if (!course || !course.published) {
    throw new AppError("NOT_FOUND", "Course not found.");
  }

  let enrollment = null;
  let completedLessonIds: string[] = [];

  if (userId) {
    enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId: course.id } },
    });

    const lessonIds = course.modules.flatMap((m) =>
      m.topics.flatMap((t) => t.lessons.map((l) => l.id))
    );
    if (lessonIds.length > 0) {
      const done = await prisma.lessonProgress.findMany({
        where: {
          userId,
          lessonId: { in: lessonIds },
          status: "COMPLETED",
        },
        select: { lessonId: true },
      });
      completedLessonIds = done.map((d) => d.lessonId);
    }
  }

  return {
    course,
    enrollment,
    completedLessonIds,
  };
}
