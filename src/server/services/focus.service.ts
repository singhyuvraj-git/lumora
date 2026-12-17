import "server-only";
import type { SessionKind, SessionStatus } from "@prisma/client";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { getLocalDateString } from "@/lib/utils";

export interface FocusSessionSample {
  focusMinutes: number;
  status: SessionStatus;
  pauseCount: number;
  tabLeaveCount: number;
  focusRating: number | null;
  goalAchieved: boolean | null;
}

export interface LessonPauseSample {
  pauseCount: number;
  visitCount: number;
}

export interface FocusInsight {
  id: string;
  title: string;
  suggestion: string;
  evidence: string;
}

export const FOCUS_DISCLAIMER =
  "These are study-habit suggestions, not a medical assessment.";

export function computeFocusInsights(
  sessions: FocusSessionSample[],
  lessonProgress: LessonPauseSample[] = []
): {
  ready: boolean;
  neededSessions: number;
  disclaimer: string;
  insights: FocusInsight[];
} {
  const finished = sessions.filter(
    (s) => s.status === "COMPLETED" || s.status === "ABANDONED"
  );

  if (finished.length < 5) {
    return {
      ready: false,
      neededSessions: 5 - finished.length,
      disclaimer: FOCUS_DISCLAIMER,
      insights: [],
    };
  }

  const insights: FocusInsight[] = [];
  const total = finished.length;
  const completedCount = finished.filter((s) => s.status === "COMPLETED").length;
  const completionRate = completedCount / total;
  const avgPlannedMin =
    finished.reduce((acc, s) => acc + s.focusMinutes, 0) / total;

  // Rule 1: Low completion with long planned blocks
  if (completionRate < 0.5 && avgPlannedMin >= 40) {
    insights.push({
      id: "shorter_intervals",
      title: "Try 20–25 minute study blocks",
      suggestion:
        "Switch from long marathons to 20–25 minute Pomodoro intervals with a 5-minute break.",
      evidence: `You completed ${completedCount} of ${total} sessions (${Math.round(
        completionRate * 100
      )}%) with an average planned length of ${Math.round(avgPlannedMin)} minutes.`,
    });
  }

  // Rule 2: Short sessions (<=25m) outperform longer sessions (>25m) by >=25 percentage points
  const shortBucket = finished.filter((s) => s.focusMinutes <= 25);
  const longBucket = finished.filter((s) => s.focusMinutes > 25);
  if (shortBucket.length >= 2 && longBucket.length >= 2) {
    const shortRate =
      shortBucket.filter((s) => s.status === "COMPLETED").length /
      shortBucket.length;
    const longRate =
      longBucket.filter((s) => s.status === "COMPLETED").length /
      longBucket.length;
    if (shortRate - longRate >= 0.25) {
      insights.push({
        id: "short_vs_long",
        title: "Shorter intervals suit your rhythm better",
        suggestion:
          "Favour ≤25-minute focus blocks with more frequent short breaks rather than extended sessions.",
        evidence: `Your completion rate is ${Math.round(
          shortRate * 100
        )}% on ≤25-min sessions versus ${Math.round(
          longRate * 100
        )}% on >25-min sessions.`,
      });
    }
  }

  // Rule 3: Frequent pauses (>=3 avg)
  const avgPauses =
    finished.reduce((acc, s) => acc + s.pauseCount, 0) / total;
  if (avgPauses >= 3) {
    insights.push({
      id: "reduce_interruptions",
      title: "Minimise mid-session interruptions",
      suggestion:
        "Place your phone out of reach and keep a small notepad nearby to jot stray thoughts instead of pausing.",
      evidence: `You paused an average of ${avgPauses.toFixed(
        1
      )} times per study session.`,
    });
  }

  // Rule 4: Frequent tab leaves (>=4 avg)
  const avgTabLeaves =
    finished.reduce((acc, s) => acc + s.tabLeaveCount, 0) / total;
  if (avgTabLeaves >= 4) {
    insights.push({
      id: "single_tab_focus",
      title: "Use single-tab or full-screen reading",
      suggestion:
        "Close unrelated browser tabs before starting the timer so context-switching doesn't drain momentum.",
      evidence: `You switched away from the study tab an average of ${avgTabLeaves.toFixed(
        1
      )} times per session.`,
    });
  }

  // Rule 5: Low self-rated concentration (<=2 avg)
  const rated = finished.filter((s) => s.focusRating !== null);
  const avgRating =
    rated.length > 0
      ? rated.reduce((acc, s) => acc + (s.focusRating ?? 0), 0) / rated.length
      : null;

  if (avgRating !== null && rated.length >= 2 && avgRating <= 2) {
    insights.push({
      id: "active_recall_shift",
      title: "Switch to active recall or a fresher time slot",
      suggestion:
        "Try studying with flashcards or short quizzes instead of passive reading, or test a morning/evening slot.",
      evidence: `Your self-reported concentration averaged ${avgRating.toFixed(
        1
      )}/5 across ${rated.length} rated sessions.`,
    });
  }

  // Rule 6: Strong consistency (>=85% completion & rating >=4)
  if (
    completionRate >= 0.85 &&
    avgRating !== null &&
    avgRating >= 4
  ) {
    insights.push({
      id: "gradual_extension",
      title: "Strong focus consistency",
      suggestion:
        "Your current cadence works well—if tackling deep problem sets, you can optionally extend blocks by 5–10 minutes.",
      evidence: `${Math.round(
        completionRate * 100
      )}% session completion rate with ${avgRating.toFixed(1)}/5 average focus rating.`,
    });
  }

  // Rule 7: Goals missed >=60%
  const withGoal = finished.filter((s) => s.goalAchieved !== null);
  if (withGoal.length >= 3) {
    const missed = withGoal.filter((s) => s.goalAchieved === false).length;
    const missedRate = missed / withGoal.length;
    if (missedRate >= 0.6) {
      insights.push({
        id: "smaller_session_goals",
        title: "Scope smaller, concrete session goals",
        suggestion:
          "Aim for one specific sub-task per timer (e.g., 'Solve 2 quadratic problems') rather than a whole chapter.",
        evidence: `${missed} of ${withGoal.length} goal-linked sessions (${Math.round(
          missedRate * 100
        )}%) ended with the goal unfinished.`,
      });
    }
  }

  // Rule 8: High lesson pauseCount per visit
  const visitedLessons = lessonProgress.filter((l) => l.visitCount > 0);
  if (visitedLessons.length >= 2) {
    const avgPausesPerVisit =
      visitedLessons.reduce(
        (acc, l) => acc + l.pauseCount / Math.max(1, l.visitCount),
        0
      ) / visitedLessons.length;
    if (avgPausesPerVisit >= 3) {
      insights.push({
        id: "chunk_lessons",
        title: "Read lessons one section heading at a time",
        suggestion:
          "Break long readings by each section heading and take a quick 1-minute breather before the next heading.",
        evidence: `Your lessons average ${avgPausesPerVisit.toFixed(
          1
        )} pauses per reading visit.`,
      });
    }
  }

  return {
    ready: true,
    neededSessions: 0,
    disclaimer: FOCUS_DISCLAIMER,
    insights,
  };
}

export async function getActiveFocusSession(userId: string) {
  return prisma.studySession.findFirst({
    where: { userId, status: "ACTIVE" },
    orderBy: { startedAt: "desc" },
  });
}

export async function startFocusSession(
  userId: string,
  input: {
    kind: SessionKind;
    focusMinutes: number;
    shortBreakMinutes: number;
    longBreakMinutes: number;
    plannedCycles: number;
    goal?: string | null;
    courseId?: string | null;
    lessonId?: string | null;
  },
  timeZone = "Asia/Kolkata"
) {
  const existing = await getActiveFocusSession(userId);
  if (existing) {
    throw new AppError(
      "FOCUS_ACTIVE",
      "You already have an active focus session. Resume or end it before starting a new one."
    );
  }

  const session = await prisma.studySession.create({
    data: {
      userId,
      kind: input.kind,
      focusMinutes: input.focusMinutes,
      shortBreakMinutes: input.shortBreakMinutes,
      longBreakMinutes: input.longBreakMinutes,
      plannedCycles: input.plannedCycles,
      goal: input.goal?.trim() || null,
      courseId: input.courseId || null,
      lessonId: input.lessonId || null,
      status: "ACTIVE",
    },
  });

  const localDate = getLocalDateString(timeZone);
  await prisma.focusStat.upsert({
    where: { userId_date: { userId, date: localDate } },
    update: { sessionsStarted: { increment: 1 } },
    create: { userId, date: localDate, sessionsStarted: 1 },
  });

  return session;
}

export async function updateFocusSession(
  userId: string,
  sessionId: string,
  input: {
    action: "pause" | "resume" | "cycle_complete" | "tab_leave" | "end";
    focusSecondsDelta?: number;
    pausedSecondsDelta?: number;
    focusRating?: number | null;
    goalAchieved?: boolean | null;
  },
  timeZone = "Asia/Kolkata"
) {
  const session = await prisma.studySession.findUnique({
    where: { id: sessionId },
  });

  if (!session || session.userId !== userId) {
    throw new AppError("NOT_FOUND", "Focus session not found.");
  }

  if (session.status !== "ACTIVE") {
    return session;
  }

  const now = new Date();
  const maxWallDelta = Math.max(
    0,
    Math.floor((now.getTime() - session.startedAt.getTime()) / 1000) -
      session.focusSeconds +
      15
  );
  const clampedFocusDelta = Math.max(
    0,
    Math.min(3600, Math.round(input.focusSecondsDelta ?? 0), maxWallDelta)
  );
  const clampedPausedDelta = Math.max(
    0,
    Math.min(3600, Math.round(input.pausedSecondsDelta ?? 0))
  );

  const nextCompletedCycles =
    input.action === "cycle_complete"
      ? session.completedCycles + 1
      : session.completedCycles;

  let nextStatus: SessionStatus = "ACTIVE";
  if (input.action === "end") {
    const totalFocusSec = session.focusSeconds + clampedFocusDelta;
    const minRequiredForSingle = session.focusMinutes * 60 * 0.9;
    const finishedAllCycles =
      nextCompletedCycles >= session.plannedCycles ||
      (session.plannedCycles === 1 && totalFocusSec >= minRequiredForSingle);
    nextStatus = finishedAllCycles ? "COMPLETED" : "ABANDONED";
  }

  const updated = await prisma.studySession.update({
    where: { id: session.id },
    data: {
      focusSeconds: { increment: clampedFocusDelta },
      pausedSeconds: { increment: clampedPausedDelta },
      pauseCount: input.action === "pause" ? { increment: 1 } : undefined,
      tabLeaveCount:
        input.action === "tab_leave" ? { increment: 1 } : undefined,
      completedCycles: nextCompletedCycles,
      status: nextStatus,
      endedAt: input.action === "end" ? now : undefined,
      focusRating:
        input.focusRating !== undefined ? input.focusRating : undefined,
      goalAchieved:
        input.goalAchieved !== undefined ? input.goalAchieved : undefined,
    },
  });

  const localDate = getLocalDateString(timeZone, now);
  if (
    clampedFocusDelta > 0 ||
    input.action === "end" ||
    input.focusRating
  ) {
    await prisma.focusStat.upsert({
      where: { userId_date: { userId, date: localDate } },
      update: {
        focusSeconds: { increment: clampedFocusDelta },
        sessionsCompleted:
          nextStatus === "COMPLETED" ? { increment: 1 } : undefined,
        sessionsAbandoned:
          nextStatus === "ABANDONED" ? { increment: 1 } : undefined,
        ratingSum: input.focusRating
          ? { increment: input.focusRating }
          : undefined,
        ratingCount: input.focusRating ? { increment: 1 } : undefined,
      },
      create: {
        userId,
        date: localDate,
        focusSeconds: clampedFocusDelta,
        sessionsStarted: 1,
        sessionsCompleted: nextStatus === "COMPLETED" ? 1 : 0,
        sessionsAbandoned: nextStatus === "ABANDONED" ? 1 : 0,
        ratingSum: input.focusRating ?? 0,
        ratingCount: input.focusRating ? 1 : 0,
      },
    });
  }

  return updated;
}

export async function listFocusSessions(userId: string) {
  return prisma.studySession.findMany({
    where: { userId },
    orderBy: { startedAt: "desc" },
    take: 25,
    include: {
      lesson: { select: { id: true, title: true } },
    },
  });
}

export async function getFocusSettings(userId: string) {
  const existing = await prisma.focusSettings.findUnique({
    where: { userId },
  });
  if (existing) return existing;
  return prisma.focusSettings.create({ data: { userId } });
}

export async function updateFocusSettings(
  userId: string,
  data: {
    focusMinutes: number;
    shortBreakMinutes: number;
    longBreakMinutes: number;
    cyclesBeforeLong: number;
    autoStartBreaks: boolean;
    sound: boolean;
    notifications: boolean;
  }
) {
  return prisma.focusSettings.upsert({
    where: { userId },
    update: data,
    create: { userId, ...data },
  });
}

export async function getFocusInsightsForUser(userId: string) {
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const [sessions, lessonProgress] = await Promise.all([
    prisma.studySession.findMany({
      where: {
        userId,
        startedAt: { gte: fourteenDaysAgo },
        status: { in: ["COMPLETED", "ABANDONED"] },
      },
      orderBy: { startedAt: "desc" },
    }),
    prisma.lessonProgress.findMany({
      where: { userId },
      select: { pauseCount: true, visitCount: true },
    }),
  ]);

  return computeFocusInsights(sessions, lessonProgress);
}
