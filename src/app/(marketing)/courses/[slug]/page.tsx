import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  FileQuestion,
  Layers,
  Target,
} from "lucide-react";
import { getSessionUser } from "@/server/auth/guards";
import { getCourseDetailBySlug } from "@/server/services/course.service";
import { AppError } from "@/server/errors";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { EnrollButton } from "@/components/learning/enroll-button";

export default async function CourseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ enroll?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const user = await getSessionUser();

  let detail: Awaited<ReturnType<typeof getCourseDetailBySlug>>;
  try {
    detail = await getCourseDetailBySlug(slug, user?.id);
  } catch (err) {
    if (err instanceof AppError && err.code === "NOT_FOUND") {
      notFound();
    }
    throw err;
  }

  const { course, enrollment, completedLessonIds } = detail;
  const completedSet = new Set(completedLessonIds);
  const firstLessonId =
    course.modules[0]?.topics[0]?.lessons[0]?.id ?? null;
  const resumeLessonId = enrollment?.lastLessonId ?? firstLessonId;

  const totalTopics = course.modules.reduce((n, m) => n + m.topics.length, 0);
  const totalLessons = course.modules.reduce(
    (n, m) => n + m.topics.reduce((tn, t) => tn + t.lessons.length, 0),
    0
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <Link
        href="/courses"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-teal transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to catalogue
      </Link>

      {/* Course Hero */}
      <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="teal">{course.levelLabel}</Badge>
          <Badge variant="default">{course.category.name}</Badge>
          <Badge variant="muted" className="capitalize">
            {course.difficulty.toLowerCase()}
          </Badge>
          {course.isSample && <Badge variant="saffron">Sample content</Badge>}
        </div>

        <div className="space-y-3">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink leading-tight">
            {course.title}
          </h1>
          <p className="text-base sm:text-lg text-ink-soft leading-relaxed max-w-3xl">
            {course.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Layers className="h-4 w-4 text-teal" />
            {course.modules.length} modules · {totalTopics} topics · {totalLessons} lessons
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-teal" />
            ~{course.estimatedHours} hours
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-success">
            100% Free
          </span>
        </div>

        <div className="pt-2">
          <EnrollButton
            courseSlug={course.slug}
            isLoggedIn={Boolean(user)}
            isEnrolled={Boolean(enrollment)}
            resumeLessonId={resumeLessonId}
            autoEnroll={sp.enroll === "1"}
          />
        </div>
      </div>

      {/* Objectives & Prerequisites */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="h-5 w-5 text-teal" />
              What you&apos;ll learn
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-sm text-ink-soft">
              {course.learningObjectives.map((obj, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <BookOpen className="h-5 w-5 text-teal" />
              Prerequisites
            </CardTitle>
          </CardHeader>
          <CardContent>
            {course.prerequisites.length === 0 ? (
              <p className="text-sm text-muted">No prior prerequisites required.</p>
            ) : (
              <ul className="list-disc pl-5 space-y-2 text-sm text-ink-soft">
                {course.prerequisites.map((pre, idx) => (
                  <li key={idx}>{pre}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Structured Curriculum */}
      <Card>
        <CardHeader>
          <CardTitle>Course Syllabus</CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion
            type="multiple"
            defaultValue={course.modules.map((m) => m.id)}
          >
            {course.modules.map((mod) => (
              <AccordionItem key={mod.id} value={mod.id}>
                <AccordionTrigger>
                  <div>
                    <div className="text-base font-semibold text-ink">
                      Module {mod.order}: {mod.title}
                    </div>
                    <div className="text-xs font-normal text-muted mt-0.5">
                      {mod.summary}
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3 pl-1">
                    {mod.topics.map((topic) => (
                      <div
                        key={topic.id}
                        className="rounded-xl border border-border bg-paper/60 p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-sm text-ink">
                            {topic.title}
                          </span>
                          <Badge
                            variant={
                              topic.examImportance === "HIGH"
                                ? "saffron"
                                : "muted"
                            }
                          >
                            {topic.examImportance === "HIGH"
                              ? "High exam priority"
                              : "Core concept"}
                          </Badge>
                        </div>
                        <div className="space-y-1.5">
                          {topic.lessons.map((lesson) => {
                            const done = completedSet.has(lesson.id);
                            return (
                              <div
                                key={lesson.id}
                                className="flex items-center justify-between text-xs text-ink-soft py-1"
                              >
                                <div className="flex items-center gap-2">
                                  <CheckCircle2
                                    className={
                                      done
                                        ? "h-3.5 w-3.5 text-success"
                                        : "h-3.5 w-3.5 text-border"
                                    }
                                  />
                                  {enrollment ? (
                                    <Link
                                      href={`/learn/${course.slug}/${lesson.id}`}
                                      className="hover:text-teal hover:underline font-medium"
                                    >
                                      {lesson.title}
                                    </Link>
                                  ) : (
                                    <span>{lesson.title}</span>
                                  )}
                                </div>
                                <span className="text-muted">
                                  {lesson.estimatedMinutes} min
                                </span>
                              </div>
                            );
                          })}
                          {topic.quiz && (
                            <div className="flex items-center gap-2 text-xs text-teal pt-1">
                              <FileQuestion className="h-3.5 w-3.5" />
                              {enrollment ? (
                                <Link
                                  href={`/learn/${course.slug}/quiz/${topic.id}`}
                                  className="hover:underline font-medium"
                                >
                                  {topic.quiz.title}
                                </Link>
                              ) : (
                                <span>{topic.quiz.title}</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
}
