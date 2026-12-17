import "server-only";
import {
  AIProviderError,
  type AICompleteRequest,
  type AICompleteResponse,
  type AIProvider,
} from "../types";

const TIMEOUT_MS = 90_000;

export class AnthropicProvider implements AIProvider {
  readonly id = "anthropic";
  readonly model: string;
  private readonly apiKey: string;

  constructor() {
    this.apiKey = process.env.ANTHROPIC_API_KEY?.trim() ?? "";
    this.model =
      process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-haiku-latest";
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  async complete(req: AICompleteRequest): Promise<AICompleteResponse> {
    if (!this.isConfigured()) {
      throw new AIProviderError(this.id, "ANTHROPIC_API_KEY is not set.");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const systemPrompt = req.json
        ? `${req.system}\n\nIMPORTANT: Return ONLY a raw valid JSON object with no markdown code fences.`
        : req.system;

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.apiKey,
          "anthropic-version": "2023-06-01",
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: this.model,
          max_tokens: req.maxTokens ?? 4096,
          temperature: req.temperature ?? 0.4,
          system: systemPrompt,
          messages: req.messages,
        }),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        const retryable = res.status === 429 || res.status >= 500;
        throw new AIProviderError(
          this.id,
          `Anthropic returned HTTP ${res.status}${
            errBody ? `: ${errBody.slice(0, 200)}` : ""
          }`,
          { status: res.status, retryable }
        );
      }

      const data = (await res.json()) as {
        content?: { type: string; text?: string }[];
      };

      const text =
        data.content
          ?.filter((c) => c.type === "text")
          .map((c) => c.text ?? "")
          .join("")
          .trim() ?? "";

      if (!text) {
        throw new AIProviderError(
          this.id,
          "Anthropic returned an empty response.",
          { retryable: true }
        );
      }

      return { text, provider: this.id, model: this.model };
    } catch (err) {
      if (err instanceof AIProviderError) throw err;
      const isAbort = err instanceof Error && err.name === "AbortError";
      throw new AIProviderError(
        this.id,
        isAbort
          ? "Anthropic request timed out after 90 seconds."
          : "Network error communicating with Anthropic.",
        { retryable: true }
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
