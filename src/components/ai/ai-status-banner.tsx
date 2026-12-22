import { AlertTriangle, FlaskConical } from "lucide-react";

export interface AIStatusInfo {
  configured: boolean;
  primary: string | null;
  model: string | null;
  fallbacks: string[];
  mock: boolean;
}

export function AIStatusBanner({ status }: { status: AIStatusInfo }) {
  if (!status.configured) {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-2xl border border-saffron/50 bg-saffron-soft px-4 py-3 text-sm text-ink"
      >
        <AlertTriangle className="h-5 w-5 text-saffron-text shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">AI provider is not configured yet</p>
          <p className="text-xs text-ink-soft mt-0.5 leading-relaxed">
            Set <code className="font-mono bg-surface px-1 py-0.5 rounded">AI_PROVIDER</code>{" "}
            and your API key (<code className="font-mono bg-surface px-1 py-0.5 rounded">GEMINI_API_KEY</code>,{" "}
            <code className="font-mono bg-surface px-1 py-0.5 rounded">GROQ_API_KEY</code>,{" "}
            <code className="font-mono bg-surface px-1 py-0.5 rounded">OPENAI_API_KEY</code>,{" "}
            <code className="font-mono bg-surface px-1 py-0.5 rounded">ANTHROPIC_API_KEY</code>, or{" "}
            <code className="font-mono bg-surface px-1 py-0.5 rounded">OPENAI_COMPATIBLE_*</code>) in{" "}
            <code className="font-mono bg-surface px-1 py-0.5 rounded">.env</code>, then restart the server.
          </p>
        </div>
      </div>
    );
  }

  if (status.mock) {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-2xl border border-saffron/50 bg-saffron-soft px-4 py-3 text-sm text-ink"
      >
        <FlaskConical className="h-5 w-5 text-saffron-text shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Mock AI mode active (local/test only)</p>
          <p className="text-xs text-ink-soft mt-0.5 leading-relaxed">
            Responses are deterministic placeholder templates prefixed with{" "}
            <code className="font-mono bg-surface px-1 py-0.5 rounded">
              [MOCK OUTPUT – no real AI configured]
            </code>
            . Configure a real provider key in <code className="font-mono bg-surface px-1 py-0.5 rounded">.env</code> for authentic academic tutoring.
          </p>
        </div>
      </div>
    );
  }

  return null;
}
