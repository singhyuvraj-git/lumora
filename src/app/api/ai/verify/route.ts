import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { AppError } from "@/server/errors";
import { buildLearnerContext, enforceAIQuota } from "@/server/ai/engine";
import { buildSystemPrompt } from "@/server/ai/prompts/system";
import {
  completeAI,
  createProviderById,
  verifySingleProvider,
} from "@/server/ai/registry";
import { AIProviderError, type AIProvider } from "@/server/ai/types";

export const maxDuration = 60;

const verifySchema = z.object({
  provider: z
    .enum(["groq", "gemini", "openai", "anthropic", "openai-compatible"])
    .default("groq"),
  mode: z.enum(["text", "json"]).default("text"),
  simulatePrimaryFailure: z.boolean().default(false),
});

export const POST = route(
  {
    auth: true,
    body: verifySchema,
    rateLimit: { name: "ai_verify", limit: 15, windowSec: 3600, by: "user" },
  },
  async ({ user, body }) => {
    await enforceAIQuota(user!.id, "message");
    const learnerCtx = await buildLearnerContext(user!.id);
    const system = buildSystemPrompt(learnerCtx);

    const samplePrompt =
      body.mode === "json"
        ? 'Respond with strictly valid JSON matching {"topic":"...","academicLevel":"...","explanation":"..."} explaining recursion in 2 concise sentences calibrated to my academic level.'
        : "In two concise sentences tailored strictly to my academic level and learning mode, explain what recursion is with one tiny example.";

    if (body.simulatePrimaryFailure) {
      const targetFallback = createProviderById(body.provider);
      if (!targetFallback || !targetFallback.isConfigured()) {
        throw new AppError(
          "AI_NOT_CONFIGURED",
          `Fallback provider "${body.provider}" is not configured yet.`
        );
      }

      const simulatedRateLimitedPrimary: AIProvider = {
        id: "simulated-primary",
        model: "simulated-429",
        isConfigured: () => true,
        async complete() {
          throw new AIProviderError(
            "simulated-primary",
            "Simulated HTTP 429 rate limit on primary provider",
            { status: 429, retryable: true }
          );
        },
      };

      const start = Date.now();
      const res = await completeAI(
        {
          system,
          messages: [{ role: "user", content: samplePrompt }],
          json: body.mode === "json",
          maxTokens: 1024,
          temperature: 0.2,
        },
        [simulatedRateLimitedPrimary, targetFallback]
      );

      return NextResponse.json({
        ok: true,
        failoverVerified: true,
        provider: res.provider,
        model: res.model,
        latencyMs: Date.now() - start,
        responseText: res.text,
      });
    }

    const res = await verifySingleProvider(body.provider, {
      system,
      prompt: samplePrompt,
      json: body.mode === "json",
    });

    return NextResponse.json({
      ...res,
      failoverVerified: false,
    });
  }
);
