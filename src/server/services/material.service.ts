import "server-only";
import type { LearningMode, MaterialType, Prisma } from "@prisma/client";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { checkInputSafety } from "@/server/ai/safety";
import {
  buildLearnerContext,
  enforceAIQuota,
} from "@/server/ai/engine";
import { completeAI } from "@/server/ai/registry";
import {
  flashcardsContentSchema,
  intakeResponseSchema,
  parseJsonWithRetry,
  parseMarkdownSections,
  practiceContentSchema,
  quizContentSchema,
  slidesContentSchema,
} from "@/server/ai/schemas";
import { buildSystemPrompt } from "@/server/ai/prompts/system";
import { buildIntakePrompt } from "@/server/ai/prompts/intake";
import {
  buildMaterialGenerationPrompt,
  isJsonMaterialType,
} from "@/server/ai/prompts/materials";
import { MATERIAL_TYPE_LABELS } from "@/lib/constants";
import { getLocalDateString } from "@/lib/utils";
import { recomputeTopicMastery } from "./mastery.service";

export async function runStudyIntake(
  userId: string,
  input: { query: string; courseId?: string | null; topicId?: string | null }
) {
  const safety = checkInputSafety(input.query);
  if (!safety.safe) {
    throw new AppError("VALIDATION", safety.refusal);
  }

  await enforceAIQuota(userId, "generate");

  const ctx = await buildLearnerContext(userId, {
    courseId: input.courseId,
    topicId: input.topicId,
  });

  let parsedResult: Awaited<
    ReturnType<typeof parseJsonWithRetry<typeof intakeResponseSchema>>
  >;
  try {
    parsedResult = await parseJsonWithRetry(
      intakeResponseSchema,
      async (retryErr) => {
        const prompt =
          buildIntakePrompt(ctx, safety.cleaned) +
          (retryErr
            ? `\n\nValidation error on previous response: ${retryErr}. Return ONLY valid JSON.`
            : "");
        return completeAI({
          system: buildSystemPrompt(ctx),
          messages: [{ role: "user", content: prompt }],
          json: true,
          schemaHint: "intake",
        });
      }
    );
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      "AI_INVALID_OUTPUT",
      err instanceof Error
        ? err.message
        : "AI returned an invalid study intake response."
    );
  }

  const analysis = parsedResult.data;
  const status =
    analysis.missingInformation.length > 0 ? "NEEDS_INFO" : "READY";

  const studyRequest = await prisma.studyRequest.create({
    data: {
      userId,
      rawQuery: safety.cleaned,
      status,
      analysis: analysis.understood as unknown as Prisma.InputJsonValue,
      clarifyingQuestions:
        analysis.missingInformation as unknown as Prisma.InputJsonValue,
      answers: {},
      courseId: input.courseId ?? null,
      topicId: input.topicId ?? null,
    },
  });

  return {
    studyRequest,
    fullAnalysis: analysis,
    provider: parsedResult.provider,
    model: parsedResult.model,
  };
}

export async function answerStudyIntake(
  userId: string,
  requestId: string,
  answers: Record<string, string>,
  editedUnderstood?: Record<string, unknown>
) {
  const sr = await prisma.studyRequest.findFirst({
    where: { id: requestId, userId },
  });
  if (!sr) {
    throw new AppError("NOT_FOUND", "Study request not found.");
  }

  if (editedUnderstood && Object.keys(answers).length === 0) {
    const updated = await prisma.studyRequest.update({
      where: { id: sr.id },
      data: {
        analysis: editedUnderstood as Prisma.InputJsonValue,
        status: "READY",
      },
    });
    return { studyRequest: updated, fullAnalysis: null };
  }

  await enforceAIQuota(userId, "generate");

  const mergedAnswers = {
    ...((sr.answers as Record<string, string>) ?? {}),
    ...answers,
  };

  const ctx = await buildLearnerContext(userId, {
    courseId: sr.courseId,
    topicId: sr.topicId,
  });

  let parsedResult: Awaited<
    ReturnType<typeof parseJsonWithRetry<typeof intakeResponseSchema>>
  >;
  try {
    parsedResult = await parseJsonWithRetry(
      intakeResponseSchema,
      async (retryErr) => {
        const prompt =
          buildIntakePrompt(ctx, sr.rawQuery, mergedAnswers) +
          (retryErr
            ? `\n\nValidation error: ${retryErr}. Return ONLY valid JSON.`
            : "");
        return completeAI({
          system: buildSystemPrompt(ctx),
          messages: [{ role: "user", content: prompt }],
          json: true,
          schemaHint: "intake",
        });
      }
    );
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      "AI_INVALID_OUTPUT",
      err instanceof Error ? err.message : "Could not refine study intake."
    );
  }

  const analysis = parsedResult.data;
  const updated = await prisma.studyRequest.update({
    where: { id: sr.id },
    data: {
      answers: mergedAnswers,
      analysis: analysis.understood as unknown as Prisma.InputJsonValue,
      clarifyingQuestions: [] as unknown as Prisma.InputJsonValue,
      status: "READY",
    },
  });

  return {
    studyRequest: updated,
    fullAnalysis: { ...analysis, missingInformation: [] },
  };
}

export async function generateStudyMaterial(
  userId: string,
  input: {
    type: MaterialType;
    studyRequestId?: string | null;
    lessonId?: string | null;
    topicId?: string | null;
    customTitle?: string | null;
    understoodOverride?: {
      subject?: string;
      topic?: string;
      subtopics?: string[];
      syllabusContext?: string;
    } | null;
    mode?: LearningMode | null;
  }
) {
  let resolvedCourseId: string | null = null;
  let resolvedTopicId: string | null = input.topicId ?? null;
  let topicBrief = input.customTitle?.trim() || "";

  if (input.studyRequestId) {
    const sr = await prisma.studyRequest.findFirst({
      where: { id: input.studyRequestId, userId },
    });
    if (!sr) {
      throw new AppError("NOT_FOUND", "Study request not found.");
    }
    resolvedCourseId = sr.courseId;
    resolvedTopicId = resolvedTopicId ?? sr.topicId;

    if (input.understoodOverride) {
      await prisma.studyRequest.update({
        where: { id: sr.id },
        data: {
          analysis: input.understoodOverride as Prisma.InputJsonValue,
          status: "READY",
        },
      });
    }

    const analysisObj = (input.understoodOverride ??
      (sr.analysis as {
        subject?: string;
        topic?: string;
        subtopics?: string[];
        syllabusContext?: string;
      })) || { topic: sr.rawQuery };

    topicBrief = [
      analysisObj.topic || sr.rawQuery,
      analysisObj.subject ? `(${analysisObj.subject})` : "",
      Array.isArray(analysisObj.subtopics) && analysisObj.subtopics.length > 0
        ? `— Subtopics: ${analysisObj.subtopics.join(", ")}`
        : "",
      analysisObj.syllabusContext
        ? `— Scope: ${analysisObj.syllabusContext}`
        : "",
    ]
      .filter(Boolean)
      .join(" ");
  }

  if (input.lessonId) {
    const lesson = await prisma.lesson.findUnique({
      where: { id: input.lessonId },
      include: { topic: true },
    });
    if (!lesson) throw new AppError("NOT_FOUND", "Lesson not found.");
    const enr = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: { userId, courseId: lesson.topic.courseId },
      },
    });
    if (!enr) {
      throw new AppError(
        "NOT_ENROLLED",
        "Please enroll in this course before generating lesson materials."
      );
    }
    resolvedCourseId = lesson.topic.courseId;
    resolvedTopicId = lesson.topic.id;
    if (!topicBrief) {
      topicBrief = `${lesson.title} (${lesson.topic.title})`;
    }
  } else if (resolvedTopicId && !input.studyRequestId) {
    const topic = await prisma.topic.findUnique({
      where: { id: resolvedTopicId },
    });
    if (!topic) throw new AppError("NOT_FOUND", "Topic not found.");
    const enr = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId: topic.courseId } },
    });
    if (!enr) {
      throw new AppError(
        "NOT_ENROLLED",
        "Please enroll in this course before generating topic materials."
      );
    }
    resolvedCourseId = topic.courseId;
    if (!topicBrief) topicBrief = topic.title;
  }

  if (!topicBrief) {
    throw new AppError(
      "VALIDATION",
      "Please specify a study request, lesson, or topic to generate material."
    );
  }

  await enforceAIQuota(userId, "generate");

  const ctx = await buildLearnerContext(userId, {
    courseId: resolvedCourseId,
    topicId: resolvedTopicId,
    lessonId: input.lessonId,
    studyRequestId: input.studyRequestId,
    modeOverride: input.mode,
  });

  const formatLabel = MATERIAL_TYPE_LABELS[input.type] ?? input.type;
  const cleanTitleBase = topicBrief.split("—")[0]?.trim().slice(0, 90) || "Study Topic";
  const materialTitle = `${cleanTitleBase} · ${formatLabel}`;

  const draft = await prisma.generatedMaterial.create({
    data: {
      userId,
      studyRequestId: input.studyRequestId ?? null,
      lessonId: input.lessonId ?? null,
      topicId: resolvedTopicId,
      courseId: resolvedCourseId,
      type: input.type,
      mode: ctx.mode,
      title: materialTitle,
      content: {},
      status: "GENERATING",
    },
  });

  try {
    let contentJson: Prisma.InputJsonValue;
    let provider = "";
    let model = "";

    if (isJsonMaterialType(input.type)) {
      if (input.type === "SLIDES") {
        const res = await parseJsonWithRetry(slidesContentSchema, (retryErr) =>
          completeAI({
            system: buildSystemPrompt(ctx),
            messages: [
              {
                role: "user",
                content: buildMaterialGenerationPrompt(
                  input.type,
                  ctx,
                  topicBrief,
                  retryErr
                ),
              },
            ],
            json: true,
            schemaHint: "slides",
          })
        );
        contentJson = res.data as unknown as Prisma.InputJsonValue;
        provider = res.provider;
        model = res.model;
      } else if (input.type === "QUIZ") {
        const res = await parseJsonWithRetry(quizContentSchema, (retryErr) =>
          completeAI({
            system: buildSystemPrompt(ctx),
            messages: [
              {
                role: "user",
                content: buildMaterialGenerationPrompt(
                  input.type,
                  ctx,
                  topicBrief,
                  retryErr
                ),
              },
            ],
            json: true,
            schemaHint: "quiz",
          })
        );
        contentJson = res.data as unknown as Prisma.InputJsonValue;
        provider = res.provider;
        model = res.model;
      } else if (input.type === "FLASHCARDS") {
        const res = await parseJsonWithRetry(
          flashcardsContentSchema,
          (retryErr) =>
            completeAI({
              system: buildSystemPrompt(ctx),
              messages: [
                {
                  role: "user",
                  content: buildMaterialGenerationPrompt(
                    input.type,
                    ctx,
                    topicBrief,
                    retryErr
                  ),
                },
              ],
              json: true,
              schemaHint: "flashcards",
            })
        );
        contentJson = res.data as unknown as Prisma.InputJsonValue;
        provider = res.provider;
        model = res.model;
      } else {
        const res = await parseJsonWithRetry(practiceContentSchema, (retryErr) =>
          completeAI({
            system: buildSystemPrompt(ctx),
            messages: [
              {
                role: "user",
                content: buildMaterialGenerationPrompt(
                  input.type,
                  ctx,
                  topicBrief,
                  retryErr
                ),
              },
            ],
            json: true,
            schemaHint: "practice",
          })
        );
        contentJson = res.data as unknown as Prisma.InputJsonValue;
        provider = res.provider;
        model = res.model;
      }
    } else {
      const res = await completeAI({
        system: buildSystemPrompt(ctx),
        messages: [
          {
            role: "user",
            content: buildMaterialGenerationPrompt(input.type, ctx, topicBrief),
          },
        ],
        maxTokens: 4096,
      });
      contentJson = parseMarkdownSections(res.text) as unknown as Prisma.InputJsonValue;
      provider = res.provider;
      model = res.model;
    }

    const ready = await prisma.generatedMaterial.update({
      where: { id: draft.id },
      data: {
        content: contentJson,
        status: "READY",
        provider,
        model,
        errorMessage: null,
      },
    });

    await prisma.learningEvent.create({
      data: {
        userId,
        type: "MATERIAL_GENERATED",
        courseId: resolvedCourseId,
        topicId: resolvedTopicId,
        lessonId: input.lessonId ?? null,
        materialId: ready.id,
        metadata: { materialType: input.type, mode: ctx.mode, provider },
      },
    });

    return sanitizeMaterialForClient(ready);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate material.";
    await prisma.generatedMaterial.update({
      where: { id: draft.id },
      data: {
        status: "FAILED",
        errorMessage: message,
      },
    });

    if (err instanceof AppError) throw err;
    throw new AppError("AI_INVALID_OUTPUT", message);
  }
}

export function sanitizeMaterialForClient<
  T extends { type: MaterialType; content: Prisma.JsonValue },
>(material: T): T {
  if (material.type !== "QUIZ") return material;
  const content = material.content as {
    questions?: {
      prompt: string;
      options: string[];
      correctIndex?: number;
      explanation?: string;
    }[];
  } | null;

  if (!content?.questions) return material;

  return {
    ...material,
    content: {
      questions: content.questions.map((q, idx) => ({
        index: idx,
        prompt: q.prompt,
        options: q.options,
        // Strip correctIndex and explanation before submission
      })),
    } as unknown as Prisma.JsonValue,
  };
}

export async function listUserMaterials(
  userId: string,
  filters?: { type?: MaterialType; courseId?: string }
) {
  return prisma.generatedMaterial.findMany({
    where: {
      userId,
      ...(filters?.type ? { type: filters.type } : {}),
      ...(filters?.courseId ? { courseId: filters.courseId } : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      type: true,
      mode: true,
      title: true,
      status: true,
      errorMessage: true,
      provider: true,
      model: true,
      createdAt: true,
      course: { select: { id: true, slug: true, title: true } },
      topic: { select: { id: true, title: true } },
    },
  });
}

export async function getMaterialForOwner(userId: string, materialId: string) {
  const mat = await prisma.generatedMaterial.findUnique({
    where: { id: materialId },
    include: {
      course: { select: { id: true, slug: true, title: true } },
      topic: { select: { id: true, title: true } },
      lesson: { select: { id: true, title: true } },
    },
  });

  if (!mat || mat.userId !== userId) {
    throw new AppError("NOT_FOUND", "Study material not found.");
  }

  return sanitizeMaterialForClient(mat);
}

export async function getRawMaterialForOwner(
  userId: string,
  materialId: string
) {
  const mat = await prisma.generatedMaterial.findUnique({
    where: { id: materialId },
    include: {
      user: { include: { profile: true } },
      course: { select: { title: true } },
      topic: { select: { title: true } },
    },
  });

  if (!mat || mat.userId !== userId) {
    throw new AppError("NOT_FOUND", "Study material not found.");
  }
  return mat;
}

export async function deleteMaterialForOwner(
  userId: string,
  materialId: string
) {
  const mat = await prisma.generatedMaterial.findUnique({
    where: { id: materialId },
    select: { id: true, userId: true },
  });
  if (!mat || mat.userId !== userId) {
    throw new AppError("NOT_FOUND", "Study material not found.");
  }
  await prisma.generatedMaterial.delete({ where: { id: materialId } });
}

export async function submitMaterialQuizAttempt(
  userId: string,
  materialId: string,
  selectedIndices: number[],
  durationSec = 0,
  timeZone = "Asia/Kolkata"
) {
  const mat = await prisma.generatedMaterial.findUnique({
    where: { id: materialId },
  });

  if (!mat || mat.userId !== userId || mat.type !== "QUIZ") {
    throw new AppError("NOT_FOUND", "Quiz material not found.");
  }

  const content = mat.content as {
    questions?: {
      prompt: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }[];
  };

  const questions = content?.questions ?? [];
  if (questions.length === 0) {
    throw new AppError("VALIDATION", "Quiz contains no questions.");
  }

  let score = 0;
  const breakdown = questions.map((q, idx) => {
    const selectedIndex = selectedIndices[idx] ?? -1;
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) score++;
    return {
      index: idx,
      prompt: q.prompt,
      options: q.options,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const total = questions.length;
  const percentage = Math.round((score / total) * 1000) / 10;

  const attempt = await prisma.quizAttempt.create({
    data: {
      userId,
      materialId: mat.id,
      topicId: mat.topicId,
      score,
      total,
      percentage,
      answers: breakdown.map((b) => ({
        index: b.index,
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
    create: { userId, date: localDate, quizzesTaken: 1 },
  });

  let mastery = null;
  if (mat.topicId) {
    mastery = await recomputeTopicMastery(userId, mat.topicId);
  }

  return {
    attemptId: attempt.id,
    score,
    total,
    percentage,
    breakdown,
    mastery,
  };
}
