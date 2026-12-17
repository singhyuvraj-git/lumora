import "server-only";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";

export async function enrollInCourse(userId: string, courseSlug: string) {
  const course = await prisma.course.findUnique({
    where: { slug: courseSlug },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: {
          topics: {
            orderBy: { order: "asc" },
            include: {
              lessons: {
                orderBy: { order: "asc" },
                select: { id: true },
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

  const firstLessonId =
    course.modules[0]?.topics[0]?.lessons[0]?.id ?? null;

  const enrollment = await prisma.enrollment.upsert({
    where: { userId_courseId: { userId, courseId: course.id } },
    update: {
      lastAccessedAt: new Date(),
    },
    create: {
      userId,
      courseId: course.id,
      lastLessonId: firstLessonId,
    },
  });

  return {
    enrollment,
    resumeLessonId: enrollment.lastLessonId ?? firstLessonId,
    courseSlug: course.slug,
  };
}

export async function unenrollFromCourse(userId: string, courseSlug: string) {
  const course = await prisma.course.findUnique({
    where: { slug: courseSlug },
    select: { id: true },
  });
  if (!course) {
    throw new AppError("NOT_FOUND", "Course not found.");
  }

  await prisma.enrollment.deleteMany({
    where: { userId, courseId: course.id },
  });
}

export async function getEnrolledCourses(userId: string) {
  const enrollments = await prisma.enrollment.findMany({
    where: { userId },
    orderBy: { lastAccessedAt: "desc" },
    include: {
      course: {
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
                    select: { id: true, title: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  const allLessonIds = enrollments.flatMap((e) =>
    e.course.modules.flatMap((m) =>
      m.topics.flatMap((t) => t.lessons.map((l) => l.id))
    )
  );

  const progressRows =
    allLessonIds.length > 0
      ? await prisma.lessonProgress.findMany({
          where: { userId, lessonId: { in: allLessonIds } },
          select: { lessonId: true, status: true, activeSeconds: true },
        })
      : [];

  const progressMap = new Map(progressRows.map((p) => [p.lessonId, p]));

  return enrollments.map((enr) => {
    const orderedLessons = enr.course.modules.flatMap((m) =>
      m.topics.flatMap((t) => t.lessons)
    );
    const totalLessons = orderedLessons.length;
    const completedLessons = orderedLessons.filter(
      (l) => progressMap.get(l.id)?.status === "COMPLETED"
    ).length;
    const totalSeconds = orderedLessons.reduce(
      (sum, l) => sum + (progressMap.get(l.id)?.activeSeconds ?? 0),
      0
    );
    const nextIncomplete = orderedLessons.find(
      (l) => progressMap.get(l.id)?.status !== "COMPLETED"
    );
    const resumeLessonId =
      enr.lastLessonId ?? nextIncomplete?.id ?? orderedLessons[0]?.id ?? null;

    return {
      id: enr.id,
      course: enr.course,
      lastAccessedAt: enr.lastAccessedAt,
      completedAt: enr.completedAt,
      totalLessons,
      completedLessons,
      progressPct:
        totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0,
      totalSeconds,
      resumeLessonId,
    };
  });
}
