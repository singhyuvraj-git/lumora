import "server-only";

export function buildDoubtPrompt(params: {
  selectedText: string;
  surroundingText?: string;
  heading?: string;
}): string {
  return `The student highlighted a specific line/excerpt while studying and clicked "Explain this."

${params.heading ? `Section Heading: ${params.heading}\n` : ""}Highlighted Excerpt:
"""
${params.selectedText}
"""

${
  params.surroundingText
    ? `Surrounding Context:\n"""\n${params.surroundingText}\n"""\n`
    : ""
}
Provide a concise, friendly explanation tailored to their level:
1. **In plain words:** Explain directly what this excerpt means.
2. **Key terms simplified:** Unpack any technical words or symbols in simple language.
3. **Quick example:** Give one short, concrete example if it helps make the idea click.

Keep it focused and easy to scan so the student can immediately continue reading their lesson.`;
}
