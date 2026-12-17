import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password is too long.")
  .refine((v) => /[A-Za-z]/.test(v), {
    message: "Password must contain at least one letter.",
  })
  .refine((v) => /\d/.test(v), {
    message: "Password must contain at least one digit.",
  });

export const studentCategorySchema = z.enum(["SCHOOL", "COLLEGE"]);
export const learningModeSchema = z.enum(["EXAM", "EXPLORATION"]);
export const objectiveSchema = z.enum([
  "IMPROVE_GRADES",
  "EXAM_PREP",
  "COMPETITIVE_EXAM",
  "EXPLORE",
  "SKILL_BUILDING",
]);

export const materialTypeSchema = z.enum([
  "DETAILED_NOTES",
  "REVISION_NOTES",
  "LECTURE",
  "SLIDES",
  "SUMMARY",
  "PRACTICE_QUESTIONS",
  "QUIZ",
  "FLASHCARDS",
  "SOLVED_EXAMPLES",
  "DEFINITIONS_FORMULAS",
  "REVISION_SHEET",
  "SIMPLE_EXPLANATION",
  "DIAGRAM",
]);

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Please enter your name.").max(80),
    email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
    password: passwordSchema,
    category: studentCategorySchema,
    schoolGrade: z.coerce.number().int().min(6).max(12).nullable().optional(),
    board: z.string().trim().max(60).nullable().optional(),
    collegeYear: z.coerce.number().int().min(1).max(5).nullable().optional(),
    semester: z.coerce.number().int().min(1).max(10).nullable().optional(),
    program: z.string().trim().max(100).nullable().optional(),
    institution: z.string().trim().max(120).nullable().optional(),
    subjects: z
      .array(z.string().trim().min(1).max(60))
      .min(1, "Please select or add at least one subject.")
      .max(12),
    objective: objectiveSchema,
    objectiveNote: z.string().trim().max(300).nullable().optional(),
    preferredFormats: z.array(materialTypeSchema).max(13).optional().default([]),
    priorKnowledge: z.string().trim().max(500).nullable().optional(),
    guardianConsent: z.boolean().optional(),
    timezone: z.string().trim().max(64).optional().default("Asia/Kolkata"),
  })
  .superRefine((data, ctx) => {
    if (data.category === "SCHOOL") {
      if (!data.schoolGrade) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["schoolGrade"],
          message: "Please select your class / grade.",
        });
      }
      if (!data.board || data.board.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["board"],
          message: "Please select your school board.",
        });
      }
      if (!data.guardianConsent) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianConsent"],
          message: "Please confirm a parent or guardian knows and agrees.",
        });
      }
    } else {
      if (!data.collegeYear) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["collegeYear"],
          message: "Please select your college year.",
        });
      }
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: z.string().min(1, "Please enter your password."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, "Invalid reset token."),
  password: passwordSchema,
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  category: studentCategorySchema.optional(),
  schoolGrade: z.coerce.number().int().min(6).max(12).nullable().optional(),
  board: z.string().trim().max(60).nullable().optional(),
  collegeYear: z.coerce.number().int().min(1).max(5).nullable().optional(),
  semester: z.coerce.number().int().min(1).max(10).nullable().optional(),
  program: z.string().trim().max(100).nullable().optional(),
  institution: z.string().trim().max(120).nullable().optional(),
  subjects: z.array(z.string().trim().min(1).max(60)).min(1).max(12).optional(),
  objective: objectiveSchema.optional(),
  objectiveNote: z.string().trim().max(300).nullable().optional(),
  learningMode: learningModeSchema.optional(),
  preferredFormats: z.array(materialTypeSchema).max(13).optional(),
  priorKnowledge: z.string().trim().max(500).nullable().optional(),
  timezone: z.string().trim().max(64).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Please enter your current password."),
  newPassword: passwordSchema,
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Please enter your password to confirm deletion."),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
