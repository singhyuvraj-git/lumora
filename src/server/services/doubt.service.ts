import "server-only";
import type { ConversationKind } from "@prisma/client";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import {
  checkInputSafety,
  MAX_QUERY_CHARS,
  MAX_SELECTED_TEXT_CHARS,
  MAX_SURROUNDING_TEXT_CHARS,
} from "@/server/ai/safety";
import { buildLearnerContext, enforceAIQuota } from "@/server/ai/engine";
import { completeAI } from "@/server/ai/registry";
import { buildSystemPrompt } from "@/server/ai/prompts/system";
import { buildDoubtPrompt } from "@/server/ai/prompts/doubt";
import { recomputeTopicMastery } from "./mastery.service";

export interface DoubtSourceInput {
  type: "lesson" | "material" | "document";
  id: string;
}

export async function askInlineDoubt(
  userId: string,
  input: {
    source: DoubtSourceInput;
    selectedText: string;
    surroundingText?: string;
    heading?: string;
  }
) {
  const safety = checkInputSafety(input.selectedText, MAX_SELECTED_TEXT_CHARS);
  if (!safety.safe) {
    throw new AppError("VALIDATION", safety.refusal);
  }

  let lessonId: string | null = null;
  let materialId: string | null = null;
  let documentId: string | null = null;
  let topicId: string | null = null;
  let courseId: string | null = null;

  if (input.source.type === "lesson") {
    const lesson = await prisma.lesson.findUnique({
      where: { id: input.source.id },
      include: { topic: true },
    });
    if (!lesson) throw new AppError("NOT_FOUND", "Lesson not found.");
    const enr = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId: lesson.topic.courseId } },
    });
    if (!enr) {
      throw new AppError(
        "NOT_ENROLLED",
        "Please enroll in this course to ask doubts on its lessons."
      );
    }
    lessonId = lesson.id;
    topicId = lesson.topic.id;
    courseId = lesson.topic.courseId;
  } else if (input.source.type === "material") {
    const mat = await prisma.generatedMaterial.findUnique({
      where: { id: input.source.id },
    });
    if (!mat || mat.userId !== userId) {
      throw new AppError("NOT_FOUND", "Study material not found.");
    }
    materialId = mat.id;
    topicId = mat.topicId;
    courseId = mat.courseId;
  } else {
    const doc = await prisma.userDocument.findUnique({
      where: { id: input.source.id },
    });
    if (!doc || doc.userId !== userId) {
      throw new AppError("NOT_FOUND", "Document not found.");
    }
    documentId = doc.id;
  }

  await enforceAIQuota(userId, "message");

  const ctx = await buildLearnerContext(userId, {
    courseId,
    topicId,
    lessonId,
  });

  const cleanSurrounding = input.surroundingText
    ? input.surroundingText.trim().slice(0, MAX_SURROUNDING_TEXT_CHARS)
    : undefined;

  const prompt = buildDoubtPrompt({
    selectedText: safety.cleaned,
    surroundingText: cleanSurrounding,
    heading: input.heading?.trim().slice(0, 140),
  });

  const aiRes = await completeAI({
    system: buildSystemPrompt(ctx),
    messages: [{ role: "user", content: prompt }],
    maxTokens: 1200,
  });

  const title =
    safety.cleaned.replace(/\s+/g, " ").slice(0, 72) || "Inline Doubt";

  const conversation = await prisma.aIConversation.create({
    data: {
      userId,
      kind: "DOUBT",
      title,
      lessonId,
      materialId,
      documentId,
      anchorText: safety.cleaned,
      contextText: cleanSurrounding ?? null,
      messages: {
        create: [
          {
            role: "USER",
            content: `Explain this: "${safety.cleaned}"`,
          },
          {
            role: "ASSISTANT",
            content: aiRes.text,
            provider: aiRes.provider,
          },
        ],
      },
    },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
    },
  });

  await prisma.learningEvent.create({
    data: {
      userId,
      type: "DOUBT_ASKED",
      courseId,
      topicId,
      lessonId,
      materialId,
    },
  });

  if (topicId) {
    await recomputeTopicMastery(userId, topicId);
  }

  return {
    conversation,
    topicId,
    provider: aiRes.provider,
  };
}

export async function startTutorConversation(
  userId: string,
  input: {
    message: string;
    courseId?: string | null;
    topicId?: string | null;
  }
) {
  const safety = checkInputSafety(input.message, MAX_QUERY_CHARS);
  if (!safety.safe) {
    throw new AppError("VALIDATION", safety.refusal);
  }

  await enforceAIQuota(userId, "message");

  const ctx = await buildLearnerContext(userId, {
    courseId: input.courseId,
    topicId: input.topicId,
  });

  const aiRes = await completeAI({
    system: buildSystemPrompt(ctx),
    messages: [{ role: "user", content: safety.cleaned }],
    maxTokens: 2048,
  });

  const conversation = await prisma.aIConversation.create({
    data: {
      userId,
      kind: "TUTOR",
      title: safety.cleaned.replace(/\s+/g, " ").slice(0, 72),
      messages: {
        create: [
          { role: "USER", content: safety.cleaned },
          {
            role: "ASSISTANT",
            content: aiRes.text,
            provider: aiRes.provider,
          },
        ],
      },
    },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
    },
  });

  return { conversation, provider: aiRes.provider };
}

export async function sendConversationFollowUp(
  userId: string,
  conversationId: string,
  message: string
) {
  const conv = await prisma.aIConversation.findUnique({
    where: { id: conversationId },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!conv || conv.userId !== userId) {
    throw new AppError("NOT_FOUND", "Conversation not found.");
  }

  const safety = checkInputSafety(message, MAX_QUERY_CHARS);
  if (!safety.safe) {
    throw new AppError("VALIDATION", safety.refusal);
  }

  await enforceAIQuota(userId, "message");

  const ctx = await buildLearnerContext(userId, {
    lessonId: conv.lessonId,
  });

  const anchorBlock = conv.anchorText
    ? `\n\nANCHOR EXCERPT UNDER DISCUSSION:\n"""\n${conv.anchorText}\n"""${
        conv.contextText
          ? `\nSURROUNDING CONTEXT:\n"""\n${conv.contextText}\n"""`
          : ""
      }`
    : "";

  const recentHistory = conv.messages.slice(-10).map((m) => ({
    role: (m.role === "ASSISTANT" ? "assistant" : "user") as
      | "user"
      | "assistant",
    content: m.content,
  }));

  const aiRes = await completeAI({
    system: buildSystemPrompt(ctx) + anchorBlock,
    messages: [...recentHistory, { role: "user", content: safety.cleaned }],
    maxTokens: 1600,
  });

  const [, assistantMsg] = await prisma.$transaction([
    prisma.aIMessage.create({
      data: {
        conversationId: conv.id,
        role: "USER",
        content: safety.cleaned,
      },
    }),
    prisma.aIMessage.create({
      data: {
        conversationId: conv.id,
        role: "ASSISTANT",
        content: aiRes.text,
        provider: aiRes.provider,
      },
    }),
    prisma.aIConversation.update({
      where: { id: conv.id },
      data: { updatedAt: new Date() },
    }),
  ]);

  return {
    assistantMessage: assistantMsg,
    provider: aiRes.provider,
  };
}

export async function getConversationForOwner(
  userId: string,
  conversationId: string
) {
  const conv = await prisma.aIConversation.findUnique({
    where: { id: conversationId },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
      lesson: { select: { id: true, title: true } },
      material: { select: { id: true, title: true } },
      document: { select: { id: true, title: true } },
    },
  });

  if (!conv || conv.userId !== userId) {
    throw new AppError("NOT_FOUND", "Conversation not found.");
  }

  return conv;
}

export async function listUserConversations(
  userId: string,
  kind?: ConversationKind
) {
  return prisma.aIConversation.findMany({
    where: {
      userId,
      ...(kind ? { kind } : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: 40,
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      lesson: { select: { id: true, title: true } },
      material: { select: { id: true, title: true } },
      document: { select: { id: true, title: true } },
    },
  });
}

export async function markTopicOrLessonConfusing(
  userId: string,
  input: { lessonId?: string; topicId?: string }
) {
  let topicId = input.topicId ?? null;
  let courseId: string | null = null;

  if (input.lessonId) {
    const lesson = await prisma.lesson.findUnique({
      where: { id: input.lessonId },
      include: { topic: true },
    });
    if (!lesson) throw new AppError("NOT_FOUND", "Lesson not found.");
    topicId = lesson.topic.id;
    courseId = lesson.topic.courseId;
  } else if (topicId) {
    const topic = await prisma.topic.findUnique({ where: { id: topicId } });
    if (!topic) throw new AppError("NOT_FOUND", "Topic not found.");
    courseId = topic.courseId;
  }

  await prisma.learningEvent.create({
    data: {
      userId,
      type: "MARKED_CONFUSING",
      courseId,
      topicId,
      lessonId: input.lessonId ?? null,
    },
  });

  if (topicId) {
    await recomputeTopicMastery(userId, topicId);
  }

  return { ok: true };
}
