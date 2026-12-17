import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  FolderOpen,
  Sparkles,
  Timer,
  Trophy,
} from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { getStudentDashboardData } from "@/server/services/dashboard.service";
import { MATERIAL_TYPE_LABELS } from "@/lib/constants";
import { formatMinutes } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedProgressBar } from "@/components/ui/animated-progress";
import { EmptyState } from "@/components/ui/empty-state";
import {
  GoalsWidget,
  RecommendationsWidget,
} from "@/components/dashboard/dashboard-widgets";

export const metadata = {
  title: "Student Dashboard",
};

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  const data = await getStudentDashboardData(
    user.id,
    user.profile?.timezone ?? "Asia/Kolkata"
  );

  const mode = user.profile?.learningMode ?? "EXAM";

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge variant={mode === "EXAM" ? "teal" : "saffron"}>
              {mode === "EXAM"
                ? "Exam & Grade-Focused Mode"
                : "Exploration & Conceptual Mode"}
            </Badge>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
            Welcome, {user.name}
          </h1>
          <p className="text-sm text-muted">
            Your recommendations and progress reflect your real recorded study
            activity.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button variant="secondary" asChild>
            <Link href="/courses">
              <Compass className="h-4 w-4" />
              Browse courses
            </Link>
          </Button>
          <Button asChild>
            <Link href="/study">
              <Sparkles className="h-4 w-4" />
              Open Study Studio
            </Link>
          </Button>
        </div>
      </div>

      {/* Continue Learning Hero */}
      {data.continueItem ? (
        <Card className="border-teal/30 bg-gradient-to-r from-teal-soft/70 via-surface to-saffron-soft/40">
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold uppercase tracking-wider text-teal">
                Continue where you stopped
              </div>
              <h2 className="font-serif text-xl font-bold text-ink">
                {data.continueItem.lessonTitle}
              </h2>
              <p className="text-xs text-ink-soft">
                {data.continueItem.courseTitle} · {data.continueItem.topicTitle}
                {data.continueItem.scrollPct > 0
                  ? ` · ${data.continueItem.scrollPct}% read`
                  : ""}
              </p>
            </div>
            <Button size="lg" asChild>
              <Link
                href={`/learn/${data.continueItem.courseSlug}/${data.continueItem.lessonId}`}
              >
                Resume lesson
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="Start your first free course"
          description="Enroll in any school or college course to unlock tracked lessons, topic quizzes, and personalised mastery insights."
          action={
            <Button asChild>
              <Link href="/courses">Explore free catalogue</Link>
            </Button>
          }
        />
      )}

      {/* Real Recorded Statistics */}
      <section aria-label="Learning statistics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Lessons</span>
              <CheckCircle2 className="h-4 w-4 text-teal" />
            </div>
            <div className="font-serif text-2xl font-bold text-ink">
              {data.stats.completedLessons}{" "}
              <span className="text-sm font-sans font-normal text-muted">
                completed
              </span>
            </div>
            <div className="text-xs text-muted">
              {data.stats.pendingLessons} pending · {data.stats.completedTopics}{" "}
              topics done
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Lesson reading (7d)</span>
              <Clock className="h-4 w-4 text-teal" />
            </div>
            <div className="font-serif text-2xl font-bold text-ink">
              {formatMinutes(data.stats.lessonMinutesWeek)}
            </div>
            <div className="text-xs text-muted">
              Active time recorded inside lessons
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Focus timer (7d)</span>
              <Timer className="h-4 w-4 text-teal" />
            </div>
            <div className="font-serif text-2xl font-bold text-ink">
              {formatMinutes(data.stats.focusMinutesWeek)}
            </div>
            <div className="text-xs text-muted">
              Pomodoro &amp; custom focus sessions
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Quiz performance</span>
              <Trophy className="h-4 w-4 text-saffron" />
            </div>
            <div className="font-serif text-2xl font-bold text-ink">
              {data.stats.quizAverage !== null
                ? `${data.stats.quizAverage}%`
                : "No quizzes yet"}
            </div>
            <div className="text-xs text-muted">
              {data.stats.quizCount}{" "}
              {data.stats.quizCount === 1 ? "attempt" : "attempts"} recorded
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Recommendations + Courses in Progress */}
      <div className="grid gap-6 lg:grid-cols-2">
        <RecommendationsWidget
          initialRecommendations={data.recommendations.map((r) => ({
            id: r.id,
            type: r.type,
            title: r.title,
            reason: r.reason,
            actionUrl: r.actionUrl,
          }))}
        />

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Courses in Progress</CardTitle>
            <Link
              href="/my-courses"
              className="text-xs font-semibold text-teal hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.courseSummaries.length === 0 ? (
              <p className="text-sm text-muted">
                No enrolled courses yet. Browse the catalogue to enroll for free.
              </p>
            ) : (
              data.courseSummaries.map((c) => (
                <div
                  key={c.courseId}
                  className="rounded-xl border border-border p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/courses/${c.slug}`}
                      className="font-serif text-base font-semibold text-ink hover:text-teal"
                    >
                      {c.title}
                    </Link>
                    <span className="text-xs font-semibold text-teal">
                      {c.progressPct}%
                    </span>
                  </div>
                  <AnimatedProgressBar
                    value={c.progressPct}
                    label={`${c.title} completion`}
                  />
                  <p className="text-xs text-ink-soft leading-relaxed">
                    {c.narrative}
                  </p>
                  {c.resumeLessonId && (
                    <Button size="sm" variant="secondary" asChild>
                      <Link href={`/learn/${c.slug}/${c.resumeLessonId}`}>
                        Continue course
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Topics Needing Revision + Recent Materials + Goals */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-saffron" />
              Topics Requiring Revision
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.topicsNeedingRevision.length === 0 ? (
              <p className="text-xs text-muted leading-relaxed">
                No weak topics flagged right now. Take topic quizzes as you
                study so Lumora can highlight areas that need revision.
              </p>
            ) : (
              data.topicsNeedingRevision.map((t) => (
                <div
                  key={t.topicId}
                  className="rounded-xl border border-saffron/35 bg-saffron-soft/40 p-3 space-y-1.5"
                >
                  <div className="text-sm font-semibold text-ink">
                    {t.topicTitle}
                  </div>
                  <div className="text-xs text-muted">
                    {t.courseTitle}
                    {t.lastQuizPct !== null
                      ? ` · Last quiz ${Math.round(t.lastQuizPct)}%`
                      : ""}
                  </div>
                  <div className="flex gap-2 pt-1">
                    {t.firstLessonId && (
                      <Link
                        href={`/learn/${t.courseSlug}/${t.firstLessonId}`}
                        className="text-xs font-semibold text-teal hover:underline"
                      >
                        Review lesson
                      </Link>
                    )}
                    <Link
                      href={`/study?topic=${encodeURIComponent(t.topicTitle)}`}
                      className="text-xs font-semibold text-teal hover:underline"
                    >
                      Generate notes
                    </Link>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <FolderOpen className="h-4 w-4 text-teal" />
              Recent Study Materials
            </CardTitle>
            <Link
              href="/library"
              className="text-xs font-semibold text-teal hover:underline"
            >
              Library
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.recentMaterials.length === 0 ? (
              <p className="text-xs text-muted leading-relaxed">
                No AI materials generated yet. Visit Study Studio to create
                notes, flashcards, slides, or practice sets.
              </p>
            ) : (
              data.recentMaterials.map((m) => (
                <Link
                  key={m.id}
                  href={`/library/${m.id}`}
                  className="block rounded-xl border border-border p-3 hover:bg-paper-warm transition-colors"
                >
                  <div className="text-xs font-semibold text-teal">
                    {MATERIAL_TYPE_LABELS[m.type] ?? m.type}
                  </div>
                  <div className="text-sm font-medium text-ink truncate mt-0.5">
                    {m.title}
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <GoalsWidget
          initialGoals={data.goals.map((g) => ({
            id: g.id,
            title: g.title,
            type: g.type,
            targetValue: g.targetValue,
            currentValue: g.currentValue,
            progressPct: g.progressPct,
            completedAt: g.completedAt ? g.completedAt.toISOString() : null,
          }))}
        />
      </div>
    </div>
  );
}
