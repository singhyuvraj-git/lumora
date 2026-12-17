import "server-only";
import type { LeisureEndReason, StudentCategory } from "@prisma/client";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { LEISURE_DEFAULTS } from "@/config/leisure";
import { getLocalDateString } from "@/lib/utils";
import { getRecommendationsForUser } from "./recommendation.service";

export function clampLeisureSettings(
  category: StudentCategory,
  input: { sessionMinutes: number; dailyMinutes: number }
): { sessionMinutes: number; dailyMinutes: number } {
  const caps = LEISURE_DEFAULTS[category];
  const sessionMinutes = Math.max(
    1,
    Math.min(caps.maxSessionMinutes, Math.round(input.sessionMinutes))
  );
  const dailyMinutes = Math.max(
    sessionMinutes,
    Math.min(caps.maxDailyMinutes, Math.round(input.dailyMinutes))
  );
  return { sessionMinutes, dailyMinutes };
}

export function computeLeisureAllowance(params: {
  sessionLimitMinutes: number;
  dailyLimitMinutes: number;
  usedTodaySeconds: number;
}): {
  sessionLimitSeconds: number;
  dailyLimitSeconds: number;
  dailyRemainingSeconds: number;
  allowedSeconds: number;
} {
  const sessionLimitSeconds = Math.max(60, params.sessionLimitMinutes * 60);
  const dailyLimitSeconds = Math.max(
    sessionLimitSeconds,
    params.dailyLimitMinutes * 60
  );
  const dailyRemainingSeconds = Math.max(
    0,
    dailyLimitSeconds - Math.max(0, params.usedTodaySeconds)
  );
  const allowedSeconds = Math.min(sessionLimitSeconds, dailyRemainingSeconds);

  return {
    sessionLimitSeconds,
    dailyLimitSeconds,
    dailyRemainingSeconds,
    allowedSeconds,
  };
}

async function ensureUserLeisureSettings(
  userId: string,
  category: StudentCategory
) {
  const existing = await prisma.leisureSettings.findUnique({
    where: { userId },
  });
  if (existing) return existing;

  const appSetting = await prisma.appSetting.findUnique({
    where: { key: "leisure_defaults" },
  });
  const overrides = appSetting?.value as
    | {
        schoolSessionMin?: number;
        schoolDailyMin?: number;
        collegeSessionMin?: number;
        collegeDailyMin?: number;
      }
    | undefined;

  const defaults =
    category === "SCHOOL"
      ? {
          sessionMinutes:
            overrides?.schoolSessionMin ??
            LEISURE_DEFAULTS.SCHOOL.sessionMinutes,
          dailyMinutes:
            overrides?.schoolDailyMin ?? LEISURE_DEFAULTS.SCHOOL.dailyMinutes,
        }
      : {
          sessionMinutes:
            overrides?.collegeSessionMin ??
            LEISURE_DEFAULTS.COLLEGE.sessionMinutes,
          dailyMinutes:
            overrides?.collegeDailyMin ?? LEISURE_DEFAULTS.COLLEGE.dailyMinutes,
        };

  return prisma.leisureSettings.create({
    data: {
      userId,
      ...clampLeisureSettings(category, defaults),
    },
  });
}

async function reconcileOpenLeisureSessions(userId: string, localDate: string) {
  const openSessions = await prisma.leisureSession.findMany({
    where: { userId, localDate, endedAt: null },
  });

  const now = new Date();
  for (const s of openSessions) {
    const wallElapsed = Math.max(
      0,
      Math.floor((now.getTime() - s.startedAt.getTime()) / 1000)
    );
    const nextUsed = Math.min(
      s.allowedSeconds,
      Math.max(s.secondsUsed, wallElapsed)
    );
    if (nextUsed >= s.allowedSeconds) {
      await prisma.leisureSession.update({
        where: { id: s.id },
        data: {
          secondsUsed: s.allowedSeconds,
          lastHeartbeatAt: now,
          endedAt: now,
          endReason: "SESSION_LIMIT",
        },
      });
    } else if (nextUsed > s.secondsUsed) {
      await prisma.leisureSession.update({
        where: { id: s.id },
        data: {
          secondsUsed: nextUsed,
          lastHeartbeatAt: now,
        },
      });
    }
  }
}

export async function getLeisureStatus(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
  if (!user) throw new AppError("NOT_FOUND", "User not found.");

  const category = user.profile?.category ?? "COLLEGE";
  const timeZone = user.profile?.timezone ?? "Asia/Kolkata";
  const localDate = getLocalDateString(timeZone);

  await reconcileOpenLeisureSessions(userId, localDate);

  const [settings, activities, todaySessions, activeFocus, recs] =
    await Promise.all([
      ensureUserLeisureSettings(userId, category),
      prisma.leisureActivity.findMany({
        where: { enabled: true },
        orderBy: { name: "asc" },
      }),
      prisma.leisureSession.findMany({
        where: { userId, localDate },
        orderBy: { startedAt: "desc" },
        include: { activity: true },
      }),
      prisma.studySession.findFirst({
        where: { userId, status: "ACTIVE" },
        select: { id: true },
      }),
      getRecommendationsForUser(userId),
    ]);

  const usedTodaySeconds = todaySessions.reduce(
    (sum, s) => sum + s.secondsUsed,
    0
  );

  const allowance = computeLeisureAllowance({
    sessionLimitMinutes: settings.sessionMinutes,
    dailyLimitMinutes: settings.dailyMinutes,
    usedTodaySeconds,
  });

  const activeSession = todaySessions.find((s) => s.endedAt === null) ?? null;

  return {
    category,
    localDate,
    activities,
    settings: {
      sessionMinutes: settings.sessionMinutes,
      dailyMinutes: settings.dailyMinutes,
      maxSessionMinutes: LEISURE_DEFAULTS[category].maxSessionMinutes,
      maxDailyMinutes: LEISURE_DEFAULTS[category].maxDailyMinutes,
    },
    usedTodaySeconds,
    ...allowance,
    activeSession: activeSession
      ? {
          id: activeSession.id,
          activitySlug: activeSession.activity.slug,
          secondsUsed: activeSession.secondsUsed,
          allowedSeconds: activeSession.allowedSeconds,
          remainingSeconds: Math.max(
            0,
            activeSession.allowedSeconds - activeSession.secondsUsed
          ),
        }
      : null,
    focusActive: Boolean(activeFocus),
    nextTask: recs[0]
      ? {
          title: recs[0].title,
          reason: recs[0].reason,
          actionUrl: recs[0].actionUrl,
        }
      : null,
  };
}

export async function updateUserLeisureSettings(
  userId: string,
  input: { sessionMinutes: number; dailyMinutes: number }
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
  if (!user) throw new AppError("NOT_FOUND", "User not found.");

  const category = user.profile?.category ?? "COLLEGE";
  const caps = LEISURE_DEFAULTS[category];

  if (input.sessionMinutes > caps.maxSessionMinutes) {
    throw new AppError(
      "VALIDATION",
      `Maximum break session for ${category.toLowerCase()} students is ${
        caps.maxSessionMinutes
      } minutes.`
    );
  }
  if (input.dailyMinutes > caps.maxDailyMinutes) {
    throw new AppError(
      "VALIDATION",
      `Maximum daily break time for ${category.toLowerCase()} students is ${
        caps.maxDailyMinutes
      } minutes.`
    );
  }

  const clamped = clampLeisureSettings(category, input);

  return prisma.leisureSettings.upsert({
    where: { userId },
    update: clamped,
    create: { userId, ...clamped },
  });
}

export async function startLeisureSession(
  userId: string,
  activitySlug: string
) {
  const activity = await prisma.leisureActivity.findUnique({
    where: { slug: activitySlug },
  });
  if (!activity || !activity.enabled) {
    throw new AppError("NOT_FOUND", "Break activity not found.");
  }

  const status = await getLeisureStatus(userId);

  if (status.focusActive) {
    throw new AppError(
      "FOCUS_ACTIVE",
      "A Focus session is currently running. Pause or complete your focus block before entering the Break Zone."
    );
  }

  // If the user already has an active open session for this same activity, reuse it so reloads never reset timer!
  if (
    status.activeSession &&
    status.activeSession.activitySlug === activitySlug &&
    status.activeSession.remainingSeconds > 0
  ) {
    return {
      session: {
        id: status.activeSession.id,
        allowedSeconds: status.activeSession.allowedSeconds,
        secondsUsed: status.activeSession.secondsUsed,
        remainingSeconds: status.activeSession.remainingSeconds,
      },
      nextTask: status.nextTask,
    };
  }

  // Close any other open leisure session first
  if (status.activeSession) {
    await prisma.leisureSession.update({
      where: { id: status.activeSession.id },
      data: { endedAt: new Date(), endReason: "USER_EXIT" },
    });
  }

  if (status.allowedSeconds <= 0) {
    throw new AppError(
      "LEISURE_LIMIT_REACHED",
      "You've used your full daily Break Zone allowance for today. Great time to return to your study plan!"
    );
  }

  const session = await prisma.leisureSession.create({
    data: {
      userId,
      activityId: activity.id,
      localDate: status.localDate,
      allowedSeconds: status.allowedSeconds,
      secondsUsed: 0,
    },
  });

  return {
    session: {
      id: session.id,
      allowedSeconds: session.allowedSeconds,
      secondsUsed: 0,
      remainingSeconds: session.allowedSeconds,
    },
    nextTask: status.nextTask,
  };
}

export async function updateLeisureSession(
  userId: string,
  sessionId: string,
  input: {
    action: "heartbeat" | "end";
    elapsedSeconds?: number;
    completedRound?: boolean;
  }
) {
  const session = await prisma.leisureSession.findUnique({
    where: { id: sessionId },
  });

  if (!session || session.userId !== userId) {
    throw new AppError("NOT_FOUND", "Break session not found.");
  }

  if (session.endedAt) {
    return {
      session,
      expired:
        session.endReason === "SESSION_LIMIT" ||
        session.endReason === "DAILY_LIMIT",
      remainingSeconds: 0,
    };
  }

  const now = new Date();
  const wallElapsed = Math.max(
    0,
    Math.floor((now.getTime() - session.startedAt.getTime()) / 1000)
  );
  const reported = Math.max(0, Math.round(input.elapsedSeconds ?? 0));

  // Take Math.max(wallElapsed, reported) clamped to allowedSeconds so:
  // 1) Page refreshes or under-reporting can NEVER reduce elapsed wall-clock time.
  // 2) Client timer hitting 0 (including fast-forwarded test clocks) records full allowedSeconds consumed.
  const secondsUsed = Math.min(
    session.allowedSeconds,
    Math.max(session.secondsUsed, wallElapsed, reported)
  );

  const timeExhausted = secondsUsed >= session.allowedSeconds;

  let endedAt: Date | null = null;
  let endReason: LeisureEndReason | null = null;

  if (timeExhausted) {
    endedAt = now;
    // Check if daily budget is now reached
    const settings = await prisma.leisureSettings.findUnique({
      where: { userId },
    });
    const otherSessions = await prisma.leisureSession.findMany({
      where: {
        userId,
        localDate: session.localDate,
        id: { not: session.id },
      },
      select: { secondsUsed: true },
    });
    const totalToday =
      otherSessions.reduce((acc, s) => acc + s.secondsUsed, 0) + secondsUsed;
    const dailyCapSec = (settings?.dailyMinutes ?? 20) * 60;
    endReason = totalToday >= dailyCapSec ? "DAILY_LIMIT" : "SESSION_LIMIT";
  } else if (input.action === "end") {
    endedAt = now;
    endReason = input.completedRound ? "COMPLETED" : "USER_EXIT";
  }

  const updated = await prisma.leisureSession.update({
    where: { id: session.id },
    data: {
      secondsUsed,
      lastHeartbeatAt: now,
      ...(endedAt ? { endedAt, endReason } : {}),
    },
  });

  return {
    session: updated,
    expired: timeExhausted,
    remainingSeconds: Math.max(0, updated.allowedSeconds - updated.secondsUsed),
  };
}
