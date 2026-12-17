import "server-only";
import {
  AIProviderError,
  type AICompleteRequest,
  type AICompleteResponse,
  type AIProvider,
} from "../types";

const TIMEOUT_MS = 90_000;

export class GeminiProvider implements AIProvider {
  readonly id = "gemini";
  readonly model: string;
  private readonly apiKey: string;

  constructor(opts?: { apiKey?: string; model?: string }) {
    this.apiKey = opts?.apiKey ?? process.env.GEMINI_API_KEY?.trim() ?? "";
    this.model =
      opts?.model ?? (process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash");
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  async complete(req: AICompleteRequest): Promise<AICompleteResponse> {
    if (!this.isConfigured()) {
      throw new AIProviderError(this.id, "GEMINI_API_KEY is not set.");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        this.model
      )}:generateContent?key=${encodeURIComponent(this.apiKey)}`;

      const contents = req.messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

      // Ensure thinking models (like gemini-2.5-flash) have sufficient output
      // token headroom for both internal thinking and visible response content.
      const maxOutputTokens = Math.max(req.maxTokens ?? 4096, 4096);

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: req.system }],
          },
          contents,
          generationConfig: {
            temperature: req.temperature ?? 0.4,
            maxOutputTokens,
            ...(req.json ? { responseMimeType: "application/json" } : {}),
          },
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
            lowerErr.includes("resource_exhausted") ||
            lowerErr.includes("rate"));
        const retryable =
          res.status === 408 ||
          res.status === 429 ||
          res.status >= 500 ||
          isQuota403;
        throw new AIProviderError(
          this.id,
          `Gemini returned HTTP ${res.status}${
            errBody ? `: ${errBody.slice(0, 240)}` : ""
          }`,
          { status: res.status, retryable }
        );
      }

      const data = (await res.json()) as {
        candidates?: {
          content?: { parts?: { text?: string; thought?: boolean }[] };
        }[];
      };

      const text =
        data.candidates?.[0]?.content?.parts
          ?.filter((p) => !p.thought)
          .map((p) => p.text ?? "")
          .join("")
          .trim() ?? "";

      if (!text) {
        throw new AIProviderError(this.id, "Gemini returned an empty response.", {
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
          ? "Gemini request timed out after 90 seconds."
          : "Network error communicating with Gemini.",
        { retryable: true }
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
