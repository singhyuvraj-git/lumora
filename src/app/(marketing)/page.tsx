import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Coffee,
  FileDown,
  MessageSquareQuote,
  Sparkles,
  Timer,
  TrendingUp,
  Video,
} from "lucide-react";
import { listCategories, listCourses } from "@/server/services/course.service";
import { getSessionUser } from "@/server/auth/guards";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { CourseCard } from "@/components/learning/course-card";
import {
  AdaptationPreview,
  FadeInSection,
  HeroVisual,
} from "@/components/marketing/landing-interactive";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const [user, categories, courses] = await Promise.all([
    getSessionUser(),
    listCategories(),
    listCourses({}, null),
  ]);

  const featuredCourses = courses.slice(0, 3);

  return (
    <div className="space-y-20 pb-8">
      {/* HERO */}
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 lg:pt-18">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] items-center">
          <div className="space-y-6">
            <Badge variant="teal" className="px-3 py-1 text-xs">
              100% Free for School &amp; College Students
            </Badge>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.4rem] font-bold text-ink leading-[1.12]">
              Learn anything at your academic level, in the format that clicks.
            </h1>

            <p className="text-base sm:text-lg text-ink-soft leading-relaxed max-w-xl">
              Lumora combines structured free courses, an AI tutor calibrated to
              your syllabus, instant inline line-by-line doubt solving, focus
              timers, and open educational resources—without paywalls or distractions.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Button size="lg" asChild>
                <Link href={user ? "/dashboard" : "/register"}>
                  {user ? "Open your dashboard" : "Start learning for free"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="secondary" asChild>
                <Link href="/courses">Explore course catalogue</Link>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-muted">
              <span>• Classes 6–12 &amp; Undergraduate Years 1–5</span>
              <span>• Exam Mode &amp; Conceptual Explore Mode</span>
              <span>• Downloadable A4 PDF notes &amp; slides</span>
            </div>
          </div>

          <HeroVisual />
        </div>
      </section>

      {/* ADAPTS TO YOU */}
      <FadeInSection className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
        <div className="max-w-2xl space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-teal">
            Personalised by level &amp; goal
          </span>
          <h2 className="font-serif text-3xl font-bold text-ink">
            One platform—two completely different experiences
          </h2>
          <p className="text-sm sm:text-base text-muted">
            Lumora adapts to whether you are preparing for Class 10 board exams
            or exploring second-year computer science.
          </p>
        </div>

        <AdaptationPreview />
      </FadeInSection>

      {/* FEATURE GRID */}
      <FadeInSection className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
        <div className="max-w-2xl space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-teal">
            Cohesive Learning Toolkit
          </span>
          <h2 className="font-serif text-3xl font-bold text-ink">
            Everything you need from first reading to exam revision
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Sparkles,
              title: "13 AI Study Formats",
              desc: "Generate detailed notes, concise revision sheets, slides, flashcards, quizzes, solved examples, and Mermaid diagrams tailored to your level.",
            },
            {
              icon: MessageSquareQuote,
              title: "“Explain This” Inline Doubts",
              desc: "Select any confusing sentence in a lesson, AI note, or uploaded PDF to open a lightweight explanation popup without losing your scroll position.",
            },
            {
              icon: FileDown,
              title: "Clean A4 PDF Exports",
              desc: "Every generated note, slide deck, flashcard table, and quiz (complete with answer key, KaTeX math, and diagrams) exports cleanly to PDF.",
            },
            {
              icon: TrendingUp,
              title: "Real-Data Mastery Tracking",
              desc: "Adaptive recommendations cite your actual recorded quiz scores, reading progress, and recent doubts—never fabricated metrics.",
            },
            {
              icon: Video,
              title: "Videos & Open Textbooks",
              desc: "Connect difficult topics directly to educational videos and trusted open platforms including NCERT, Khan Academy, NPTEL, SWAYAM, and OpenStax.",
            },
            {
              icon: Timer,
              title: "Focus & Mindful Breaks",
              desc: "Adjustable Pomodoro timers with non-invasive habit suggestions, paired with a Break Zone featuring healthy daily time caps.",
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.title}>
                <CardContent className="p-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-soft text-teal">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-ink">
                    {f.title}
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">{f.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </FadeInSection>

      {/* REAL DB CATEGORIES & FEATURED SAMPLE COURSES */}
      <FadeInSection className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-teal">
              Structured Curriculum
            </span>
            <h2 className="font-serif text-3xl font-bold text-ink">
              Explore Free Sample Courses
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/courses?category=${cat.slug}`}
                className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-ink hover:border-teal hover:text-teal transition-colors"
              >
                {cat.name} ({cat._count.courses})
              </Link>
            ))}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featuredCourses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>

        <div>
          <Button variant="secondary" asChild>
            <Link href="/courses">
              <BookOpen className="h-4 w-4" />
              View all {courses.length} courses in catalogue
            </Link>
          </Button>
        </div>
      </FadeInSection>

      {/* FOCUS & HEALTHY BREAKS */}
      <FadeInSection className="mx-auto max-w-6xl px-4 sm:px-6">
        <Card className="bg-paper-warm/70 border-border">
          <CardContent className="p-6 sm:p-10 grid gap-8 md:grid-cols-2 items-center">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal uppercase tracking-wider">
                <Coffee className="h-4 w-4" />
                Sustainable Concentration
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
                Built to protect your focus, not hijack your screen time
              </h2>
              <p className="text-sm text-ink-soft leading-relaxed">
                Continuous studying is exhausting—so Lumora includes an
                adjustable Pomodoro studio and five calm logic &amp; memory games
                for breaks. When your break allowance ends (10m/20m default for
                school, 15m/30m for college), the game wraps up gently and guides
                you back to your next study step.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl border border-border bg-surface p-4 space-y-1">
                <div className="font-serif text-lg font-bold text-teal">
                  No Streaks
                </div>
                <p className="text-muted">
                  Zero manipulative reward loops, leaderboards, or endless
                  scrolling.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-4 space-y-1">
                <div className="font-serif text-lg font-bold text-teal">
                  No Surveillance
                </div>
                <p className="text-muted">
                  Never uses your webcam or microphone, and makes zero medical
                  claims.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-4 space-y-1">
                <div className="font-serif text-lg font-bold text-teal">
                  Minor-Safe
                </div>
                <p className="text-muted">
                  Minimal personal data, private accounts, and full JSON export
                  or deletion.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-4 space-y-1">
                <div className="font-serif text-lg font-bold text-teal">
                  Always Free
                </div>
                <p className="text-muted">
                  Enroll for free in every course—no checkout or trial traps.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </FadeInSection>

      {/* FINAL CTA */}
      <FadeInSection className="mx-auto max-w-4xl px-4 sm:px-6 text-center space-y-5">
        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
          Ready to learn it your way?
        </h2>
        <p className="text-muted max-w-xl mx-auto">
          Create your free student profile in under a minute and experience
          study materials shaped around your syllabus and pace.
        </p>
        <div className="flex justify-center gap-3">
          <Button size="lg" asChild>
            <Link href={user ? "/dashboard" : "/register"}>
              {user ? "Go to Dashboard" : "Create free student account"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </FadeInSection>
    </div>
  );
}
