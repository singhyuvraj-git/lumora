import "server-only";
import type { GoalType } from "@prisma/client";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { getLocalDateString } from "@/lib/utils";

export async function listGoalsWithProgress(
  userId: string,
  timeZone = "Asia/Kolkata"
) {
  const goals = await prisma.learningGoal.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      course: { select: { id: true, slug: true, title: true } },
    },
  });

  // Compute last 7 days dates in user's timezone
  const last7Dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    last7Dates.push(getLocalDateString(timeZone, d));
  }

  const [activity7d, focus7d] = await Promise.all([
    prisma.activityDay.findMany({
      where: { userId, date: { in: last7Dates } },
    }),
    prisma.focusStat.findMany({
      where: { userId, date: { in: last7Dates } },
    }),
  ]);

  const lessonsThisWeek = activity7d.reduce(
    (sum, d) => sum + d.lessonsCompleted,
    0
  );
  const focusMinThisWeek = Math.round(
    focus7d.reduce((sum, d) => sum + d.focusSeconds, 0) / 60
  );

  const enriched = [];
  for (const g of goals) {
    let currentValue = 0;
    if (g.type === "LESSONS_PER_WEEK") {
      currentValue = lessonsThisWeek;
    } else if (g.type === "FOCUS_MINUTES_PER_WEEK") {
      currentValue = focusMinThisWeek;
    } else if (g.type === "COMPLETE_COURSE" && g.courseId) {
      const total = await prisma.lesson.count({
        where: { topic: { courseId: g.courseId } },
      });
      const done = await prisma.lessonProgress.count({
        where: {
          userId,
          status: "COMPLETED",
          lesson: { topic: { courseId: g.courseId } },
        },
      });
      currentValue = total > 0 ? Math.round((done / total) * 100) : 0;
    } else {
      currentValue = g.completedAt ? g.targetValue : 0;
    }

    const pct =
      g.targetValue > 0
        ? Math.min(100, Math.round((currentValue / g.targetValue) * 100))
        : 0;

    enriched.push({
      ...g,
      currentValue,
      progressPct: pct,
    });
  }

  return enriched;
}

export async function createLearningGoal(
  userId: string,
  input: {
    type: GoalType;
    title: string;
    targetValue: number;
    courseId?: string | null;
    dueDate?: string | null;
  }
) {
  return prisma.learningGoal.create({
    data: {
      userId,
      type: input.type,
      title: input.title.trim(),
      targetValue: input.targetValue,
      courseId: input.courseId || null,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
    },
  });
}

export async function toggleLearningGoalComplete(
  userId: string,
  goalId: string,
  completed: boolean
) {
  const goal = await prisma.learningGoal.findUnique({ where: { id: goalId } });
  if (!goal || goal.userId !== userId) {
    throw new AppError("NOT_FOUND", "Goal not found.");
  }
  return prisma.learningGoal.update({
    where: { id: goalId },
    data: { completedAt: completed ? new Date() : null },
  });
}

export async function deleteLearningGoal(userId: string, goalId: string) {
  const goal = await prisma.learningGoal.findUnique({ where: { id: goalId } });
  if (!goal || goal.userId !== userId) {
    throw new AppError("NOT_FOUND", "Goal not found.");
  }
  await prisma.learningGoal.delete({ where: { id: goalId } });
}
