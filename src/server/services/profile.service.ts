import "server-only";
import type { LearningMode, Objective } from "@prisma/client";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import type { ProfileUpdateInput } from "@/lib/validation/auth";

export function defaultModeForObjective(objective: Objective): LearningMode {
  if (
    objective === "IMPROVE_GRADES" ||
    objective === "EXAM_PREP" ||
    objective === "COMPETITIVE_EXAM"
  ) {
    return "EXAM";
  }
  return "EXPLORATION";
}

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      profile: true,
    },
  });
  if (!user) throw new AppError("NOT_FOUND", "User not found.");
  return user;
}

export async function updateProfile(userId: string, input: ProfileUpdateInput) {
  const existing = await prisma.studentProfile.findUnique({
    where: { userId },
  });
  if (!existing) throw new AppError("NOT_FOUND", "Student profile not found.");

  const { name, ...profileFields } = input;

  await prisma.$transaction(async (tx) => {
    if (name !== undefined) {
      await tx.user.update({
        where: { id: userId },
        data: { name },
      });
    }

    const nextCategory = profileFields.category ?? existing.category;
    await tx.studentProfile.update({
      where: { userId },
      data: {
        ...profileFields,
        ...(nextCategory === "SCHOOL"
          ? {
              collegeYear: null,
              semester: null,
              program: null,
            }
          : {
              schoolGrade: null,
              board: null,
            }),
      },
    });
  });

  return getProfile(userId);
}
