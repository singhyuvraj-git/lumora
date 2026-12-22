"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileQuestion,
  List,
  Sparkles,
  X,
} from "lucide-react";
import { useLessonTracker } from "@/hooks/use-lesson-tracker";
import { MarkdownContent } from "@/components/learning/markdown-content";
import { SelectableContent } from "@/components/ai/selectable-content";
import { StrugglingPanel } from "@/components/learning/struggling-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface SidebarModule {
  id: string;
  order: number;
  title: string;
  topics: {
    id: string;
    title: string;
    lessons: { id: string; title: string; estimatedMinutes: number }[];
    quiz: { id: string; title: string } | null;
  }[];
}

interface LessonViewerProps {
  course: {
    id: string;
    slug: string;
    title: string;
    levelLabel: string;
    isSample: boolean;
    modules: SidebarModule[];
  };
  lesson: {
    id: string;
    title: string;
    contentMarkdown: string;
    estimatedMinutes: number;
    resources: { provider: string; title: string; url: string }[];
    topic: {
      id: string;
      title: string;
      examImportance: string;
      module: { title: string };
      quiz: { id: string; title: string } | null;
    };
  };
  initialCompletedIds: string[];
  initialScrollFraction: number;
  prevLesson: { id: string; title: string } | null;
  nextLesson: { id: string; title: string } | null;
}

export function LessonViewer({
  course,
  lesson,
  initialCompletedIds,
  initialScrollFraction,
  prevLesson,
  nextLesson,
}: LessonViewerProps) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [completedIds, setCompletedIds] = useState<string[]>(initialCompletedIds);
  const [marking, setMarking] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isCompleted = completedIds.includes(lesson.id);

  const { markComplete } = useLessonTracker({
    lessonId: lesson.id,
    initialScrollFraction,
    enabled: true,
  });

  async function handleComplete() {
    if (marking) return;
    setMarking(true);
    try {
      await markComplete();
      if (!completedIds.includes(lesson.id)) {
        setCompletedIds((prev) => [...prev, lesson.id]);
      }
      setJustCompleted(true);
      toast.success("Lesson marked as complete!");
      router.refresh();
    } catch {
      toast.error("Could not save lesson completion. Please try again.");
    } finally {
      setMarking(false);
    }
  }

  const sidebarContent = (
    <div className="space-y-4">
      <div>
        <Link
          href={`/courses/${course.slug}`}
          className="text-xs font-medium text-teal hover:underline inline-flex items-center gap-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Course overview
        </Link>
        <h2 className="font-serif text-base font-semibold text-ink mt-1.5 leading-snug">
          {course.title}
        </h2>
      </div>

      <div className="space-y-4">
        {course.modules.map((mod) => (
          <div key={mod.id} className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Module {mod.order}: {mod.title}
            </div>
            <div className="space-y-1">
              {mod.topics.map((t) => (
                <div key={t.id} className="space-y-0.5">
                  {t.lessons.map((l) => {
                    const active = l.id === lesson.id;
                    const done = completedIds.includes(l.id);
                    return (
                      <Link
                        key={l.id}
                        href={`/learn/${course.slug}/${l.id}`}
                        onClick={() => setSidebarOpen(false)}
                        className={cn(
                          "flex items-start gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors",
                          active
                            ? "bg-teal-soft text-teal font-semibold"
                            : "text-ink-soft hover:bg-paper-warm"
                        )}
                      >
                        <CheckCircle2
                          className={cn(
                            "h-3.5 w-3.5 shrink-0 mt-0.5",
                            done ? "text-success" : "text-border"
                          )}
                        />
                        <span className="leading-snug">{l.title}</span>
                      </Link>
                    );
                  })}
                  {t.quiz && (
                    <Link
                      href={`/learn/${course.slug}/quiz/${t.id}`}
                      onClick={() => setSidebarOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[11px] text-muted hover:text-teal hover:bg-paper-warm"
                    >
                      <FileQuestion className="h-3.5 w-3.5 shrink-0" />
                      <span>Quiz: {t.title}</span>
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex gap-8 items-start">
      {/* Desktop Curriculum Sidebar */}
      <aside className="hidden xl:block w-72 shrink-0 sticky top-22 rounded-2xl border border-border bg-surface p-4 max-h-[calc(100vh-7rem)] overflow-y-auto shadow-[var(--shadow-card)]">
        {sidebarContent}
      </aside>

      {/* Mobile Curriculum Drawer */}
      {sidebarOpen && (
        <div className="xl:hidden fixed inset-0 z-50 bg-ink/40 flex">
          <div className="w-80 max-w-[85vw] bg-surface h-full p-5 overflow-y-auto shadow-xl">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                aria-label="Close syllabus"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 rounded-lg hover:bg-paper-warm cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Lesson Content */}
      <article className="flex-1 min-w-0 space-y-6">
        <div className="flex items-center justify-between gap-3 xl:hidden">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setSidebarOpen(true)}
          >
            <List className="h-4 w-4" />
            Course syllabus
          </Button>
          <Badge variant="teal">{course.levelLabel}</Badge>
        </div>

        <header className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span>{lesson.topic.module.title}</span>
            <span>·</span>
            <span className="font-medium text-teal">{lesson.topic.title}</span>
            {course.isSample && (
              <Badge variant="saffron" className="ml-auto">
                Sample content
              </Badge>
            )}
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink leading-tight">
            {lesson.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              ~{lesson.estimatedMinutes} min read
            </span>
            <span className="inline-flex items-center gap-1 text-teal">
              <Sparkles className="h-3.5 w-3.5" />
              Select any sentence to click &ldquo;Explain this&rdquo;
            </span>
            {isCompleted && (
              <Badge variant="success">
                <CheckCircle2 className="h-3 w-3" />
                Completed
              </Badge>
            )}
          </div>
        </header>

        {/* Lesson Body */}
        <Card>
          <CardContent className="p-6 sm:p-8">
            <SelectableContent
              source={{ type: "lesson", id: lesson.id }}
              topicHint={lesson.topic.title}
            >
              <MarkdownContent markdown={lesson.contentMarkdown} />
            </SelectableContent>
          </CardContent>
        </Card>

        {/* Struggling with this topic? */}
        <StrugglingPanel
          lessonId={lesson.id}
          topicTitle={lesson.topic.title}
        />

        {/* Completion + Quiz CTA */}
        <Card className="bg-paper-warm/50">
          <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {justCompleted && !reduced ? (
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: [0.8, 1.15, 1], opacity: 1 }}
                  transition={{ duration: 0.4 }}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-success text-teal-fg"
                >
                  <CheckCircle2 className="h-5 w-5" />
                </motion.div>
              ) : (
                <div
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full",
                    isCompleted
                      ? "bg-success-soft text-success"
                      : "bg-surface border border-border text-muted"
                  )}
                >
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              )}
              <div>
                <div className="font-semibold text-sm text-ink">
                  {isCompleted
                    ? "Lesson completed"
                    : "Finished reading this lesson?"}
                </div>
                <div className="text-xs text-muted">
                  {lesson.topic.quiz
                    ? "Mark complete and test your understanding with the topic quiz."
                    : "Mark this lesson complete to update your progress."}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {!isCompleted && (
                <Button onClick={handleComplete} loading={marking}>
                  <CheckCircle2 className="h-4 w-4" />
                  Mark complete
                </Button>
              )}
              {lesson.topic.quiz && (
                <Button
                  variant={isCompleted ? "primary" : "secondary"}
                  asChild
                >
                  <Link href={`/learn/${course.slug}/quiz/${lesson.topic.id}`}>
                    <FileQuestion className="h-4 w-4" />
                    Take topic quiz
                  </Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* External Curated Resources */}
        {lesson.resources.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Open Educational Resources
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {lesson.resources.map((res, i) => (
                <a
                  key={i}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-border px-4 py-3 text-sm hover:bg-paper-warm transition-colors"
                >
                  <div>
                    <div className="font-medium text-ink">{res.title}</div>
                    <div className="text-xs text-muted">
                      {res.provider} · Opens external resource
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 text-teal shrink-0" />
                </a>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Prev / Next Navigation */}
        <div className="flex items-center justify-between gap-4 pt-2">
          {prevLesson ? (
            <Button variant="secondary" asChild>
              <Link href={`/learn/${course.slug}/${prevLesson.id}`}>
                <ArrowLeft className="h-4 w-4" />
                <span className="max-w-[180px] truncate">{prevLesson.title}</span>
              </Link>
            </Button>
          ) : (
            <span />
          )}

          {nextLesson && (
            <Button variant="secondary" asChild>
              <Link href={`/learn/${course.slug}/${nextLesson.id}`}>
                <span className="max-w-[180px] truncate">{nextLesson.title}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          )}
        </div>
      </article>
    </div>
  );
}
