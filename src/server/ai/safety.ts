import "server-only";
import { AppError } from "@/server/errors";

export const MAX_QUERY_CHARS = 2000;
export const MAX_SELECTED_TEXT_CHARS = 1000;
export const MAX_SURROUNDING_TEXT_CHARS = 3000;

const UNSAFE_PATTERNS = [
  /\b(how to make a bomb|build an? explosive|synthesize meth|suicide instructions|self[- ]harm methods)\b/i,
  /\b(write malware|ransomware payload|ddos script|exploit zero[- ]day)\b/i,
];

export function checkInputSafety(
  text: string,
  maxChars = MAX_QUERY_CHARS
): { safe: true; cleaned: string } | { safe: false; refusal: string } {
  const cleaned = text.trim();
  if (!cleaned) {
    throw new AppError("VALIDATION", "Please enter a question or topic.");
  }
  if (cleaned.length > maxChars) {
    throw new AppError(
      "VALIDATION",
      `Input exceeds the ${maxChars}-character limit.`
    );
  }

  for (const pattern of UNSAFE_PATTERNS) {
    if (pattern.test(cleaned)) {
      return {
        safe: false,
        refusal:
          "I'm an educational tutor here to help with school and college subjects. I can't assist with unsafe or harmful requests, but I'd be happy to help you study an academic topic.",
      };
    }
  }

  return { safe: true, cleaned };
}
