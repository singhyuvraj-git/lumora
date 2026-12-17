import "server-only";
import type { RecStatus, RecType, StudentCategory } from "@prisma/client";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { getMasteryLabel } from "./mastery.service";
import { getFocusInsightsForUser, type FocusInsight } from "./focus.service";

export interface CandidateRecommendation {
  type: RecType;
  title: string;
  reason: string;
  actionUrl: string;
  priority: number;
  dedupeKey: string;
  courseId?: string | null;
  topicId?: string | null;
  lessonId?: string | null;
}

export interface RecommendationEngineInput {
  nowMs?: number;
  inProgressLesson?: {
    lessonId: string;
    lessonTitle: string;
    courseId: string;
    courseSlug: string;
    activeSeconds: number;
    scrollFraction: number;
  } | null;
  topics: {
    topicId: string;
    topicTitle: string;
    courseId: string;
    courseSlug: string;
    firstLessonId: string | null;
    estimatedMinutes: number;
    activeSeconds: number;
    completedLessons: number;
    totalLessons: number;
    masteryScore: number;
    quizAttempts: number;
    lastQuizPct: number | null;
    avgQuizPct: number | null;
    doubtCount7d: number;
    confusedCount: number;
    lastActivityAtMs: number | null;
  }[];
  hasEnrollments: boolean;
  suggestedCourses: {
    courseId: string;
    slug: string;
    title: string;
    levelLabel: string;
    matchedSubject: string;
  }[];
  topFocusInsight?: FocusInsight | null;
}

export function deriveRecommendations(
  input: RecommendationEngineInput
): CandidateRecommendation[] {
  const nowMs = input.nowMs ?? Date.now();
  const candidates: CandidateRecommendation[] = [];

  // 1. Resume in-progress lesson
  if (input.inProgressLesson) {
    const l = input.inProgressLesson;
    const mins = Math.max(1, Math.round(l.activeSeconds / 60));
    const scrollPct = Math.round(l.scrollFraction * 100);
    candidates.push({
      type: "RESUME_LESSON",
      title: `Resume: ${l.lessonTitle}`,
      reason: `You studied ${mins} min on this lesson (${scrollPct}% read) — pick up right where you stopped.`,
      actionUrl: `/learn/${l.courseSlug}/${l.lessonId}`,
      priority: 100,
      dedupeKey: `resume:${l.lessonId}`,
      courseId: l.courseId,
      lessonId: l.lessonId,
    });
  }

  for (let i = 0; i < input.topics.length; i++) {
    const t = input.topics[i];
    const label = getMasteryLabel({
      masteryScore: t.masteryScore,
      quizAttempts: t.quizAttempts,
      lastQuizPct: t.lastQuizPct,
      completedLessons: t.completedLessons,
    });

    // 2. Needs revision -> REVISION + PRACTICE + VIDEO
    if (label === "Needs revision") {
      const pctText =
        t.lastQuizPct !== null ? `${Math.round(t.lastQuizPct)}%` : "low score";
      const reasonBase = `Your last quiz on ${t.topicTitle} scored ${pctText} (${t.quizAttempts} ${
        t.quizAttempts === 1 ? "attempt" : "attempts"
      }).`;

      candidates.push({
        type: "REVISION",
        title: `Revise ${t.topicTitle}`,
        reason: reasonBase,
        actionUrl: t.firstLessonId
          ? `/learn/${t.courseSlug}/${t.firstLessonId}`
          : `/study?topic=${encodeURIComponent(t.topicTitle)}`,
        priority: 92,
        dedupeKey: `revision:${t.topicId}`,
        courseId: t.courseId,
        topicId: t.topicId,
        lessonId: t.firstLessonId,
      });

      candidates.push({
        type: "PRACTICE",
        title: `Extra practice on ${t.topicTitle}`,
        reason: `${reasonBase} Work through guided practice questions with hints.`,
        actionUrl: `/study?topic=${encodeURIComponent(t.topicTitle)}`,
        priority: 84,
        dedupeKey: `practice:${t.topicId}`,
        courseId: t.courseId,
        topicId: t.topicId,
      });

      candidates.push({
        type: "VIDEO",
        title: `Watch a lecture on ${t.topicTitle}`,
        reason: `${reasonBase} A visual walkthrough can clarify the tricky steps.`,
        actionUrl: `/resources?topic=${encodeURIComponent(t.topicTitle)}`,
        priority: 78,
        dedupeKey: `video:${t.topicId}`,
        courseId: t.courseId,
        topicId: t.topicId,
      });
    }

    // 3. Struggling signals: >=3 doubts in 7d, marked confusing, or activeSeconds > 2x estimate and incomplete
    const overTimeIncomplete =
      t.completedLessons < t.totalLessons &&
      t.estimatedMinutes > 0 &&
      t.activeSeconds > 2 * t.estimatedMinutes * 60;

    if (t.doubtCount7d >= 3 || t.confusedCount >= 1 || overTimeIncomplete) {
      let struggleReason = "";
      if (t.doubtCount7d >= 3) {
        struggleReason = `You asked ${t.doubtCount7d} inline doubts on ${t.topicTitle} in the last 7 days.`;
      } else if (t.confusedCount >= 1) {
        struggleReason = `You marked ${t.topicTitle} as confusing (${t.confusedCount}x).`;
      } else {
        struggleReason = `You spent ${Math.round(
          t.activeSeconds / 60
        )} min on ${t.topicTitle} (estimated ${t.estimatedMinutes} min) without completing it yet.`;
      }

      candidates.push({
        type: "SIMPLER_EXPLANATION",
        title: `Simpler explanation: ${t.topicTitle}`,
        reason: struggleReason,
        actionUrl: `/study?topic=${encodeURIComponent(t.topicTitle)}`,
        priority: 89,
        dedupeKey: `simpler:${t.topicId}`,
        courseId: t.courseId,
        topicId: t.topicId,
      });

      candidates.push({
        type: "DIAGRAM",
        title: `Visual diagram for ${t.topicTitle}`,
        reason: `${struggleReason} See the concept as a step-by-step flowchart.`,
        actionUrl: `/study?topic=${encodeURIComponent(
          `Visual diagram of ${t.topicTitle}`
        )}`,
        priority: 79,
        dedupeKey: `diagram:${t.topicId}`,
        courseId: t.courseId,
        topicId: t.topicId,
      });
    }

    // 4. Completed all lessons of topic, 0 quiz attempts -> TAKE_QUIZ
    if (
      t.totalLessons > 0 &&
      t.completedLessons >= t.totalLessons &&
      t.quizAttempts === 0
    ) {
      candidates.push({
        type: "TAKE_QUIZ",
        title: `Take quiz: ${t.topicTitle}`,
        reason: `You completed ${t.completedLessons}/${t.totalLessons} lessons in ${t.topicTitle} but haven't tested your recall yet.`,
        actionUrl: `/learn/${t.courseSlug}/quiz/${t.topicId}`,
        priority: 86,
        dedupeKey: `quiz:${t.topicId}`,
        courseId: t.courseId,
        topicId: t.topicId,
      });
    }

    // 5. Last quiz >= 80% -> NEXT_TOPIC in same course
    if (t.lastQuizPct !== null && t.lastQuizPct >= 80) {
      const nextTopic = input.topics.find(
        (nt, idx) =>
          idx > i &&
          nt.courseId === t.courseId &&
          nt.completedLessons < nt.totalLessons
      );
      if (nextTopic && nextTopic.firstLessonId) {
        candidates.push({
          type: "NEXT_TOPIC",
          title: `Advance to ${nextTopic.topicTitle}`,
          reason: `You scored ${Math.round(t.lastQuizPct)}% on ${
            t.topicTitle
          } — ready to progress to the next topic.`,
          actionUrl: `/learn/${nextTopic.courseSlug}/${nextTopic.firstLessonId}`,
          priority: 76,
          dedupeKey: `next:${nextTopic.topicId}`,
          courseId: nextTopic.courseId,
          topicId: nextTopic.topicId,
          lessonId: nextTopic.firstLessonId,
        });
      }
    }

    // 6. Strong topic inactive for >= 14 days -> REVIEW
    if (
      label === "Strong" &&
      t.lastActivityAtMs !== null &&
      nowMs - t.lastActivityAtMs >= 14 * 24 * 60 * 60 * 1000
    ) {
      const days = Math.floor(
        (nowMs - t.lastActivityAtMs) / (24 * 60 * 60 * 1000)
      );
      candidates.push({
        type: "REVIEW",
        title: `Spaced review: ${t.topicTitle}`,
        reason: `Last practised ${days} days ago (quiz avg ${Math.round(
          t.avgQuizPct ?? 85
        )}%). A quick review locks it in.`,
        actionUrl: `/learn/${t.courseSlug}/quiz/${t.topicId}`,
        priority: 65,
        dedupeKey: `review:${t.topicId}`,
        courseId: t.courseId,
        topicId: t.topicId,
      });
    }
  }

  // 7. No enrollments -> suggest profile-matched courses
  if (!input.hasEnrollments) {
    for (const c of input.suggestedCourses.slice(0, 3)) {
      candidates.push({
        type: "COURSE",
        title: `Start ${c.title}`,
        reason: `Matches your ${c.levelLabel} profile and interest in ${c.matchedSubject} — 100% free.`,
        actionUrl: `/courses/${c.slug}`,
        priority: 72,
        dedupeKey: `course:${c.courseId}`,
        courseId: c.courseId,
      });
    }
  }

  // 8. Top Focus Insight -> FOCUS_TIP
  if (input.topFocusInsight) {
    candidates.push({
      type: "FOCUS_TIP",
      title: input.topFocusInsight.title,
      reason: input.topFocusInsight.evidence,
      actionUrl: "/focus",
      priority: 60,
      dedupeKey: `focus:${input.topFocusInsight.id}`,
    });
  }

  // Deduplicate by dedupeKey, sort by priority desc, cap at 8
  const seen = new Set<string>();
  return candidates
    .filter((c) => {
      if (seen.has(c.dedupeKey)) return false;
      seen.add(c.dedupeKey);
      return true;
    })
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 8);
}

export async function refreshRecommendations(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
  if (!user) return [];

  const enrollments = await prisma.enrollment.findMany({
    where: { userId },
    include: {
      course: {
        include: {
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
                      estimatedMinutes: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  const [lessonProgressRows, masteryRows, focusInsights] = await Promise.all([
    prisma.lessonProgress.findMany({
      where: { userId },
      orderBy: { lastAccessedAt: "desc" },
      include: {
        lesson: {
          include: {
            topic: { include: { course: { select: { id: true, slug: true } } } },
          },
        },
      },
    }),
    prisma.topicMastery.findMany({
      where: { userId },
    }),
    getFocusInsightsForUser(userId),
  ]);

  const progressByLesson = new Map(
    lessonProgressRows.map((p) => [p.lessonId, p])
  );
  const masteryByTopic = new Map(masteryRows.map((m) => [m.topicId, m]));

  const mostRecentInProgress = lessonProgressRows.find(
    (p) => p.status === "IN_PROGRESS"
  );

  const topicsInput: RecommendationEngineInput["topics"] = [];
  for (const enr of enrollments) {
    for (const mod of enr.course.modules) {
      for (const t of mod.topics) {
        const tm = masteryByTopic.get(t.id);
        const completedLessons = t.lessons.filter(
          (l) => progressByLesson.get(l.id)?.status === "COMPLETED"
        ).length;
        const activeSeconds = t.lessons.reduce(
          (acc, l) => acc + (progressByLesson.get(l.id)?.activeSeconds ?? 0),
          0
        );
        const estimatedMinutes = t.lessons.reduce(
          (acc, l) => acc + l.estimatedMinutes,
          0
        );
        topicsInput.push({
          topicId: t.id,
          topicTitle: t.title,
          courseId: enr.course.id,
          courseSlug: enr.course.slug,
          firstLessonId: t.lessons[0]?.id ?? null,
          estimatedMinutes,
          activeSeconds,
          completedLessons,
          totalLessons: t.lessons.length,
          masteryScore: tm?.masteryScore ?? 0,
          quizAttempts: tm?.quizAttempts ?? 0,
          lastQuizPct: tm?.lastQuizPct ?? null,
          avgQuizPct: tm?.avgQuizPct ?? null,
          doubtCount7d: tm?.doubtCount7d ?? 0,
          confusedCount: tm?.confusedCount ?? 0,
          lastActivityAtMs: tm?.lastActivityAt.getTime() ?? null,
        });
      }
    }
  }

  let suggestedCourses: RecommendationEngineInput["suggestedCourses"] = [];
  if (enrollments.length === 0) {
    const cat: StudentCategory = user.profile?.category ?? "COLLEGE";
    const courses = await prisma.course.findMany({
      where: { published: true, level: cat },
      include: { category: true },
      take: 3,
    });
    suggestedCourses = courses.map((c) => ({
      courseId: c.id,
      slug: c.slug,
      title: c.title,
      levelLabel: c.levelLabel,
      matchedSubject: user.profile?.subjects?.[0] ?? c.category.name,
    }));
  }

  const derived = deriveRecommendations({
    inProgressLesson: mostRecentInProgress
      ? {
          lessonId: mostRecentInProgress.lessonId,
          lessonTitle: mostRecentInProgress.lesson.title,
          courseId: mostRecentInProgress.lesson.topic.course.id,
          courseSlug: mostRecentInProgress.lesson.topic.course.slug,
          activeSeconds: mostRecentInProgress.activeSeconds,
          scrollFraction: mostRecentInProgress.scrollFraction,
        }
      : null,
    topics: topicsInput,
    hasEnrollments: enrollments.length > 0,
    suggestedCourses,
    topFocusInsight: focusInsights.insights[0] ?? null,
  });

  const now = new Date();
  const existingRecs = await prisma.recommendation.findMany({
    where: { userId },
  });
  const existingByDedupe = new Map(existingRecs.map((r) => [r.dedupeKey, r]));
  const activeKeys = new Set(derived.map((d) => d.dedupeKey));

  // Mark stale ACTIVE items not in derived as DONE
  const staleIds = existingRecs
    .filter((r) => r.status === "ACTIVE" && !activeKeys.has(r.dedupeKey))
    .map((r) => r.id);
  if (staleIds.length > 0) {
    await prisma.recommendation.updateMany({
      where: { id: { in: staleIds } },
      data: { status: "DONE" },
    });
  }

  for (const cand of derived) {
    const prev = existingByDedupe.get(cand.dedupeKey);
    const stillDismissed =
      prev?.status === "DISMISSED" &&
      prev.dismissedUntil &&
      prev.dismissedUntil.getTime() > now.getTime();

    await prisma.recommendation.upsert({
      where: {
        userId_dedupeKey: { userId, dedupeKey: cand.dedupeKey },
      },
      update: {
        type: cand.type,
        title: cand.title,
        reason: cand.reason,
        actionUrl: cand.actionUrl,
        priority: cand.priority,
        courseId: cand.courseId ?? null,
        topicId: cand.topicId ?? null,
        lessonId: cand.lessonId ?? null,
        status: stillDismissed ? "DISMISSED" : "ACTIVE",
      },
      create: {
        userId,
        type: cand.type,
        title: cand.title,
        reason: cand.reason,
        actionUrl: cand.actionUrl,
        priority: cand.priority,
        courseId: cand.courseId ?? null,
        topicId: cand.topicId ?? null,
        lessonId: cand.lessonId ?? null,
        status: "ACTIVE",
        dedupeKey: cand.dedupeKey,
      },
    });
  }

  return prisma.recommendation.findMany({
    where: { userId, status: "ACTIVE" },
    orderBy: { priority: "desc" },
    take: 8,
  });
}

export async function getRecommendationsForUser(
  userId: string,
  forceRefresh = false
) {
  const latest = await prisma.recommendation.findFirst({
    where: { userId },
    orderBy: { updatedAt: "desc" },
  });

  const stale =
    !latest || Date.now() - latest.updatedAt.getTime() > 10 * 60 * 1000;
  if (forceRefresh || stale) {
    return refreshRecommendations(userId);
  }

  return prisma.recommendation.findMany({
    where: { userId, status: "ACTIVE" },
    orderBy: { priority: "desc" },
    take: 8,
  });
}

export async function updateRecommendationForOwner(
  userId: string,
  recId: string,
  status: RecStatus
) {
  const rec = await prisma.recommendation.findUnique({
    where: { id: recId },
  });
  if (!rec || rec.userId !== userId) {
    throw new AppError("NOT_FOUND", "Recommendation not found.");
  }

  return prisma.recommendation.update({
    where: { id: recId },
    data: {
      status,
      dismissedUntil:
        status === "DISMISSED"
          ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
          : null,
    },
  });
}
