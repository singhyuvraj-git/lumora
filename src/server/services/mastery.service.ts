import "server-only";
import { prisma } from "@/server/db";

export type MasteryLabel =
  | "Strong"
  | "Needs revision"
  | "In progress"
  | "Not started";

export interface MasteryCalculationInput {
  recentQuizPercentages: number[]; // newest first, up to 3 (0..100)
  completedLessons: number;
  totalLessons: number;
  doubtCount7d: number;
}

const RECENCY_WEIGHTS = [0.6, 0.25, 0.15];

export function computeTopicMastery(input: MasteryCalculationInput): {
  masteryScore: number;
  quizComponent: number;
  completion: number;
} {
  const attempts = input.recentQuizPercentages.slice(0, 3);
  let quizComponent = 0;

  if (attempts.length > 0) {
    let weightedSum = 0;
    let weightTotal = 0;
    for (let i = 0; i < attempts.length; i++) {
      const w = RECENCY_WEIGHTS[i] ?? 0.15;
      weightedSum += (Math.max(0, Math.min(100, attempts[i])) / 100) * w;
      weightTotal += w;
    }
    quizComponent = weightTotal > 0 ? weightedSum / weightTotal : 0;
  }

  const completion =
    input.totalLessons > 0
      ? Math.max(0, Math.min(1, input.completedLessons / input.totalLessons))
      : 0;

  const doubtPenalty = Math.min(0.15, Math.max(0, input.doubtCount7d) * 0.05);
  const raw = 0.7 * quizComponent + 0.3 * completion - doubtPenalty;
  const masteryScore = Math.max(0, Math.min(1, Number(raw.toFixed(4))));

  return { masteryScore, quizComponent, completion };
}

export function getMasteryLabel(params: {
  masteryScore: number;
  quizAttempts: number;
  lastQuizPct: number | null;
  completedLessons: number;
}): MasteryLabel {
  if (params.masteryScore >= 0.8 && params.quizAttempts >= 1) {
    return "Strong";
  }
  if (
    (params.masteryScore < 0.6 && params.quizAttempts >= 1) ||
    (params.lastQuizPct !== null && params.lastQuizPct < 60)
  ) {
    return "Needs revision";
  }
  if (params.completedLessons > 0 || params.quizAttempts > 0) {
    return "In progress";
  }
  return "Not started";
}

export async function recomputeTopicMastery(userId: string, topicId: string) {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [lessons, recentAttempts, doubtCount7d, confusedCount] =
    await Promise.all([
      prisma.lesson.findMany({
        where: { topicId },
        select: { id: true },
      }),
      prisma.quizAttempt.findMany({
        where: { userId, topicId },
        orderBy: { createdAt: "desc" },
        select: { percentage: true },
      }),
      prisma.learningEvent.count({
        where: {
          userId,
          topicId,
          type: "DOUBT_ASKED",
          createdAt: { gte: sevenDaysAgo },
        },
      }),
      prisma.learningEvent.count({
        where: {
          userId,
          topicId,
          type: "MARKED_CONFUSING",
        },
      }),
    ]);

  const lessonIds = lessons.map((l) => l.id);
  const completedLessons =
    lessonIds.length > 0
      ? await prisma.lessonProgress.count({
          where: {
            userId,
            lessonId: { in: lessonIds },
            status: "COMPLETED",
          },
        })
      : 0;

  const recentPcts = recentAttempts.map((a) => a.percentage);
  const lastQuizPct = recentPcts[0] ?? null;
  const avgQuizPct =
    recentPcts.length > 0
      ? Number(
          (recentPcts.reduce((acc, p) => acc + p, 0) / recentPcts.length).toFixed(1)
        )
      : null;

  const { masteryScore } = computeTopicMastery({
    recentQuizPercentages: recentPcts,
    completedLessons,
    totalLessons: lessons.length,
    doubtCount7d,
  });

  const record = await prisma.topicMastery.upsert({
    where: { userId_topicId: { userId, topicId } },
    update: {
      masteryScore,
      quizAttempts: recentAttempts.length,
      lastQuizPct,
      avgQuizPct,
      doubtCount7d,
      confusedCount,
      lastActivityAt: new Date(),
    },
    create: {
      userId,
      topicId,
      masteryScore,
      quizAttempts: recentAttempts.length,
      lastQuizPct,
      avgQuizPct,
      doubtCount7d,
      confusedCount,
      lastActivityAt: new Date(),
    },
  });

  return {
    ...record,
    label: getMasteryLabel({
      masteryScore: record.masteryScore,
      quizAttempts: record.quizAttempts,
      lastQuizPct: record.lastQuizPct,
      completedLessons,
    }),
  };
}
