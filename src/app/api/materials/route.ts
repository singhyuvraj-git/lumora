import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import {
  learningModeSchema,
  materialTypeSchema,
} from "@/lib/validation/auth";
import {
  generateStudyMaterial,
  listUserMaterials,
} from "@/server/services/material.service";

export const maxDuration = 120;

const listQuerySchema = z.object({
  type: materialTypeSchema.optional(),
  courseId: z.string().optional(),
});

export const GET = route(
  { auth: true, query: listQuerySchema },
  async ({ user, query }) => {
    const materials = await listUserMaterials(user!.id, query);
    return NextResponse.json({ materials });
  }
);

const createMaterialSchema = z.object({
  type: materialTypeSchema,
  studyRequestId: z.string().nullable().optional(),
  lessonId: z.string().nullable().optional(),
  topicId: z.string().nullable().optional(),
  customTitle: z.string().max(150).nullable().optional(),
  understoodOverride: z
    .object({
      subject: z.string().optional(),
      topic: z.string().optional(),
      subtopics: z.array(z.string()).optional(),
      syllabusContext: z.string().optional(),
    })
    .nullable()
    .optional(),
  mode: learningModeSchema.nullable().optional(),
});

export const POST = route(
  { auth: true, body: createMaterialSchema },
  async ({ user, body }) => {
    const material = await generateStudyMaterial(user!.id, body);
    return NextResponse.json({ material }, { status: 201 });
  }
);
