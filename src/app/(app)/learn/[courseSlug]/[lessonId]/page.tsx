import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { getLessonForLearner } from "@/server/services/progress.service";
import { AppError } from "@/server/errors";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EnrollButton } from "@/components/learning/enroll-button";
import { LessonViewer } from "@/components/learning/lesson-viewer";

export default async function LearnLessonPage({
  params,
}: {
  params: Promise<{ courseSlug: string; lessonId: string }>;
}) {
  const { courseSlug, lessonId } = await params;
  const user = await requireUser(`/learn/${courseSlug}/${lessonId}`);

  let data: Awaited<ReturnType<typeof getLessonForLearner>>;
  try {
    data = await getLessonForLearner(user.id, courseSlug, lessonId);
  } catch (err) {
    if (err instanceof AppError && err.code === "NOT_FOUND") {
      notFound();
    }
    throw err;
  }

  if (!data.enrolled) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <Card>
          <CardContent className="p-8 text-center space-y-5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-soft text-teal">
              <BookOpen className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <Badge variant="teal">{data.course.levelLabel}</Badge>
              <h1 className="font-serif text-2xl font-bold text-ink">
                Enroll for free to start learning
              </h1>
              <p className="text-sm text-muted">
                Enroll in <strong>{data.course.title}</strong> to unlock all
                lessons, topic quizzes, and progress tracking—completely free.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <EnrollButton
                courseSlug={data.course.slug}
                isLoggedIn={true}
                isEnrolled={false}
                resumeLessonId={null}
              />
            </div>
            <div>
              <Link
                href={`/courses/${data.course.slug}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-teal"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to course overview
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const rawResources = Array.isArray(data.lesson.resources)
    ? (data.lesson.resources as { provider: string; title: string; url: string }[])
    : [];

  return (
    <LessonViewer
      course={data.course}
      lesson={{
        id: data.lesson.id,
        title: data.lesson.title,
        contentMarkdown: data.lesson.contentMarkdown,
        estimatedMinutes: data.lesson.estimatedMinutes,
        resources: rawResources,
        topic: {
          id: data.lesson.topic.id,
          title: data.lesson.topic.title,
          examImportance: data.lesson.topic.examImportance,
          module: { title: data.lesson.topic.module.title },
          quiz: data.lesson.topic.quiz,
        },
      }}
      initialCompletedIds={data.completedLessonIds}
      initialScrollFraction={
        data.currentProgress?.status === "IN_PROGRESS"
          ? data.currentProgress.scrollFraction
          : 0
      }
      prevLesson={data.prevLesson}
      nextLesson={data.nextLesson}
    />
  );
}
