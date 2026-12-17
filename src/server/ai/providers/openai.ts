import "server-only";
import {
  AIProviderError,
  type AICompleteRequest,
  type AICompleteResponse,
  type AIProvider,
} from "../types";

const TIMEOUT_MS = 90_000;

export class OpenAIProvider implements AIProvider {
  readonly id: string;
  readonly model: string;
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(opts?: {
    id?: string;
    apiKey?: string;
    model?: string;
    baseUrl?: string;
  }) {
    this.id = opts?.id ?? "openai";
    this.apiKey = opts?.apiKey ?? process.env.OPENAI_API_KEY?.trim() ?? "";
    this.model = opts?.model ?? (process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini");
    this.baseUrl = (
      opts?.baseUrl ??
      (process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1")
    ).replace(/\/$/, "");
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0 && this.baseUrl.length > 0 && this.model.length > 0;
  }

  async complete(req: AICompleteRequest): Promise<AICompleteResponse> {
    if (!this.isConfigured()) {
      throw new AIProviderError(this.id, `${this.id} API key or base URL is not configured.`);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: this.model,
          temperature: req.temperature ?? 0.4,
          max_tokens: req.maxTokens ?? 4096,
          ...(req.json ? { response_format: { type: "json_object" } } : {}),
          messages: [
            { role: "system", content: req.system },
            ...req.messages,
          ],
        }),
      });

      if (!res.ok) {
        const rawErrBody = await res.text().catch(() => "");
        const errBody = this.apiKey
          ? rawErrBody.replaceAll(this.apiKey, "[REDACTED]")
          : rawErrBody;
        const lowerErr = errBody.toLowerCase();
        const isQuota403 =
          res.status === 403 &&
          (lowerErr.includes("quota") ||
            lowerErr.includes("rate") ||
            lowerErr.includes("limit"));
        const retryable =
          res.status === 408 ||
          res.status === 429 ||
          res.status >= 500 ||
          isQuota403;
        throw new AIProviderError(
          this.id,
          `${this.id} returned HTTP ${res.status}${
            errBody ? `: ${errBody.slice(0, 240)}` : ""
          }`,
          { status: res.status, retryable }
        );
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };

      const rawText = data.choices?.[0]?.message?.content?.trim() ?? "";
      const text = rawText.replace(/^<think>[\s\S]*?<\/think>\s*/i, "").trim();
      if (!text) {
        throw new AIProviderError(this.id, `${this.id} returned an empty response.`, {
          retryable: true,
        });
      }

      return { text, provider: this.id, model: this.model };
    } catch (err) {
      if (err instanceof AIProviderError) throw err;
      const isAbort = err instanceof Error && err.name === "AbortError";
      throw new AIProviderError(
        this.id,
        isAbort
          ? `${this.id} request timed out after 90 seconds.`
          : `Network error communicating with ${this.id}.`,
        { retryable: true }
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
