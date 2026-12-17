import "server-only";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { getLocalDateString } from "@/lib/utils";
import { recomputeTopicMastery } from "./mastery.service";
import { refreshRecommendations } from "./recommendation.service";

export async function getTopicQuizForLearner(
  userId: string,
  topicId: string
) {
  const topic = await prisma.topic.findUnique({
    where: { id: topicId },
    include: {
      course: { select: { id: true, slug: true, title: true } },
      lessons: {
        orderBy: { order: "asc" },
        select: { id: true, title: true },
      },
      quiz: {
        include: {
          questions: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              prompt: true,
              options: true,
              order: true,
              // NEVER include correctIndex or explanation before submission
            },
          },
        },
      },
    },
  });

  if (!topic || !topic.quiz) {
    throw new AppError("NOT_FOUND", "Quiz not found for this topic.");
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId: topic.course.id } },
  });

  if (!enrollment) {
    throw new AppError(
      "NOT_ENROLLED",
      "Please enroll in this course before taking the topic quiz."
    );
  }

  const pastAttempts = await prisma.quizAttempt.findMany({
    where: { userId, topicId },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: {
      id: true,
      score: true,
      total: true,
      percentage: true,
      createdAt: true,
    },
  });

  return {
    course: topic.course,
    topic: {
      id: topic.id,
      title: topic.title,
      summary: topic.summary,
      firstLessonId: topic.lessons[0]?.id ?? null,
    },
    quiz: topic.quiz,
    pastAttempts,
  };
}

export async function submitTopicQuizAttempt(
  userId: string,
  topicId: string,
  answers: { questionId: string; selectedIndex: number }[],
  durationSec: number,
  timeZone = "Asia/Kolkata"
) {
  const topic = await prisma.topic.findUnique({
    where: { id: topicId },
    include: {
      course: { select: { id: true, slug: true, title: true } },
      quiz: {
        include: {
          questions: { orderBy: { order: "asc" } },
        },
      },
    },
  });

  if (!topic || !topic.quiz) {
    throw new AppError("NOT_FOUND", "Quiz not found.");
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId: topic.course.id } },
  });

  if (!enrollment) {
    throw new AppError(
      "NOT_ENROLLED",
      "Please enroll in this course before submitting a quiz."
    );
  }

  const answerMap = new Map(
    answers.map((a) => [a.questionId, a.selectedIndex])
  );

  const questions = topic.quiz.questions;
  let score = 0;

  const breakdown = questions.map((q) => {
    const selectedIndex = answerMap.get(q.id) ?? -1;
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) score++;
    return {
      questionId: q.id,
      prompt: q.prompt,
      options: q.options,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const total = questions.length;
  const percentage = total > 0 ? Math.round((score / total) * 1000) / 10 : 0;

  const attempt = await prisma.quizAttempt.create({
    data: {
      userId,
      quizId: topic.quiz.id,
      topicId,
      score,
      total,
      percentage,
      answers: breakdown.map((b) => ({
        questionId: b.questionId,
        selectedIndex: b.selectedIndex,
        isCorrect: b.isCorrect,
      })),
      durationSec: Math.max(0, Math.min(7200, Math.round(durationSec))),
    },
  });

  const localDate = getLocalDateString(timeZone);
  await prisma.activityDay.upsert({
    where: { userId_date: { userId, date: localDate } },
    update: { quizzesTaken: { increment: 1 } },
    create: {
      userId,
      date: localDate,
      quizzesTaken: 1,
    },
  });

  await prisma.learningEvent.create({
    data: {
      userId,
      type: "QUIZ_SUBMIT",
      courseId: topic.course.id,
      topicId,
      metadata: { score, total, percentage },
    },
  });

  const mastery = await recomputeTopicMastery(userId, topicId);
  await refreshRecommendations(userId).catch(() => {});

  return {
    attemptId: attempt.id,
    score,
    total,
    percentage,
    breakdown,
    mastery,
  };
}
