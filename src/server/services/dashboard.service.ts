import "server-only";
import { prisma } from "@/server/db";
import { getLocalDateString } from "@/lib/utils";
import { getMasteryLabel } from "./mastery.service";
import { getRecommendationsForUser } from "./recommendation.service";
import { listGoalsWithProgress } from "./goal.service";

export async function getStudentDashboardData(
  userId: string,
  timeZone = "Asia/Kolkata"
) {
  const last7Dates: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    last7Dates.push(getLocalDateString(timeZone, d));
  }

  const [
    enrollments,
    lessonProgressRows,
    masteryRows,
    quizAttempts,
    activity7d,
    focus7d,
    recentMaterials,
    recommendations,
    goals,
  ] = await Promise.all([
    prisma.enrollment.findMany({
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
    }),
    prisma.lessonProgress.findMany({
      where: { userId },
      orderBy: { lastAccessedAt: "desc" },
      include: {
        lesson: {
          include: {
            topic: {
              include: {
                course: { select: { id: true, slug: true, title: true } },
              },
            },
          },
        },
      },
    }),
    prisma.topicMastery.findMany({
      where: { userId },
      include: {
        topic: {
          include: {
            course: { select: { id: true, slug: true, title: true } },
            lessons: { orderBy: { order: "asc" }, take: 1, select: { id: true } },
          },
        },
      },
    }),
    prisma.quizAttempt.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: {
        topic: { select: { title: true } },
        material: { select: { title: true } },
      },
    }),
    prisma.activityDay.findMany({
      where: { userId, date: { in: last7Dates } },
    }),
    prisma.focusStat.findMany({
      where: { userId, date: { in: last7Dates } },
    }),
    prisma.generatedMaterial.findMany({
      where: { userId, status: "READY" },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        type: true,
        mode: true,
        title: true,
        createdAt: true,
      },
    }),
    getRecommendationsForUser(userId),
    listGoalsWithProgress(userId, timeZone),
  ]);

  const progressByLesson = new Map(
    lessonProgressRows.map((p) => [p.lessonId, p])
  );
  const masteryByTopic = new Map(masteryRows.map((m) => [m.topicId, m]));

  let totalEnrolledLessons = 0;
  let totalCompletedLessons = 0;
  let totalTopicsCompleted = 0;

  const courseSummaries = enrollments.map((enr) => {
    const topics = enr.course.modules.flatMap((m) => m.topics);
    const lessons = topics.flatMap((t) => t.lessons);
    const completedLessons = lessons.filter(
      (l) => progressByLesson.get(l.id)?.status === "COMPLETED"
    ).length;

    totalEnrolledLessons += lessons.length;
    totalCompletedLessons += completedLessons;

    let completedTopicsInCourse = 0;
    const strongTopics: { title: string; avg: number }[] = [];
    const weakTopics: { title: string; last: number }[] = [];

    for (const t of topics) {
      const doneInTopic = t.lessons.filter(
        (l) => progressByLesson.get(l.id)?.status === "COMPLETED"
      ).length;
      if (t.lessons.length > 0 && doneInTopic >= t.lessons.length) {
        completedTopicsInCourse++;
        totalTopicsCompleted++;
      }

      const tm = masteryByTopic.get(t.id);
      const label = tm
        ? getMasteryLabel({
            masteryScore: tm.masteryScore,
            quizAttempts: tm.quizAttempts,
            lastQuizPct: tm.lastQuizPct,
            completedLessons: doneInTopic,
          })
        : "Not started";

      if (label === "Strong" && tm && tm.avgQuizPct !== null) {
        strongTopics.push({ title: t.title, avg: Math.round(tm.avgQuizPct) });
      } else if (label === "Needs revision" && tm && tm.lastQuizPct !== null) {
        weakTopics.push({ title: t.title, last: Math.round(tm.lastQuizPct) });
      }
    }

    // Build real data-driven summary sentence
    let narrative = `You have completed ${completedTopicsInCourse} out of ${topics.length} topics in ${enr.course.title}.`;
    if (strongTopics[0] && weakTopics[0]) {
      narrative += ` Your understanding of ${strongTopics[0].title} appears strong (avg ${strongTopics[0].avg}%), but you should revise ${weakTopics[0].title} (last quiz ${weakTopics[0].last}%).`;
    } else if (strongTopics[0]) {
      narrative += ` Your understanding of ${strongTopics[0].title} appears strong (avg ${strongTopics[0].avg}%).`;
    } else if (weakTopics[0]) {
      narrative += ` You should revise ${weakTopics[0].title} (last quiz ${weakTopics[0].last}%).`;
    } else if (completedLessons === 0) {
      narrative += " Start your first lesson to begin tracking topic mastery.";
    } else {
      narrative += " Take a topic quiz to unlock detailed mastery feedback.";
    }

    const nextIncomplete = lessons.find(
      (l) => progressByLesson.get(l.id)?.status !== "COMPLETED"
    );
    const resumeLessonId =
      enr.lastLessonId ?? nextIncomplete?.id ?? lessons[0]?.id ?? null;

    return {
      courseId: enr.course.id,
      slug: enr.course.slug,
      title: enr.course.title,
      levelLabel: enr.course.levelLabel,
      completedLessons,
      totalLessons: lessons.length,
      progressPct:
        lessons.length > 0
          ? Math.round((completedLessons / lessons.length) * 100)
          : 0,
      completedTopics: completedTopicsInCourse,
      totalTopics: topics.length,
      narrative,
      resumeLessonId,
    };
  });

  // Continue learning card: most recent lesson accessed
  const continueItem = lessonProgressRows[0]
    ? {
        lessonId: lessonProgressRows[0].lesson.id,
        lessonTitle: lessonProgressRows[0].lesson.title,
        topicTitle: lessonProgressRows[0].lesson.topic.title,
        courseTitle: lessonProgressRows[0].lesson.topic.course.title,
        courseSlug: lessonProgressRows[0].lesson.topic.course.slug,
        status: lessonProgressRows[0].status,
        scrollPct: Math.round(lessonProgressRows[0].scrollFraction * 100),
      }
    : courseSummaries[0]?.resumeLessonId
    ? {
        lessonId: courseSummaries[0].resumeLessonId,
        lessonTitle: "Start first lesson",
        topicTitle: courseSummaries[0].title,
        courseTitle: courseSummaries[0].title,
        courseSlug: courseSummaries[0].slug,
        status: "NOT_STARTED" as const,
        scrollPct: 0,
      }
    : null;

  const lessonSecondsWeek = activity7d.reduce(
    (sum, a) => sum + a.lessonSeconds,
    0
  );
  const focusSecondsWeek = focus7d.reduce((sum, f) => sum + f.focusSeconds, 0);
  const quizAverage =
    quizAttempts.length > 0
      ? Math.round(
          quizAttempts.reduce((sum, q) => sum + q.percentage, 0) /
            quizAttempts.length
        )
      : null;

  const topicsNeedingRevision = masteryRows
    .filter(
      (m) =>
        getMasteryLabel({
          masteryScore: m.masteryScore,
          quizAttempts: m.quizAttempts,
          lastQuizPct: m.lastQuizPct,
          completedLessons: 1,
        }) === "Needs revision"
    )
    .map((m) => ({
      topicId: m.topicId,
      topicTitle: m.topic.title,
      courseTitle: m.topic.course.title,
      courseSlug: m.topic.course.slug,
      firstLessonId: m.topic.lessons[0]?.id ?? null,
      lastQuizPct: m.lastQuizPct,
      doubtCount7d: m.doubtCount7d,
    }));

  // Weekly series for Progress charts
  const activityByDate = new Map(activity7d.map((a) => [a.date, a]));
  const focusByDate = new Map(focus7d.map((f) => [f.date, f]));
  const weeklyChart = last7Dates.map((date) => ({
    date: date.slice(5), // MM-DD
    lessonMinutes: Math.round(
      (activityByDate.get(date)?.lessonSeconds ?? 0) / 60
    ),
    focusMinutes: Math.round((focusByDate.get(date)?.focusSeconds ?? 0) / 60),
  }));

  const quizHistoryChart = [...quizAttempts]
    .reverse()
    .map((q, idx) => ({
      attempt: `#${idx + 1}`,
      label: q.topic?.title ?? q.material?.title ?? "Quiz",
      percentage: Math.round(q.percentage),
    }));

  // Full per-course topic mastery breakdown for /progress
  const courseTopicBreakdown = enrollments.map((enr) => {
    const topics = enr.course.modules.flatMap((m) => m.topics);
    return {
      courseId: enr.course.id,
      courseSlug: enr.course.slug,
      courseTitle: enr.course.title,
      topics: topics.map((t) => {
        const tm = masteryByTopic.get(t.id);
        const doneInTopic = t.lessons.filter(
          (l) => progressByLesson.get(l.id)?.status === "COMPLETED"
        ).length;
        const label = getMasteryLabel({
          masteryScore: tm?.masteryScore ?? 0,
          quizAttempts: tm?.quizAttempts ?? 0,
          lastQuizPct: tm?.lastQuizPct ?? null,
          completedLessons: doneInTopic,
        });
        return {
          topicId: t.id,
          topicTitle: t.title,
          firstLessonId: t.lessons[0]?.id ?? null,
          completedLessons: doneInTopic,
          totalLessons: t.lessons.length,
          quizAttempts: tm?.quizAttempts ?? 0,
          lastQuizPct: tm?.lastQuizPct ?? null,
          avgQuizPct: tm?.avgQuizPct ?? null,
          doubtCount7d: tm?.doubtCount7d ?? 0,
          label,
        };
      }),
    };
  });

  return {
    stats: {
      completedLessons: totalCompletedLessons,
      pendingLessons: Math.max(0, totalEnrolledLessons - totalCompletedLessons),
      completedTopics: totalTopicsCompleted,
      lessonMinutesWeek: Math.round(lessonSecondsWeek / 60),
      focusMinutesWeek: Math.round(focusSecondsWeek / 60),
      quizAverage,
      quizCount: quizAttempts.length,
    },
    continueItem,
    courseSummaries,
    topicsNeedingRevision,
    recentMaterials,
    recommendations,
    goals,
    weeklyChart,
    quizHistoryChart,
    courseTopicBreakdown,
  };
}
