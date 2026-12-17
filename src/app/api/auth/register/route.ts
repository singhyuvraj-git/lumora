import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { registerSchema } from "@/lib/validation/auth";
import { hashPassword } from "@/server/auth/password";
import { createSession, setSessionCookie } from "@/server/auth/session";
import { defaultModeForObjective } from "@/server/services/profile.service";
import { LEISURE_DEFAULTS } from "@/config/leisure";

export const POST = route(
  {
    body: registerSchema,
    rateLimit: { name: "auth_register", limit: 5, windowSec: 3600, by: "ip" },
  },
  async ({ req, body }) => {
    const existing = await prisma.user.findUnique({
      where: { email: body.email },
      select: { id: true },
    });

    if (existing) {
      throw new AppError(
        "EMAIL_EXISTS",
        "An account with this email already exists. Log in instead?",
        { fieldErrors: { email: "An account with this email already exists." } }
      );
    }

    const passwordHash = await hashPassword(body.password);
    const learningMode = defaultModeForObjective(body.objective);

    // Check if global admin-edited leisure defaults exist in AppSetting
    const appLeisure = await prisma.appSetting.findUnique({
      where: { key: "leisure_defaults" },
    });
    const settingVal = appLeisure?.value as
      | {
          schoolSessionMin?: number;
          schoolDailyMin?: number;
          collegeSessionMin?: number;
          collegeDailyMin?: number;
        }
      | undefined;

    const leisureDefaults =
      body.category === "SCHOOL"
        ? {
            sessionMinutes:
              settingVal?.schoolSessionMin ??
              LEISURE_DEFAULTS.SCHOOL.sessionMinutes,
            dailyMinutes:
              settingVal?.schoolDailyMin ?? LEISURE_DEFAULTS.SCHOOL.dailyMinutes,
          }
        : {
            sessionMinutes:
              settingVal?.collegeSessionMin ??
              LEISURE_DEFAULTS.COLLEGE.sessionMinutes,
            dailyMinutes:
              settingVal?.collegeDailyMin ??
              LEISURE_DEFAULTS.COLLEGE.dailyMinutes,
          };

    const user = await prisma.user.create({
      data: {
        email: body.email,
        name: body.name,
        passwordHash,
        role: "STUDENT",
        profile: {
          create: {
            category: body.category,
            schoolGrade:
              body.category === "SCHOOL" ? (body.schoolGrade ?? null) : null,
            board: body.category === "SCHOOL" ? (body.board ?? null) : null,
            collegeYear:
              body.category === "COLLEGE" ? (body.collegeYear ?? null) : null,
            semester:
              body.category === "COLLEGE" ? (body.semester ?? null) : null,
            program:
              body.category === "COLLEGE" ? (body.program ?? null) : null,
            institution: body.institution ?? null,
            subjects: body.subjects,
            objective: body.objective,
            objectiveNote: body.objectiveNote ?? null,
            learningMode,
            preferredFormats: body.preferredFormats,
            priorKnowledge: body.priorKnowledge ?? null,
            timezone: body.timezone || "Asia/Kolkata",
            guardianConsentAt:
              body.category === "SCHOOL" && body.guardianConsent
                ? new Date()
                : null,
          },
        },
        focusSettings: {
          create: {},
        },
        leisureSettings: {
          create: leisureDefaults,
        },
      },
      include: {
        profile: true,
      },
    });

    const { token, expiresAt } = await createSession(
      user.id,
      req.headers.get("user-agent")
    );
    await setSessionCookie(token, expiresAt);

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          profile: user.profile,
        },
      },
      { status: 201 }
    );
  }
);
