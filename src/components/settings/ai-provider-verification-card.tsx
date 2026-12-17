"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck, Zap } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ProviderStatusSummary {
  configured: boolean;
  primary: string | null;
  model: string | null;
  fallbacks: string[];
  providers?: { id: string; model: string; role: "primary" | "fallback" }[];
  groq?: {
    configured: boolean;
    model: string;
    role: "primary" | "fallback" | "standby";
  };
  mock: boolean;
}

interface VerifyResponse {
  ok: boolean;
  failoverVerified: boolean;
  provider: string;
  model: string;
  latencyMs: number;
  responseText: string;
}

export function AIProviderVerificationCard({
  status,
}: {
  status: ProviderStatusSummary;
}) {
  const [testing, setTesting] = useState<"groq" | "failover" | null>(null);
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function runCheck(kind: "groq" | "failover") {
    setTesting(kind);
    setErrorMsg(null);
    setResult(null);
    try {
      const res = await apiFetch<VerifyResponse>("/api/ai/verify", {
        method: "POST",
        json: {
          provider: "groq",
          mode: "text",
          simulatePrimaryFailure: kind === "failover",
        },
      });
      setResult(res);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : "Could not verify Groq provider right now."
      );
    } finally {
      setTesting(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-teal" />
            AI Providers &amp; Automatic Failover
          </CardTitle>
          <Badge variant={status.configured ? "teal" : "default"}>
            {status.configured ? "Active" : "Not configured"}
          </Badge>
        </div>
        <CardDescription>
          Primary tutoring runs on your configured primary model and
          automatically fails over to GroqCloud if a rate limit or outage
          occurs. All API keys remain strictly on the server.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
          <div className="rounded-xl border border-border bg-paper-warm p-3 space-y-1">
            <div className="text-muted font-medium">Primary Provider</div>
            <div className="font-semibold text-ink">
              {status.primary ? status.primary.toUpperCase() : "Unset"}
              {status.model ? (
                <span className="font-mono text-[11px] text-muted ml-1.5">
                  ({status.model})
                </span>
              ) : null}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-paper-warm p-3 space-y-1">
            <div className="text-muted font-medium">
              Secondary Fallback (Groq)
            </div>
            <div className="font-semibold text-ink">
              {status.groq?.configured ? (
                <>
                  GROQ{" "}
                  <span className="font-mono text-[11px] text-muted">
                    ({status.groq.model})
                  </span>
                </>
              ) : (
                "Not configured (GROQ_API_KEY unset)"
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={testing !== null || !status.groq?.configured}
            onClick={() => runCheck("groq")}
          >
            {testing === "groq" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Zap className="h-3.5 w-3.5 text-teal" />
            )}
            Test Groq independently
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={testing !== null || !status.groq?.configured}
            onClick={() => runCheck("failover")}
          >
            {testing === "failover" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : null}
            Simulate primary 429 → Groq failover
          </Button>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-danger/30 bg-danger-soft p-3 text-xs text-ink">
            {errorMsg}
          </div>
        )}

        {result && (
          <div className="rounded-xl border border-teal/30 bg-teal-soft/35 p-3.5 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-teal">
                <CheckCircle2 className="h-4 w-4" />
                {result.failoverVerified
                  ? "Automatic failover to Groq verified"
                  : "Independent Groq response verified"}
              </span>
              <span className="font-mono text-[11px] text-muted">
                {result.provider} · {result.model} · {result.latencyMs}ms
              </span>
            </div>
            <p className="text-ink leading-relaxed">{result.responseText}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
