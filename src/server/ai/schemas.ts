import { z } from "zod";
import { materialTypeSchema } from "@/lib/validation/auth";

export const intakeResponseSchema = z.object({
  understood: z.object({
    subject: z.string().min(1),
    topic: z.string().min(1),
    subtopics: z.array(z.string().min(1)).default([]),
    academicLevel: z.string().min(1),
    syllabusContext: z.string().min(1),
    assumedPriorKnowledge: z.string().default(""),
  }),
  missingInformation: z
    .array(
      z.object({
        field: z.string().min(1),
        question: z.string().min(1),
        options: z.array(z.string().min(1)).optional(),
      })
    )
    .max(3)
    .default([]),
  prerequisites: z.array(z.string()).default([]),
  scopeNotes: z.string().default(""),
  suggestedFormats: z
    .array(materialTypeSchema)
    .default(["DETAILED_NOTES", "QUIZ"]),
});

export const slidesContentSchema = z.object({
  slides: z
    .array(
      z.object({
        title: z.string().min(1),
        bullets: z.array(z.string().min(1)).min(1),
        notes: z.string().optional(),
        mermaid: z.string().optional(),
      })
    )
    .min(2)
    .max(20),
});

export const quizContentSchema = z.object({
  questions: z
    .array(
      z.object({
        prompt: z.string().min(1),
        options: z.array(z.string().min(1)).length(4),
        correctIndex: z.number().int().min(0).max(3),
        explanation: z.string().min(1),
      })
    )
    .min(5)
    .max(10),
});

export const flashcardsContentSchema = z.object({
  cards: z
    .array(
      z.object({
        front: z.string().min(1),
        back: z.string().min(1),
      })
    )
    .min(3)
    .max(30),
});

export const practiceContentSchema = z.object({
  questions: z
    .array(
      z.object({
        prompt: z.string().min(1),
        difficulty: z.string().default("Medium"),
        hint: z.string().min(1),
        solutionMarkdown: z.string().min(1),
      })
    )
    .min(2)
    .max(15),
});

export interface MarkdownSection {
  heading: string;
  markdown: string;
}

export function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) return fenced[1].trim();
  return trimmed;
}

export function parseMarkdownSections(rawMarkdown: string): {
  rawMarkdown: string;
  sections: MarkdownSection[];
} {
  const cleaned = rawMarkdown.trim();
  const lines = cleaned.split(/\r?\n/);
  const sections: MarkdownSection[] = [];
  let currentHeading = "Overview";
  let buffer: string[] = [];

  for (const line of lines) {
    const h2Match = line.match(/^##\s+(.+)$/);
    if (h2Match) {
      if (buffer.join("\n").trim().length > 0) {
        sections.push({
          heading: currentHeading,
          markdown: buffer.join("\n").trim(),
        });
      }
      currentHeading = h2Match[1].trim();
      buffer = [];
    } else {
      buffer.push(line);
    }
  }

  if (buffer.join("\n").trim().length > 0) {
    sections.push({
      heading: currentHeading,
      markdown: buffer.join("\n").trim(),
    });
  }

  if (sections.length === 0) {
    sections.push({ heading: "Study Material", markdown: cleaned });
  }

  return { rawMarkdown: cleaned, sections };
}

export async function parseJsonWithRetry<S extends z.ZodTypeAny>(
  schema: S,
  generate: (retryErrorFeedback?: string) => Promise<{
    text: string;
    provider: string;
    model: string;
  }>
): Promise<{ data: z.infer<S>; provider: string; model: string }> {
  const first = await generate(undefined);
  const firstAttempt = tryValidateJson(schema, first.text);
  if (firstAttempt.ok) {
    return {
      data: firstAttempt.data,
      provider: first.provider,
      model: first.model,
    };
  }

  // One retry feeding back the validation error
  const second = await generate(firstAttempt.errorSummary);
  const secondAttempt = tryValidateJson(schema, second.text);
  if (secondAttempt.ok) {
    return {
      data: secondAttempt.data,
      provider: second.provider,
      model: second.model,
    };
  }

  throw new Error(
    `AI returned invalid structured output: ${secondAttempt.errorSummary}`
  );
}

function tryValidateJson<S extends z.ZodTypeAny>(
  schema: S,
  rawText: string
): { ok: true; data: z.infer<S> } | { ok: false; errorSummary: string } {
  const stripped = stripJsonFences(rawText);
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripped);
  } catch (e) {
    return {
      ok: false,
      errorSummary: `Invalid JSON syntax: ${
        e instanceof Error ? e.message : "parse error"
      }`,
    };
  }

  const res = schema.safeParse(parsed);
  if (!res.success) {
    return {
      ok: false,
      errorSummary: res.error.issues
        .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
        .join("; "),
    };
  }

  return { ok: true, data: res.data };
}
