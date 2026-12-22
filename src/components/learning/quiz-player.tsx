"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedProgressRing } from "@/components/ui/animated-progress";

interface QuizQuestionClient {
  id: string;
  prompt: string;
  options: string[];
  order: number;
}

interface QuizBreakdown {
  questionId: string;
  prompt: string;
  options: string[];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

interface QuizResultPayload {
  attemptId: string;
  score: number;
  total: number;
  percentage: number;
  breakdown: QuizBreakdown[];
  mastery: {
    label: string;
    masteryScore: number;
  };
}

export function QuizPlayer({
  courseSlug,
  courseTitle,
  topic,
  quiz,
}: {
  courseSlug: string;
  courseTitle: string;
  topic: { id: string; title: string; firstLessonId: string | null };
  quiz: { id: string; title: string; questions: QuizQuestionClient[] };
}) {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizResultPayload | null>(null);
  const startedAtRef = useRef(Date.now());

  const questions = quiz.questions;
  const currentQ = questions[currentIndex];
  const answeredCount = Object.keys(selected).length;

  async function handleSubmit() {
    if (answeredCount < questions.length) {
      toast.error("Please answer all questions before submitting.");
      return;
    }
    setSubmitting(true);
    try {
      const durationSec = Math.round(
        (Date.now() - startedAtRef.current) / 1000
      );
      const res = await apiFetch<QuizResultPayload>(
        `/api/quizzes/${topic.id}/attempts`,
        {
          method: "POST",
          json: {
            answers: questions.map((q) => ({
              questionId: q.id,
              selectedIndex: selected[q.id] ?? -1,
            })),
            durationSec,
          },
        }
      );
      setResult(res);
      toast.success(`Quiz graded: ${res.score}/${res.total} (${res.percentage}%)`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not submit quiz right now."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleRetake() {
    setSelected({});
    setCurrentIndex(0);
    setResult(null);
    startedAtRef.current = Date.now();
  }

  if (result) {
    const masteryVariant =
      result.mastery.label === "Strong"
        ? "success"
        : result.mastery.label === "Needs revision"
        ? "saffron"
        : "teal";

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Card>
          <CardContent className="p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
            <AnimatedProgressRing
              value={result.percentage}
              size={120}
              colorClassName={
                result.percentage >= 80
                  ? "text-success"
                  : result.percentage >= 60
                  ? "text-teal"
                  : "text-saffron"
              }
            >
              <div className="text-center">
                <div className="font-serif text-2xl font-bold text-ink">
                  {Math.round(result.percentage)}%
                </div>
                <div className="text-[11px] text-muted">
                  {result.score}/{result.total}
                </div>
              </div>
            </AnimatedProgressRing>

            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <Badge variant={masteryVariant}>
                  Topic status: {result.mastery.label}
                </Badge>
              </div>
              <h1 className="font-serif text-2xl font-bold text-ink">
                {quiz.title}
              </h1>
              <p className="text-sm text-muted">
                {result.percentage >= 80
                  ? "Strong grasp! Review any subtle notes below or continue to the next topic."
                  : "Review the explanations below—revisiting weak spots now builds lasting recall."}
              </p>
              <div className="flex flex-wrap justify-center sm:justify-start gap-2.5 pt-2">
                {topic.firstLessonId && (
                  <Button variant="secondary" size="sm" asChild>
                    <Link href={`/learn/${courseSlug}/${topic.firstLessonId}`}>
                      <ArrowLeft className="h-4 w-4" />
                      Review lesson
                    </Link>
                  </Button>
                )}
                <Button variant="secondary" size="sm" onClick={handleRetake}>
                  <RotateCcw className="h-4 w-4" />
                  Retake quiz
                </Button>
                <Button size="sm" asChild>
                  <Link href="/dashboard">Go to dashboard</Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h2 className="font-serif text-xl font-semibold text-ink">
            Question Breakdown
          </h2>
          {result.breakdown.map((b, idx) => (
            <Card key={b.questionId}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start gap-2.5">
                  {b.isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-5 w-5 text-danger shrink-0 mt-0.5" />
                  )}
                  <div className="font-medium text-sm text-ink">
                    {idx + 1}. {b.prompt}
                  </div>
                </div>
                <div className="pl-7 space-y-1 text-xs">
                  <p>
                    <span className="text-muted">Your answer: </span>
                    <span
                      className={
                        b.isCorrect
                          ? "font-semibold text-success"
                          : "font-semibold text-danger"
                      }
                    >
                      {b.selectedIndex >= 0
                        ? b.options[b.selectedIndex]
                        : "Unanswered"}
                    </span>
                  </p>
                  {!b.isCorrect && (
                    <p>
                      <span className="text-muted">Correct answer: </span>
                      <span className="font-semibold text-success">
                        {b.options[b.correctIndex]}
                      </span>
                    </p>
                  )}
                  <p className="text-ink-soft pt-1 leading-relaxed">
                    {b.explanation}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between text-xs text-muted">
        <Link
          href={
            topic.firstLessonId
              ? `/learn/${courseSlug}/${topic.firstLessonId}`
              : `/courses/${courseSlug}`
          }
          className="inline-flex items-center gap-1 hover:text-teal font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {courseTitle}
        </Link>
        <span>
          Question {currentIndex + 1} of {questions.length}
        </span>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <Badge variant="teal">{topic.title}</Badge>
            <span className="text-xs text-muted">
              {answeredCount}/{questions.length} answered
            </span>
          </div>
          <CardTitle className="text-xl pt-2">{quiz.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="text-base font-medium text-ink leading-relaxed">
            {currentIndex + 1}. {currentQ.prompt}
          </div>

          <div className="space-y-2.5">
            {currentQ.options.map((opt, oIdx) => {
              const chosen = selected[currentQ.id] === oIdx;
              return (
                <button
                  key={oIdx}
                  type="button"
                  onClick={() =>
                    setSelected((prev) => ({ ...prev, [currentQ.id]: oIdx }))
                  }
                  className={cn(
                    "w-full flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors cursor-pointer",
                    chosen
                      ? "border-teal bg-teal-soft/70 text-ink font-medium ring-1 ring-teal"
                      : "border-border bg-surface hover:bg-paper-warm text-ink-soft"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                      chosen
                        ? "border-teal bg-teal text-teal-fg"
                        : "border-border text-muted"
                    )}
                  >
                    {String.fromCharCode(65 + oIdx)}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-border">
            <Button
              type="button"
              variant="secondary"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              Previous
            </Button>

            {currentIndex < questions.length - 1 ? (
              <Button
                type="button"
                onClick={() =>
                  setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                }
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                loading={submitting}
                disabled={answeredCount < questions.length}
                onClick={handleSubmit}
              >
                Submit quiz
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
