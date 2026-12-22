"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  FlaskConical,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { MATERIAL_TYPE_LABELS } from "@/lib/constants";
import { cn, slugify } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedProgressRing } from "@/components/ui/animated-progress";
import { MarkdownContent } from "@/components/learning/markdown-content";
import { MermaidDiagram } from "@/components/learning/mermaid-diagram";
import { SelectableContent } from "./selectable-content";

interface MaterialViewerProps {
  material: {
    id: string;
    type: string;
    mode: "EXAM" | "EXPLORATION";
    title: string;
    status: "GENERATING" | "READY" | "FAILED";
    errorMessage: string | null;
    provider: string | null;
    createdAt: string;
    content: Record<string, unknown>;
    course: { id: string; slug: string; title: string } | null;
    topic: { id: string; title: string } | null;
  };
}

export function MaterialViewer({ material }: MaterialViewerProps) {
  const router = useRouter();
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDownloadPdf() {
    setDownloadingPdf(true);
    try {
      const res = await fetch(`/api/materials/${material.id}/pdf`, {
        credentials: "same-origin",
      });
      if (!res.ok) {
        let msg = "Could not generate PDF file.";
        try {
          const errJson = await res.json();
          if (errJson?.error?.message) msg = errJson.error.message;
        } catch {
          // ignore
        }
        toast.error(msg);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slugify(material.title)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("PDF downloaded.");
    } catch {
      toast.error("Failed to download PDF. Please try again.");
    } finally {
      setDownloadingPdf(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await apiFetch(`/api/materials/${material.id}`, { method: "DELETE" });
      toast.success("Study material deleted.");
      router.push("/library");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Could not delete material."
      );
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/library"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-teal"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Study Library
        </Link>

        <div className="flex items-center gap-2">
          {material.status === "READY" && (
            <Button
              variant="secondary"
              size="sm"
              loading={downloadingPdf}
              onClick={handleDownloadPdf}
            >
              <Download className="h-4 w-4" />
              Download PDF
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            loading={deleting}
            onClick={handleDelete}
            className="text-danger hover:text-danger"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      {material.provider === "mock" && (
        <div className="flex items-center gap-2 rounded-xl border border-saffron/40 bg-saffron-soft px-3.5 py-2.5 text-xs text-ink">
          <FlaskConical className="h-4 w-4 text-saffron-text shrink-0" />
          <span>
            Generated with the local <strong>Mock AI provider</strong>. Add a real
            AI key in <code className="font-mono">.env</code> for authentic academic explanations.
          </span>
        </div>
      )}

      <header className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="teal">
            {MATERIAL_TYPE_LABELS[material.type] ?? material.type}
          </Badge>
          <Badge variant={material.mode === "EXAM" ? "default" : "saffron"}>
            {material.mode === "EXAM" ? "Exam Mode" : "Explore Mode"}
          </Badge>
          {material.course && (
            <Link
              href={`/courses/${material.course.slug}`}
              className="text-xs font-medium text-teal hover:underline"
            >
              {material.course.title}
            </Link>
          )}
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          {material.title}
        </h1>
      </header>

      {material.status === "FAILED" && (
        <Card className="border-danger/30">
          <CardContent className="p-6 text-sm text-danger">
            Generation failed: {material.errorMessage ?? "Unknown error"}
          </CardContent>
        </Card>
      )}

      {material.status === "READY" && (
        <>
          {material.type === "SLIDES" && (
            <SlidesViewer content={material.content} />
          )}
          {material.type === "QUIZ" && (
            <MaterialQuizViewer
              materialId={material.id}
              content={material.content}
            />
          )}
          {material.type === "FLASHCARDS" && (
            <FlashcardsViewer content={material.content} />
          )}
          {material.type === "PRACTICE_QUESTIONS" && (
            <PracticeViewer
              materialId={material.id}
              content={material.content}
            />
          )}
          {material.type !== "SLIDES" &&
            material.type !== "QUIZ" &&
            material.type !== "FLASHCARDS" &&
            material.type !== "PRACTICE_QUESTIONS" && (
              <MarkdownMaterialReader
                materialId={material.id}
                topicHint={material.topic?.title ?? material.title}
                content={material.content}
              />
            )}
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Markdown Reader with Table of Contents & Inline "Explain this"             */
/* -------------------------------------------------------------------------- */
function MarkdownMaterialReader({
  materialId,
  topicHint,
  content,
}: {
  materialId: string;
  topicHint: string;
  content: Record<string, unknown>;
}) {
  const sections = Array.isArray(content.sections)
    ? (content.sections as { heading: string; markdown: string }[])
    : [];
  const rawMarkdown =
    typeof content.rawMarkdown === "string" ? content.rawMarkdown : "";

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr] items-start">
      {sections.length > 1 && (
        <Card className="lg:sticky lg:top-22">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Sections</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {sections.map((s, idx) => (
              <a
                key={idx}
                href={`#sec-${idx}`}
                className="block rounded-lg px-2.5 py-1.5 text-xs text-ink-soft hover:bg-paper-warm hover:text-teal transition-colors"
              >
                {s.heading}
              </a>
            ))}
          </CardContent>
        </Card>
      )}

      <Card className={sections.length <= 1 ? "lg:col-span-2" : ""}>
        <CardContent className="p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-1.5 text-xs text-teal pb-2 border-b border-border">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Highlight any sentence or paragraph to click &ldquo;Explain this&rdquo;</span>
          </div>
          <SelectableContent
            source={{ type: "material", id: materialId }}
            topicHint={topicHint}
          >
            {sections.length > 0 ? (
              <div className="space-y-8">
                {sections.map((sec, idx) => (
                  <section key={idx} id={`sec-${idx}`}>
                    <MarkdownContent
                      markdown={`## ${sec.heading}\n\n${sec.markdown}`}
                    />
                  </section>
                ))}
              </div>
            ) : (
              <MarkdownContent markdown={rawMarkdown} />
            )}
          </SelectableContent>
        </CardContent>
      </Card>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Interactive Slide Presenter                                                */
/* -------------------------------------------------------------------------- */
function SlidesViewer({ content }: { content: Record<string, unknown> }) {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const slides = Array.isArray(content.slides)
    ? (content.slides as {
        title: string;
        bullets: string[];
        notes?: string;
        mermaid?: string;
      }[])
    : [];

  const [idx, setIdx] = useState(0);
  const [showNotes, setShowNotes] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        setIdx((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        setIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slides.length]);

  async function toggleFullscreen() {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  }

  if (slides.length === 0) return null;
  const current = slides[idx];

  return (
    <div ref={containerRef} className="space-y-4 bg-paper p-1 rounded-2xl">
      <Card className="min-h-[380px] flex flex-col justify-between">
        <CardContent className="p-8 sm:p-10 space-y-6">
          <div className="flex items-center justify-between text-xs text-muted">
            <span className="font-semibold text-teal">
              Slide {idx + 1} of {slides.length}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowNotes((v) => !v)}
              >
                {showNotes ? "Hide notes" : "Speaker notes"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={toggleFullscreen}
                aria-label="Toggle fullscreen"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          <motion.div
            key={idx}
            initial={reduced ? undefined : { opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
              {current.title}
            </h2>
            <ul className="list-disc pl-6 space-y-2.5 text-base text-ink-soft leading-relaxed">
              {current.bullets.map((b, bIdx) => (
                <li key={bIdx}>{b}</li>
              ))}
            </ul>
            {current.mermaid && <MermaidDiagram code={current.mermaid} />}
          </motion.div>

          {showNotes && current.notes && (
            <div className="rounded-xl bg-paper-warm p-3.5 text-xs text-ink-soft border border-border">
              <strong>Speaker Notes:</strong> {current.notes}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          disabled={idx === 0}
          onClick={() => setIdx((i) => Math.max(0, i - 1))}
        >
          <ArrowLeft className="h-4 w-4" />
          Previous slide
        </Button>
        <span className="text-xs text-muted">Use ← and → arrow keys</span>
        <Button
          variant="secondary"
          disabled={idx === slides.length - 1}
          onClick={() => setIdx((i) => Math.min(slides.length - 1, i + 1))}
        >
          Next slide
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Server-Graded AI Quiz Player                                               */
/* -------------------------------------------------------------------------- */
function MaterialQuizViewer({
  materialId,
  content,
}: {
  materialId: string;
  content: Record<string, unknown>;
}) {
  const questions = Array.isArray(content.questions)
    ? (content.questions as { index: number; prompt: string; options: string[] }[])
    : [];

  const [selected, setSelected] = useState<Record<number, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    score: number;
    total: number;
    percentage: number;
    breakdown: {
      index: number;
      prompt: string;
      options: string[];
      selectedIndex: number;
      correctIndex: number;
      isCorrect: boolean;
      explanation: string;
    }[];
  } | null>(null);
  const startedRef = useRef(Date.now());

  async function handleSubmit() {
    if (Object.keys(selected).length < questions.length) {
      toast.error("Please answer every question before submitting.");
      return;
    }
    setSubmitting(true);
    try {
      const durationSec = Math.round((Date.now() - startedRef.current) / 1000);
      const res = await apiFetch<NonNullable<typeof result>>(
        `/api/materials/${materialId}/attempts`,
        {
          method: "POST",
          json: {
            selectedIndices: questions.map((_, i) => selected[i] ?? -1),
            durationSec,
          },
        }
      );
      setResult(res);
      toast.success(`Scored ${res.score}/${res.total} (${res.percentage}%)`);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Could not grade quiz."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-6 flex flex-col sm:flex-row items-center gap-6">
            <AnimatedProgressRing value={result.percentage} size={110}>
              <span className="font-serif text-xl font-bold">
                {Math.round(result.percentage)}%
              </span>
            </AnimatedProgressRing>
            <div className="space-y-2 text-center sm:text-left">
              <h2 className="font-serif text-xl font-bold text-ink">
                You scored {result.score} out of {result.total}
              </h2>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setSelected({});
                  setResult(null);
                  startedRef.current = Date.now();
                }}
              >
                <RotateCcw className="h-4 w-4" />
                Retake quiz
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3">
          {result.breakdown.map((b, i) => (
            <Card key={i}>
              <CardContent className="p-5 space-y-2">
                <div className="flex items-start gap-2">
                  {b.isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-5 w-5 text-danger shrink-0 mt-0.5" />
                  )}
                  <div className="text-sm font-semibold text-ink">
                    {i + 1}. {b.prompt}
                  </div>
                </div>
                <div className="pl-7 text-xs space-y-1">
                  <p>
                    Your answer:{" "}
                    <strong className={b.isCorrect ? "text-success" : "text-danger"}>
                      {b.options[b.selectedIndex] ?? "None"}
                    </strong>
                  </p>
                  {!b.isCorrect && (
                    <p>
                      Correct:{" "}
                      <strong className="text-success">
                        {b.options[b.correctIndex]}
                      </strong>
                    </p>
                  )}
                  <p className="text-ink-soft pt-1">{b.explanation}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {questions.map((q, qIdx) => (
        <Card key={qIdx}>
          <CardContent className="p-6 space-y-3">
            <div className="font-medium text-sm text-ink">
              {qIdx + 1}. {q.prompt}
            </div>
            <div className="grid gap-2">
              {q.options.map((opt, oIdx) => {
                const active = selected[qIdx] === oIdx;
                return (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() =>
                      setSelected((prev) => ({ ...prev, [qIdx]: oIdx }))
                    }
                    className={cn(
                      "rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer",
                      active
                        ? "border-teal bg-teal-soft text-ink font-medium"
                        : "border-border hover:bg-paper-warm text-ink-soft"
                    )}
                  >
                    {String.fromCharCode(65 + oIdx)}. {opt}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ))}

      <Button size="lg" loading={submitting} onClick={handleSubmit}>
        Submit answers
      </Button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Flashcards Deck                                                            */
/* -------------------------------------------------------------------------- */
function FlashcardsViewer({ content }: { content: Record<string, unknown> }) {
  const reduced = useReducedMotion();
  const cards = Array.isArray(content.cards)
    ? (content.cards as { front: string; back: string }[])
    : [];

  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [statusMap, setStatusMap] = useState<Record<number, "knew" | "review">>(
    {}
  );

  if (cards.length === 0) return null;
  const card = cards[idx];
  const knewCount = Object.values(statusMap).filter((v) => v === "knew").length;
  const reviewCount = Object.values(statusMap).filter(
    (v) => v === "review"
  ).length;

  function markCard(val: "knew" | "review") {
    setStatusMap((prev) => ({ ...prev, [idx]: val }));
    setFlipped(false);
    if (idx < cards.length - 1) setIdx(idx + 1);
  }

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          Card {idx + 1} of {cards.length}
        </span>
        <div className="flex gap-3">
          <span className="text-success font-medium">Knew it: {knewCount}</span>
          <span className="text-saffron-text font-medium">
            Review again: {reviewCount}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="w-full text-left cursor-pointer"
      >
        <motion.div
          key={`${idx}-${flipped ? "back" : "front"}`}
          initial={reduced ? undefined : { opacity: 0, rotateX: -10 }}
          animate={{ opacity: 1, rotateX: 0 }}
          transition={{ duration: 0.18 }}
          className={cn(
            "min-h-[240px] rounded-2xl border p-8 flex flex-col justify-between shadow-[var(--shadow-card)]",
            flipped
              ? "border-teal bg-teal-soft/50"
              : "border-border bg-surface"
          )}
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            {flipped ? "Answer" : "Prompt · Click to flip"}
          </span>
          <div className="font-serif text-xl text-ink leading-relaxed my-4">
            {flipped ? card.back : card.front}
          </div>
          <span className="text-xs text-teal font-medium">
            {flipped ? "Click to view prompt" : "Click to reveal answer"}
          </span>
        </motion.div>
      </button>

      <div className="flex items-center justify-between gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={idx === 0}
          onClick={() => {
            setFlipped(false);
            setIdx((i) => Math.max(0, i - 1));
          }}
        >
          <ArrowLeft className="h-4 w-4" />
          Prev
        </Button>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => markCard("review")}
          >
            Review again
          </Button>
          <Button size="sm" onClick={() => markCard("knew")}>
            Knew it
          </Button>
        </div>

        <Button
          variant="secondary"
          size="sm"
          disabled={idx === cards.length - 1}
          onClick={() => {
            setFlipped(false);
            setIdx((i) => Math.min(cards.length - 1, i + 1));
          }}
        >
          Next
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Practice Problems with Progressive Hint & Solution Reveal                  */
/* -------------------------------------------------------------------------- */
function PracticeViewer({
  materialId,
  content,
}: {
  materialId: string;
  content: Record<string, unknown>;
}) {
  const questions = Array.isArray(content.questions)
    ? (content.questions as {
        prompt: string;
        difficulty: string;
        hint: string;
        solutionMarkdown: string;
      }[])
    : [];

  const [revealedHints, setRevealedHints] = useState<Record<number, boolean>>(
    {}
  );
  const [revealedSolutions, setRevealedSolutions] = useState<
    Record<number, boolean>
  >({});

  return (
    <SelectableContent source={{ type: "material", id: materialId }}>
      <div className="space-y-4">
        {questions.map((q, idx) => (
          <Card key={idx}>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-teal">
                  Problem {idx + 1}
                </span>
                <Badge variant="default">{q.difficulty}</Badge>
              </div>
              <p data-block className="text-base font-medium text-ink">
                {q.prompt}
              </p>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setRevealedHints((p) => ({ ...p, [idx]: !p[idx] }))
                  }
                >
                  {revealedHints[idx] ? "Hide hint" : "Show hint"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setRevealedSolutions((p) => ({ ...p, [idx]: !p[idx] }))
                  }
                >
                  {revealedSolutions[idx]
                    ? "Hide solution"
                    : "Reveal step-by-step solution"}
                </Button>
              </div>

              {revealedHints[idx] && (
                <div className="rounded-xl bg-saffron-soft/70 border border-saffron/30 p-3.5 text-xs text-ink">
                  <strong>Hint:</strong> {q.hint}
                </div>
              )}

              {revealedSolutions[idx] && (
                <div className="rounded-xl border border-border bg-paper/60 p-4">
                  <MarkdownContent markdown={q.solutionMarkdown} />
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </SelectableContent>
  );
}
