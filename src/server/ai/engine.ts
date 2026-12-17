import "server-only";
import type { LearningMode, StudentCategory } from "@prisma/client";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { checkRateLimit } from "@/server/auth/rate-limit";
import { getMasteryLabel } from "@/server/services/mastery.service";

export interface LearnerContext {
  userId: string;
  studentName: string;
  category: StudentCategory;
  levelDescription: string;
  boardOrProgram: string | null;
  subjects: string[];
  objective: string;
  mode: LearningMode;
  priorKnowledge: string | null;
  courseTitle: string | null;
  topicTitle: string | null;
  topicKeyTerms: string[];
  lessonTitle: string | null;
  lessonExcerpt: string | null;
  masteryLabel: string | null;
  recentStruggles: string[];
  studyRequestSummary: string | null;
}

export async function enforceAIQuota(
  userId: string,
  action: "generate" | "message"
) {
  const dailyLimit = Math.max(
    1,
    Number(process.env.AI_DAILY_LIMIT_PER_USER || "100")
  );

  try {
    await checkRateLimit({
      key: `ai_daily:${userId}`,
      limit: dailyLimit,
      windowSec: 86_400,
    });
  } catch (err) {
    if (err instanceof AppError && err.code === "RATE_LIMITED") {
      throw new AppError(
        "AI_DAILY_LIMIT",
        `You have reached your daily limit of ${dailyLimit} AI requests. Your quota resets within 24 hours.`,
        { retryAfter: err.retryAfter }
      );
    }
    throw err;
  }

  await checkRateLimit({
    key: `ai_${action}_hourly:${userId}`,
    limit: action === "generate" ? 20 : 60,
    windowSec: 3600,
  });
}

export async function buildLearnerContext(
  userId: string,
  refs?: {
    courseId?: string | null;
    topicId?: string | null;
    lessonId?: string | null;
    studyRequestId?: string | null;
    modeOverride?: LearningMode | null;
  }
): Promise<LearnerContext> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });

  if (!user || !user.profile) {
    throw new AppError("NOT_FOUND", "Student profile not found.");
  }

  const p = user.profile;
  const mode = refs?.modeOverride ?? p.learningMode;
  const levelDescription =
    p.category === "SCHOOL"
      ? `School student — Class ${p.schoolGrade ?? "unspecified"}`
      : `College student — Year ${p.collegeYear ?? "unspecified"}${
          p.semester ? `, Semester ${p.semester}` : ""
        }`;

  const boardOrProgram =
    p.category === "SCHOOL"
      ? p.board
      : [p.program, p.institution].filter(Boolean).join(" · ") || null;

  let courseTitle: string | null = null;
  let topicTitle: string | null = null;
  let topicKeyTerms: string[] = [];
  let lessonTitle: string | null = null;
  let lessonExcerpt: string | null = null;
  let resolvedTopicId = refs?.topicId ?? null;
  let resolvedCourseId = refs?.courseId ?? null;
  let studyRequestSummary: string | null = null;

  if (refs?.studyRequestId) {
    const sr = await prisma.studyRequest.findFirst({
      where: { id: refs.studyRequestId, userId },
    });
    if (sr) {
      resolvedTopicId = resolvedTopicId ?? sr.topicId;
      resolvedCourseId = resolvedCourseId ?? sr.courseId;
      studyRequestSummary = JSON.stringify({
        query: sr.rawQuery,
        analysis: sr.analysis,
        answers: sr.answers,
      });
    }
  }

  if (refs?.lessonId) {
    const lesson = await prisma.lesson.findUnique({
      where: { id: refs.lessonId },
      include: {
        topic: {
          include: { course: { select: { id: true, title: true } } },
        },
      },
    });
    if (lesson) {
      lessonTitle = lesson.title;
      lessonExcerpt = lesson.contentMarkdown.slice(0, 6000);
      topicTitle = lesson.topic.title;
      topicKeyTerms = lesson.topic.keyTerms;
      courseTitle = lesson.topic.course.title;
      resolvedTopicId = lesson.topic.id;
      resolvedCourseId = lesson.topic.course.id;
    }
  } else if (resolvedTopicId) {
    const topic = await prisma.topic.findUnique({
      where: { id: resolvedTopicId },
      include: {
        course: { select: { id: true, title: true } },
        lessons: { orderBy: { order: "asc" }, take: 1 },
      },
    });
    if (topic) {
      topicTitle = topic.title;
      topicKeyTerms = topic.keyTerms;
      courseTitle = topic.course.title;
      resolvedCourseId = topic.course.id;
      if (topic.lessons[0]) {
        lessonTitle = topic.lessons[0].title;
        lessonExcerpt = topic.lessons[0].contentMarkdown.slice(0, 6000);
      }
    }
  } else if (resolvedCourseId) {
    const course = await prisma.course.findUnique({
      where: { id: resolvedCourseId },
      select: { title: true },
    });
    courseTitle = course?.title ?? null;
  }

  let masteryLabel: string | null = null;
  if (resolvedTopicId) {
    const tm = await prisma.topicMastery.findUnique({
      where: { userId_topicId: { userId, topicId: resolvedTopicId } },
    });
    if (tm) {
      masteryLabel = getMasteryLabel({
        masteryScore: tm.masteryScore,
        quizAttempts: tm.quizAttempts,
        lastQuizPct: tm.lastQuizPct,
        completedLessons: 1,
      });
    }
  }

  const weakMasteries = await prisma.topicMastery.findMany({
    where: {
      userId,
      OR: [{ masteryScore: { lt: 0.6 } }, { doubtCount7d: { gte: 2 } }],
    },
    orderBy: { lastActivityAt: "desc" },
    take: 4,
    include: { topic: { select: { title: true } } },
  });

  const recentStruggles = weakMasteries.map(
    (m) =>
      `${m.topic.title} (last quiz: ${
        m.lastQuizPct !== null ? `${m.lastQuizPct}%` : "not taken"
      }, recent doubts: ${m.doubtCount7d})`
  );

  return {
    userId,
    studentName: user.name,
    category: p.category,
    levelDescription,
    boardOrProgram,
    subjects: p.subjects,
    objective: p.objective,
    mode,
    priorKnowledge: p.priorKnowledge,
    courseTitle,
    topicTitle,
    topicKeyTerms,
    lessonTitle,
    lessonExcerpt,
    masteryLabel,
    recentStruggles,
    studyRequestSummary,
  };
}
