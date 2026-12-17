import "server-only";
import type { LearnerContext } from "../engine";

export function buildIntakePrompt(
  ctx: LearnerContext,
  rawQuery: string,
  answers?: Record<string, string>
): string {
  const answerBlock =
    answers && Object.keys(answers).length > 0
      ? `\n\nClarification Answers provided by student:\n${Object.entries(answers)
          .map(([k, v]) => `- ${k}: ${v}`)
          .join("\n")}`
      : "";

  return `Analyse the student's study request and return ONLY a JSON object matching this exact structure:
{
  "understood": {
    "subject": "string",
    "topic": "string",
    "subtopics": ["string"],
    "academicLevel": "string (calibrated to ${ctx.levelDescription})",
    "syllabusContext": "string (scope appropriate for ${ctx.boardOrProgram || ctx.levelDescription})",
    "assumedPriorKnowledge": "string"
  },
  "missingInformation": [
    {
      "field": "short_snake_case_key",
      "question": "Clear question asking only for critical academic info NOT already in the profile or answers",
      "options": ["Option 1", "Option 2", "Option 3"]
    }
  ],
  "prerequisites": ["string"],
  "scopeNotes": "string explaining what will be covered and what unrelated advanced topics will be excluded",
  "suggestedFormats": ["DETAILED_NOTES", "QUIZ"]
}

RULES:
- Do NOT ask about information already present in the learner profile (${ctx.levelDescription}, ${
    ctx.boardOrProgram ?? "general"
  }) or already answered in Clarification Answers.
- Ask at most 3 missingInformation questions, and return an empty array [] if the request + profile are already clear enough to generate great study material.
- Allowed suggestedFormats values: DETAILED_NOTES, REVISION_NOTES, LECTURE, SLIDES, SUMMARY, PRACTICE_QUESTIONS, QUIZ, FLASHCARDS, SOLVED_EXAMPLES, DEFINITIONS_FORMULAS, REVISION_SHEET, SIMPLE_EXPLANATION, DIAGRAM.

Student's Request:
"""
${rawQuery}
"""${answerBlock}`;
}
