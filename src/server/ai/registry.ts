import "server-only";
import { AppError } from "@/server/errors";
import {
  AIProviderError,
  type AICompleteRequest,
  type AICompleteResponse,
  type AIProvider,
} from "./types";
import { GeminiProvider } from "./providers/gemini";
import { GroqProvider } from "./providers/groq";
import { OpenAIProvider } from "./providers/openai";
import { AnthropicProvider } from "./providers/anthropic";
import { OpenAICompatibleProvider } from "./providers/openai-compatible";
import { MockProvider } from "./providers/mock";

export function createProviderById(id: string): AIProvider | null {
  switch (id.trim().toLowerCase()) {
    case "gemini":
      return new GeminiProvider();
    case "groq":
      return new GroqProvider();
    case "openai":
      return new OpenAIProvider();
    case "anthropic":
      return new AnthropicProvider();
    case "openai-compatible":
      return new OpenAICompatibleProvider();
    case "mock":
      return new MockProvider();
    default:
      return null;
  }
}

export function getConfiguredProviders(): AIProvider[] {
  const primaryId = process.env.AI_PROVIDER?.trim().toLowerCase() ?? "";
  if (!primaryId) return [];

  const fallbackIds = (process.env.AI_FALLBACK_PROVIDERS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s && s !== primaryId && s !== "mock");

  const ids = [primaryId, ...fallbackIds];
  const providers: AIProvider[] = [];

  for (const id of ids) {
    const p = createProviderById(id);
    if (p && p.isConfigured()) {
      providers.push(p);
    }
  }

  return providers;
}

export function getAIStatus() {
  const primaryRaw = process.env.AI_PROVIDER?.trim().toLowerCase() || null;
  const configured = getConfiguredProviders();
  const groq = new GroqProvider();
  return {
    configured: configured.length > 0,
    primary: configured[0]?.id ?? primaryRaw,
    model: configured[0]?.model ?? null,
    fallbacks: configured.slice(1).map((p) => p.id),
    providers: configured.map((p, idx) => ({
      id: p.id,
      model: p.model,
      role: idx === 0 ? ("primary" as const) : ("fallback" as const),
    })),
    groq: {
      configured: groq.isConfigured(),
      model: groq.model,
      role:
        configured[0]?.id === "groq"
          ? ("primary" as const)
          : configured.some((p) => p.id === "groq")
          ? ("fallback" as const)
          : ("standby" as const),
    },
    mock: configured[0]?.id === "mock",
  };
}

export async function verifySingleProvider(
  providerId: string,
  opts?: { system?: string; prompt?: string; json?: boolean }
): Promise<{
  ok: boolean;
  provider: string;
  model: string;
  latencyMs: number;
  responseText: string;
}> {
  const provider = createProviderById(providerId);
  if (!provider) {
    throw new AppError(
      "VALIDATION",
      `Unknown AI provider "${providerId}". Valid providers: gemini, groq, openai, anthropic, openai-compatible.`
    );
  }
  if (!provider.isConfigured()) {
    throw new AppError(
      "AI_NOT_CONFIGURED",
      `Provider "${provider.id}" is not configured yet. Set its API key in your .env file.`
    );
  }

  const start = Date.now();
  const res = await provider.complete({
    system:
      opts?.system ??
      "You are Lumora's academic AI tutor. Follow the student's academic level strictly and be concise.",
    messages: [
      {
        role: "user",
        content:
          opts?.prompt ??
          (opts?.json
            ? 'Explain Binary Search Trees for a 2nd-year Computer Science student in strictly valid JSON: {"topic":"Binary Search Trees","level":"College Year 2","keyIdea":"..."}'
            : "In two concise sentences appropriate for a Class 10 school student, explain what the discriminant of a quadratic equation tells us."),
      },
    ],
    json: opts?.json ?? false,
    maxTokens: 1024,
    temperature: 0.2,
  });

  return {
    ok: true,
    provider: res.provider,
    model: res.model,
    latencyMs: Date.now() - start,
    responseText: res.text,
  };
}

export async function completeAI(
  req: AICompleteRequest,
  providersOverride?: AIProvider[]
): Promise<AICompleteResponse> {
  const providers = providersOverride ?? getConfiguredProviders();

  if (providers.length === 0) {
    throw new AppError(
      "AI_NOT_CONFIGURED",
      "No AI provider is configured yet. Add an API key (GEMINI_API_KEY, GROQ_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY, or OPENAI_COMPATIBLE_*) and set AI_PROVIDER in your .env file."
    );
  }

  let lastError: Error | null = null;

  for (let i = 0; i < providers.length; i++) {
    const provider = providers[i];
    try {
      return await provider.complete(req);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      const isRetryable =
        err instanceof AIProviderError ? err.retryable : false;
      const hasNext = i < providers.length - 1;
      if (isRetryable && hasNext) {
        const nextProvider = providers[i + 1];
        const statusInfo =
          err instanceof AIProviderError && err.status
            ? `HTTP ${err.status}`
            : "transient error";
        console.warn(
          `[AI Failover] Provider "${provider.id}" (${provider.model}) failed (${statusInfo}). Automatically falling back to "${nextProvider.id}" (${nextProvider.model}).`
        );
        continue;
      }
      break;
    }
  }

  throw new AppError(
    "AI_PROVIDER_ERROR",
    lastError?.message ||
      "The configured AI provider could not complete this request right now."
  );
}
