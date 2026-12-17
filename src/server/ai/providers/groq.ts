import "server-only";
import {
  AIProviderError,
  type AICompleteRequest,
  type AICompleteResponse,
} from "../types";
import { OpenAIProvider } from "./openai";

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";
export const DEFAULT_GROQ_BASE_URL = "https://api.groq.com/openai/v1";

export class GroqProvider extends OpenAIProvider {
  constructor(opts?: { apiKey?: string; model?: string; baseUrl?: string }) {
    super({
      id: "groq",
      apiKey: opts?.apiKey ?? (process.env.GROQ_API_KEY?.trim() || ""),
      model: opts?.model ?? (process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL),
      baseUrl:
        opts?.baseUrl ??
        (process.env.GROQ_BASE_URL?.trim() || DEFAULT_GROQ_BASE_URL),
    });
  }

  override async complete(req: AICompleteRequest): Promise<AICompleteResponse> {
    // Reasoning models on Groq (such as openai/gpt-oss-20b) share max_tokens
    // across internal reasoning and final content, so ensure >= 4096 headroom.
    const normalizedReq: AICompleteRequest = {
      ...req,
      maxTokens: Math.max(req.maxTokens ?? 4096, 4096),
    };

    try {
      return await super.complete(normalizedReq);
    } catch (err) {
      // If Groq rejects strict json_object mode because the model wrapped valid
      // JSON in markdown fences, retry once without response_format so our
      // schema validator (stripJsonFences + Zod) can parse it cleanly.
      if (
        req.json &&
        err instanceof AIProviderError &&
        err.status === 400 &&
        err.message.toLowerCase().includes("json_validate_failed")
      ) {
        return await super.complete({ ...normalizedReq, json: false });
      }
      throw err;
    }
  }
}
