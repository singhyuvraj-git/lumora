import "server-only";
import {
  AIProviderError,
  type AICompleteRequest,
  type AICompleteResponse,
  type AIProvider,
} from "../types";

export const MOCK_PREFIX = "[MOCK OUTPUT – no real AI configured]";

export class MockProvider implements AIProvider {
  readonly id = "mock";
  readonly model = "lumora-mock-v1";

  isConfigured(): boolean {
    return (
      process.env.AI_PROVIDER === "mock" &&
      process.env.NODE_ENV !== "production"
    );
  }

  async complete(req: AICompleteRequest): Promise<AICompleteResponse> {
    if (!this.isConfigured()) {
      throw new AIProviderError(
        this.id,
        "Mock AI provider is not allowed in production."
      );
    }

    const lastUser =
      [...req.messages].reverse().find((m) => m.role === "user")?.content ??
      "General Topic";

    const shortTopic =
      lastUser
        .replace(/[\r\n]+/g, " ")
        .slice(0, 60)
        .trim() || "Selected Topic";

    if (req.json) {
      if (req.schemaHint === "intake") {
        const hasAnswers = lastUser.includes("Clarification Answers:");
        return {
          provider: this.id,
          model: this.model,
          text: JSON.stringify({
            understood: {
              subject: "Computer Science / General Studies",
              topic: shortTopic,
              subtopics: ["Core Concepts", "Operations & Properties", "Worked Examples"],
              academicLevel: "Matched to student profile",
              syllabusContext: `${MOCK_PREFIX} Aligned to your registered academic level.`,
              assumedPriorKnowledge: "Foundational concepts from preceding term",
            },
            missingInformation: hasAnswers
              ? []
              : [
                  {
                    field: "depth_focus",
                    question:
                      "Which aspect of this topic do you want to focus on first?",
                    options: [
                      "Core definitions & intuition",
                      "Step-by-step problem solving",
                      "Exam revision & common pitfalls",
                    ],
                  },
                ],
            prerequisites: ["Basic terminology", "Introductory examples"],
            scopeNotes: `${MOCK_PREFIX} Scoped appropriately without unrelated advanced material.`,
            suggestedFormats: ["DETAILED_NOTES", "QUIZ", "FLASHCARDS"],
          }),
        };
      }

      if (req.schemaHint === "slides") {
        return {
          provider: this.id,
          model: this.model,
          text: JSON.stringify({
            slides: [
              {
                title: `${MOCK_PREFIX} Introduction to ${shortTopic}`,
                bullets: [
                  "Why this concept matters in your syllabus",
                  "Core intuition before formal notation",
                  "Key conditions to check first",
                ],
                notes: "Begin by connecting the topic to everyday structure.",
              },
              {
                title: "Structure & Visual Flow",
                bullets: [
                  "Inputs transform step by step",
                  "Invariants hold before and after each step",
                ],
                mermaid:
                  'flowchart LR\n  A["Input"] --> B["Core Rule"] --> C["Verified Output"]',
                notes: "Walk through each arrow slowly.",
              },
              {
                title: "Key Takeaways",
                bullets: [
                  "📌 Memorise: Core definition and boundary case",
                  "💡 Understand: Why the invariant prevents errors",
                ],
              },
            ],
          }),
        };
      }

      if (req.schemaHint === "quiz") {
        return {
          provider: this.id,
          model: this.model,
          text: JSON.stringify({
            questions: [
              {
                prompt: `${MOCK_PREFIX} Which statement best describes the primary invariant of this topic?`,
                options: [
                  "It holds at every valid state transition",
                  "It only applies to empty inputs",
                  "It ignores boundary conditions",
                  "It requires exponential space",
                ],
                correctIndex: 0,
                explanation: `${MOCK_PREFIX} Core invariants hold across all valid transitions.`,
              },
              {
                prompt: "What should you verify first when solving an exam problem on this concept?",
                options: [
                  "Guess the final numerical value",
                  "Check prerequisites and base cases",
                  "Skip writing intermediate steps",
                  "Assume unsorted data is sorted",
                ],
                correctIndex: 1,
                explanation: "Checking base cases and hypotheses prevents invalid formula application.",
              },
              {
                prompt: "How does breaking the problem into sub-steps improve accuracy?",
                options: [
                  "It increases errors",
                  "It isolates each algebraic or logical transformation",
                  "It changes the final answer",
                  "It removes the need for verification",
                ],
                correctIndex: 1,
                explanation: "Stepwise decomposition makes each step easy to verify.",
              },
              {
                prompt: "When is a diagram helpful for this topic?",
                options: [
                  "Only for decoration",
                  "When visualising structure, flow, or state changes",
                  "Never in technical subjects",
                  "To replace definitions completely",
                ],
                correctIndex: 1,
                explanation: "Diagrams clarify structural relationships and control flow.",
              },
              {
                prompt: "Which revision habit leads to the strongest retention?",
                options: [
                  "Passive re-reading only",
                  "Active recall with practice questions and spaced review",
                  "Cramming without examples",
                  "Skipping error analysis",
                ],
                correctIndex: 1,
                explanation: "Active recall tests retrieval rather than mere familiarity.",
              },
            ],
          }),
        };
      }

      if (req.schemaHint === "flashcards") {
        return {
          provider: this.id,
          model: this.model,
          text: JSON.stringify({
            cards: [
              {
                front: `${MOCK_PREFIX} Core Definition`,
                back: "A concise statement of the fundamental rule and when it applies.",
              },
              {
                front: "Base Case / Boundary Check",
                back: "Always test zero, single-element, or equality boundaries first.",
              },
              {
                front: "Common Exam Pitfall",
                back: "Applying a shortcut formula without verifying its preconditions.",
              },
            ],
          }),
        };
      }

      if (req.schemaHint === "practice") {
        return {
          provider: this.id,
          model: this.model,
          text: JSON.stringify({
            questions: [
              {
                prompt: `${MOCK_PREFIX} Work through a foundational example of ${shortTopic} and verify your result.`,
                difficulty: "Easy",
                hint: "Start by writing down the known quantities and the governing definition.",
                solutionMarkdown:
                  "1. State the definition clearly.\n2. Substitute the given values.\n3. Verify the boundary condition holds.",
              },
              {
                prompt: "Analyse what happens at the boundary or degenerate case.",
                difficulty: "Medium",
                hint: "Test the smallest valid input.",
                solutionMarkdown:
                  "At the smallest valid input, the base condition triggers directly in $O(1)$ steps.",
              },
            ],
          }),
        };
      }
    }

    // Markdown response (notes, lecture, summary, doubts, tutor)
    return {
      provider: this.id,
      model: this.model,
      text: `${MOCK_PREFIX}

## Core Explanation

Here is a clear, level-appropriate breakdown of **${shortTopic}**:

- **💡 Understand:** Focus on *why* each step follows from the definition rather than memorising isolated steps.
- **📌 Memorise:** Keep the core formula $f(n) = O(n \\log n)$ and its preconditions ready for quick recall.

\`\`\`mermaid
flowchart LR
  Start["Concept Prompt"] --> Step1["Identify Academic Level"]
  Step1 --> Step2["Apply Core Rule"]
  Step2 --> Result["Clear Solution"]
\`\`\`

## Simple Worked Example

Suppose we apply this principle to a small input of size $n = 4$:
1. Identify the given values and target unknown.
2. Apply the transformation step by step.
3. Double-check the result against the original condition.`,
    };
  }
}
