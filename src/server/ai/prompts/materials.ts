import "server-only";
import type { MaterialType } from "@prisma/client";
import type { LearnerContext } from "../engine";

export function isJsonMaterialType(type: MaterialType): boolean {
  return (
    type === "SLIDES" ||
    type === "QUIZ" ||
    type === "FLASHCARDS" ||
    type === "PRACTICE_QUESTIONS"
  );
}

export function buildMaterialGenerationPrompt(
  type: MaterialType,
  ctx: LearnerContext,
  topicBrief: string,
  retryErrorFeedback?: string
): string {
  const retryNotice = retryErrorFeedback
    ? `\n\nPREVIOUS OUTPUT FAILED VALIDATION (${retryErrorFeedback}). Fix the JSON schema strictly and output ONLY valid JSON.`
    : "";

  const refExcerpt = ctx.lessonExcerpt
    ? `\n\nReference Lesson Content:\n"""\n${ctx.lessonExcerpt}\n"""`
    : "";

  switch (type) {
    case "SLIDES":
      return `Create presentation-style learning slides for: ${topicBrief}.
Return ONLY a valid JSON object matching:
{
  "slides": [
    {
      "title": "Slide title",
      "bullets": ["Concise point 1", "Concise point 2"],
      "notes": "Optional speaker explanation",
      "mermaid": "Optional valid mermaid diagram code (no triple backticks) ONLY if genuinely helpful"
    }
  ]
}
Include 5 to 8 well-paced slides.${refExcerpt}${retryNotice}`;

    case "QUIZ":
      return `Create a multiple-choice quiz (5 to 8 questions) for: ${topicBrief}.
Return ONLY a valid JSON object matching:
{
  "questions": [
    {
      "prompt": "Clear question stem",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Clear explanation of why the correct option holds and why common distractors fail"
    }
  ]
}
Ensure exactly 4 options per question and correctIndex in 0..3.${refExcerpt}${retryNotice}`;

    case "FLASHCARDS":
      return `Create 8 to 12 active-recall flashcards for: ${topicBrief}.
Return ONLY a valid JSON object matching:
{
  "cards": [
    {
      "front": "Focused question, term, or prompt",
      "back": "Crisp, accurate answer or formula"
    }
  ]
}${refExcerpt}${retryNotice}`;

    case "PRACTICE_QUESTIONS":
      return `Create 4 to 6 progressive practice questions with hints and full step-by-step solutions for: ${topicBrief}.
Return ONLY a valid JSON object matching:
{
  "questions": [
    {
      "prompt": "Problem statement",
      "difficulty": "Easy | Medium | Hard",
      "hint": "Nudge without giving away the answer",
      "solutionMarkdown": "Complete step-by-step solution using Markdown and KaTeX $...$"
    }
  ]
}${refExcerpt}${retryNotice}`;

    case "DETAILED_NOTES":
      return `Write comprehensive, chapter-organised study notes on: ${topicBrief}.
Organise into clear \`##\` section headings (Prerequisites & Intuition, Core Concepts, Worked Examples, Key Takeaways). Include a Mermaid diagram ONLY if it genuinely clarifies structure or flow.${refExcerpt}`;

    case "REVISION_NOTES":
      return `Write concise, high-yield revision notes on: ${topicBrief}.
Organise with \`##\` headings, crisp bullet points, key conditions, and common exam mistakes to avoid.${refExcerpt}`;

    case "LECTURE":
      return `Write an engaging, conversational lecture-style walkthrough on: ${topicBrief}, as an experienced teacher guiding the student step by step. Organise into \`##\` sections with intuitive analogies and checkpoints.${refExcerpt}`;

    case "SUMMARY":
      return `Write a clear 3-minute topic summary on: ${topicBrief} using \`##\` sections: Big Picture, Core Rules, and When to Use What.${refExcerpt}`;

    case "SOLVED_EXAMPLES":
      return `Create 3 to 5 step-by-step solved examples on: ${topicBrief}, progressing from foundational to exam-level. Use \`##\` headings for each example, showing Given, Strategy, Step-by-Step Working, and Verification.${refExcerpt}`;

    case "DEFINITIONS_FORMULAS":
      return `Compile an organised reference sheet of important definitions, theorems, and formulas for: ${topicBrief}. Use \`##\` sections, Markdown tables where helpful, and state variable meanings and validity conditions.${refExcerpt}`;

    case "REVISION_SHEET":
      return `Create a compact one-page pre-exam revision cheat sheet for: ${topicBrief}. Organise with \`##\` sections: Must-Know Formulas/Facts, Decision Rules, and Top Exam Traps.${refExcerpt}`;

    case "SIMPLE_EXPLANATION":
      return `Explain ${topicBrief} in plain, everyday language without intimidating jargon. Use \`##\` sections: Plain-English Idea, Concrete Analogy, Step-by-Step Walkthrough, and Quick Check.${refExcerpt}`;

    case "DIAGRAM":
      return `Explain ${topicBrief} visually using 1 or 2 accurate \`\`\`mermaid\`\`\` diagrams (flowchart, sequenceDiagram, or stateDiagram-v2 with quoted labels) paired with \`##\` sections walking through every node and transition clearly.${refExcerpt}`;
  }
}
