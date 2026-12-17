import { NextResponse } from "next/server";
import { z } from "zod";
import type { Difficulty, StudentCategory } from "@prisma/client";
import { route } from "@/server/http";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import {
  normalizeVideoLanguage,
  searchEducationalVideos,
} from "@/server/integrations/youtube";

const querySchema = z.object({
  lessonId: z.string().optional(),
  topic: z.string().max(200).optional(),
  level: z.enum(["SCHOOL", "COLLEGE"]).optional(),
  language: z.string().min(2).max(10).optional(),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
});

export const GET = route(
  {
    auth: true,
    query: querySchema,
    rateLimit: { name: "yt_search", limit: 45, windowSec: 3600, by: "user" },
  },
  async ({ user, query }) => {
    let topicName = query.topic?.trim() || "";
    let subjectName = "";
    let resolvedDifficulty: Difficulty | null = query.difficulty ?? null;
    let lessonCategory: StudentCategory | null = null;

    if (query.lessonId) {
      const lesson = await prisma.lesson.findUnique({
        where: { id: query.lessonId },
        include: {
          topic: {
            include: {
              course: { include: { category: true } },
            },
          },
        },
      });
      if (!lesson) {
        throw new AppError("NOT_FOUND", "Lesson not found.");
      }
      topicName = topicName || lesson.topic.title;
      subjectName = lesson.topic.course.category.name;
      resolvedDifficulty = resolvedDifficulty ?? lesson.topic.course.difficulty;
      lessonCategory = lesson.topic.course.level;
    }

    if (!topicName) {
      throw new AppError(
        "VALIDATION",
        "Please provide a topic or lessonId to search for videos."
      );
    }

    const profileCategory = user!.profile?.category ?? "COLLEGE";
    const category: StudentCategory =
      query.level ?? lessonCategory ?? profileCategory;
    const schoolGrade =
      category === "SCHOOL" ? (user!.profile?.schoolGrade ?? null) : null;
    const collegeYear =
      category === "COLLEGE" ? (user!.profile?.collegeYear ?? null) : null;
    const language = normalizeVideoLanguage(query.language);

    const result = await searchEducationalVideos({
      topic: topicName,
      subject: subjectName,
      category,
      schoolGrade,
      collegeYear,
      language,
      difficulty: resolvedDifficulty,
    });

    return NextResponse.json({
      topic: topicName,
      level: category,
      language,
      difficulty: resolvedDifficulty,
      ...result,
    });
  }
);

const videoOpenSchema = z.object({
  videoId: z.string().min(1).max(32),
  topic: z.string().max(200).optional(),
  lessonId: z.string().optional(),
});

export const POST = route(
  { auth: true, body: videoOpenSchema },
  async ({ user, body }) => {
    let courseId: string | null = null;
    let topicId: string | null = null;
    if (body.lessonId) {
      const lesson = await prisma.lesson.findUnique({
        where: { id: body.lessonId },
        include: { topic: true },
      });
      if (lesson) {
        topicId = lesson.topic.id;
        courseId = lesson.topic.courseId;
      }
    }

    await prisma.learningEvent.create({
      data: {
        userId: user!.id,
        type: "VIDEO_OPENED",
        courseId,
        topicId,
        lessonId: body.lessonId ?? null,
        metadata: { videoId: body.videoId, topic: body.topic ?? null },
      },
    });

    return NextResponse.json({ ok: true });
  }
);
