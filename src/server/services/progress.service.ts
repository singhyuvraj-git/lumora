import "server-only";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { getLocalDateString } from "@/lib/utils";
import { recomputeTopicMastery } from "./mastery.service";
import { refreshRecommendations } from "./recommendation.service";

export interface LessonProgressInput {
  action: "open" | "heartbeat" | "complete";
  activeSecondsDelta: number;
  pausesDelta: number;
  scrollFraction: number;
}

export async function getLessonForLearner(
  userId: string,
  courseSlug: string,
  lessonId: string
) {
  const course = await prisma.course.findUnique({
    where: { slug: courseSlug },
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

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId: course.id } },
  });

  if (!enrollment) {
    return {
      enrolled: false as const,
      course: {
        id: course.id,
        slug: course.slug,
        title: course.title,
        subtitle: course.subtitle,
        levelLabel: course.levelLabel,
        isSample: course.isSample,
      },
    };
  }

  const lesson = await prisma.lesson.findFirst({
    where: {
      id: lessonId,
      topic: { courseId: course.id },
    },
    include: {
      topic: {
        include: {
          module: true,
          quiz: { select: { id: true, title: true } },
        },
      },
    },
  });

  if (!lesson) {
    throw new AppError("NOT_FOUND", "Lesson not found in this course.");
  }

  const allLessonIds = course.modules.flatMap((m) =>
    m.topics.flatMap((t) => t.lessons.map((l) => l.id))
  );

  const progressRows = await prisma.lessonProgress.findMany({
    where: { userId, lessonId: { in: allLessonIds } },
  });

  const progressByLesson = new Map(progressRows.map((p) => [p.lessonId, p]));
  const currentProgress = progressByLesson.get(lesson.id) ?? null;

  const flatLessons = course.modules.flatMap((m) =>
    m.topics.flatMap((t) =>
      t.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        topicId: t.id,
        topicTitle: t.title,
      }))
    )
  );
  const idx = flatLessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = idx > 0 ? flatLessons[idx - 1] : null;
  const nextLesson =
    idx >= 0 && idx < flatLessons.length - 1 ? flatLessons[idx + 1] : null;

  return {
    enrolled: true as const,
    course,
    lesson,
    currentProgress,
    completedLessonIds: progressRows
      .filter((p) => p.status === "COMPLETED")
      .map((p) => p.lessonId),
    prevLesson,
    nextLesson,
  };
}

export async function recordLessonProgress(
  userId: string,
  lessonId: string,
  input: LessonProgressInput,
  timeZone = "Asia/Kolkata"
) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: {
      topic: { select: { id: true, courseId: true } },
    },
  });

  if (!lesson) {
    throw new AppError("NOT_FOUND", "Lesson not found.");
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: {
      userId_courseId: { userId, courseId: lesson.topic.courseId },
    },
  });

  if (!enrollment) {
    throw new AppError(
      "NOT_ENROLLED",
      "Please enroll in this course before tracking lesson progress."
    );
  }

  const now = new Date();
  const existing = await prisma.lessonProgress.findUnique({
    where: { userId_lessonId: { userId, lessonId } },
  });

  let clampedSeconds = 0;
  if (input.action !== "open" && input.activeSecondsDelta > 0) {
    const sinceLast = existing
      ? Math.max(
          0,
          Math.floor((now.getTime() - existing.lastAccessedAt.getTime()) / 1000)
        )
      : 60;
    clampedSeconds = Math.max(
      0,
      Math.min(60, Math.round(input.activeSecondsDelta), sinceLast + 5)
    );
  }

  const clampedPauses = Math.max(0, Math.min(20, Math.round(input.pausesDelta)));
  const clampedScroll = Math.max(0, Math.min(1, input.scrollFraction));

  const wasCompleted = existing?.status === "COMPLETED";
  const nextStatus =
    wasCompleted || input.action === "complete"
      ? "COMPLETED"
      : "IN_PROGRESS";
  const newlyCompleted = !wasCompleted && nextStatus === "COMPLETED";

  const progress = await prisma.lessonProgress.upsert({
    where: { userId_lessonId: { userId, lessonId } },
    update: {
      status:
        input.action === "complete"
          ? "COMPLETED"
          : existing?.status === "NOT_STARTED"
          ? "IN_PROGRESS"
          : undefined,
      activeSeconds: { increment: clampedSeconds },
      pauseCount: { increment: clampedPauses },
      visitCount: input.action === "open" ? { increment: 1 } : undefined,
      scrollFraction:
        input.action === "open" ? undefined : clampedScroll,
      startedAt: existing?.startedAt ?? now,
      completedAt: newlyCompleted ? now : existing?.completedAt,
      lastAccessedAt: now,
    },
    create: {
      userId,
      lessonId,
      status: nextStatus,
      activeSeconds: clampedSeconds,
      pauseCount: clampedPauses,
      visitCount: input.action === "open" ? 1 : 0,
      scrollFraction: clampedScroll,
      startedAt: now,
      completedAt: newlyCompleted ? now : null,
      lastAccessedAt: now,
    },
  });

  const localDate = getLocalDateString(timeZone, now);
  if (clampedSeconds > 0 || newlyCompleted) {
    await prisma.activityDay.upsert({
      where: { userId_date: { userId, date: localDate } },
      update: {
        lessonSeconds: { increment: clampedSeconds },
        lessonsCompleted: newlyCompleted ? { increment: 1 } : undefined,
      },
      create: {
        userId,
        date: localDate,
        lessonSeconds: clampedSeconds,
        lessonsCompleted: newlyCompleted ? 1 : 0,
      },
    });
  }

  await prisma.enrollment.update({
    where: { id: enrollment.id },
    data: {
      lastLessonId: lessonId,
      lastAccessedAt: now,
    },
  });

  if (input.action === "open") {
    await prisma.learningEvent.create({
      data: {
        userId,
        type: "LESSON_OPEN",
        courseId: lesson.topic.courseId,
        topicId: lesson.topic.id,
        lessonId,
      },
    });
  } else if (newlyCompleted) {
    await prisma.learningEvent.create({
      data: {
        userId,
        type: "LESSON_COMPLETE",
        courseId: lesson.topic.courseId,
        topicId: lesson.topic.id,
        lessonId,
      },
    });

    // Check if every lesson in the course is now completed
    const totalCourseLessons = await prisma.lesson.count({
      where: { topic: { courseId: lesson.topic.courseId } },
    });
    const completedCourseLessons = await prisma.lessonProgress.count({
      where: {
        userId,
        status: "COMPLETED",
        lesson: { topic: { courseId: lesson.topic.courseId } },
      },
    });
    if (
      totalCourseLessons > 0 &&
      completedCourseLessons >= totalCourseLessons &&
      !enrollment.completedAt
    ) {
      await prisma.enrollment.update({
        where: { id: enrollment.id },
        data: { completedAt: now },
      });
    }
  }

  let mastery = null;
  if (input.action === "complete") {
    mastery = await recomputeTopicMastery(userId, lesson.topic.id);
    await refreshRecommendations(userId).catch(() => {});
  }

  return { progress, newlyCompleted, mastery };
}
