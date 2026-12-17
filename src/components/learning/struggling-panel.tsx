"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ExternalLink,
  FileText,
  GitBranch,
  HelpCircle,
  ListChecks,
  Sparkles,
  Video,
  X,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AILoadingCard } from "@/components/ai/ai-loading-card";
import { MarkdownContent } from "@/components/learning/markdown-content";
import { VideoResultsPanel } from "@/components/resources/video-results-panel";

type HelpAction =
  | "SIMPLE_EXPLANATION"
  | "DIAGRAM"
  | "VIDEO"
  | "PRACTICE_QUESTIONS"
  | "REVISION_NOTES";

interface GeneratedPreview {
  id: string;
  type: string;
  title: string;
  content: {
    rawMarkdown?: string;
    questions?: {
      prompt: string;
      difficulty: string;
      hint: string;
      solutionMarkdown: string;
    }[];
  };
}

export function StrugglingPanel({
  lessonId,
  topicTitle,
}: {
  lessonId: string;
  topicTitle: string;
}) {
  const markedRef = useRef(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeAction, setActiveAction] = useState<HelpAction | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [material, setMaterial] = useState<GeneratedPreview | null>(null);

  async function triggerHelp(action: HelpAction) {
    setActiveAction(action);
    setDrawerOpen(true);
    setErrorMsg(null);
    setMaterial(null);

    if (!markedRef.current) {
      markedRef.current = true;
      apiFetch("/api/ai/confusing", {
        method: "POST",
        json: { lessonId },
      }).catch(() => {});
    }

    if (action === "VIDEO") {
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{ material: GeneratedPreview }>(
        "/api/materials",
        {
          method: "POST",
          json: {
            type: action,
            lessonId,
          },
        }
      );
      setMaterial(res.material);
      toast.success("Saved to your Study Library as well!");
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : "Could not generate help material right now."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Card className="border-teal/25 bg-teal-soft/35">
        <CardContent className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-teal" />
            <h3 className="font-serif text-base font-semibold text-ink">
              Struggling with this topic?
            </h3>
          </div>
          <p className="text-xs text-ink-soft leading-relaxed">
            Switch angle without leaving this lesson—get a simpler explanation, a
            visual diagram, targeted videos, or step-by-step practice.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => triggerHelp("SIMPLE_EXPLANATION")}
            >
              <Sparkles className="h-3.5 w-3.5 text-teal" />
              Explain more simply
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => triggerHelp("DIAGRAM")}
            >
              <GitBranch className="h-3.5 w-3.5 text-teal" />
              Show me a diagram
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => triggerHelp("VIDEO")}
            >
              <Video className="h-3.5 w-3.5 text-teal" />
              Find a video
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => triggerHelp("PRACTICE_QUESTIONS")}
            >
              <ListChecks className="h-3.5 w-3.5 text-teal" />
              Practice questions
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => triggerHelp("REVISION_NOTES")}
            >
              <FileText className="h-3.5 w-3.5 text-teal" />
              Quick revision
            </Button>
          </div>
        </CardContent>
      </Card>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-ink/35 flex justify-end">
          <div className="w-full max-w-xl bg-surface h-full shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-teal">
                  Topic Support
                </div>
                <h3 className="font-serif text-lg font-semibold text-ink">
                  {topicTitle}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close help drawer"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 hover:bg-paper-warm cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {activeAction === "VIDEO" && (
                <VideoResultsPanel topic={topicTitle} lessonId={lessonId} />
              )}

              {loading && <AILoadingCard label="Preparing topic help…" />}

              {errorMsg && (
                <div className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-ink space-y-3">
                  <p>{errorMsg}</p>
                  {activeAction && activeAction !== "VIDEO" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => triggerHelp(activeAction)}
                    >
                      Retry
                    </Button>
                  )}
                </div>
              )}

              {material && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Link
                      href={`/library/${material.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
                    >
                      Open full view &amp; PDF download in Library
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  {material.content.rawMarkdown && (
                    <MarkdownContent markdown={material.content.rawMarkdown} />
                  )}

                  {material.content.questions && (
                    <div className="space-y-3">
                      {material.content.questions.map((q, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-border p-4 space-y-2"
                        >
                          <div className="text-sm font-semibold text-ink">
                            {idx + 1}. {q.prompt}
                          </div>
                          <details className="text-xs text-muted">
                            <summary className="cursor-pointer font-medium text-teal">
                              Show hint
                            </summary>
                            <p className="pt-1.5">{q.hint}</p>
                          </details>
                          <details className="text-xs">
                            <summary className="cursor-pointer font-medium text-teal">
                              Show step-by-step solution
                            </summary>
                            <div className="pt-2">
                              <MarkdownContent
                                markdown={q.solutionMarkdown}
                                className="text-xs"
                              />
                            </div>
                          </details>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
