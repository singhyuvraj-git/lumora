import "server-only";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { deleteAllUserSessions } from "@/server/auth/session";

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError("NOT_FOUND", "Account not found.");

  const valid = await verifyPassword(currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppError(
      "INVALID_PASSWORD",
      "Your current password is incorrect.",
      { fieldErrors: { currentPassword: "Incorrect current password." } }
    );
  }

  const newHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: newHash },
  });
}

export async function exportUserData(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      profile: true,
      enrollments: {
        include: {
          course: { select: { slug: true, title: true } },
        },
      },
      lessonProgress: true,
      quizAttempts: true,
      topicMasteries: true,
      activityDays: true,
      generatedMaterials: {
        select: {
          id: true,
          type: true,
          mode: true,
          title: true,
          content: true,
          status: true,
          createdAt: true,
        },
      },
      aiConversations: {
        include: { messages: { orderBy: { createdAt: "asc" } } },
      },
      documents: {
        select: {
          id: true,
          title: true,
          sourceType: true,
          charCount: true,
          createdAt: true,
        },
      },
      studySessions: true,
      focusSettings: true,
      leisureSettings: true,
      learningGoals: true,
    },
  });

  if (!user) throw new AppError("NOT_FOUND", "Account not found.");
  return {
    exportedAt: new Date().toISOString(),
    account: user,
  };
}

export async function deleteAccount(userId: string, password: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError("NOT_FOUND", "Account not found.");

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new AppError(
      "INVALID_PASSWORD",
      "That password doesn't match. Please enter your password to confirm deletion.",
      { fieldErrors: { password: "Incorrect password." } }
    );
  }

  await deleteAllUserSessions(userId);
  await prisma.user.delete({ where: { id: userId } });
}
