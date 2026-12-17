import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/server/auth/guards";
import { getTopicQuizForLearner } from "@/server/services/quiz.service";
import { AppError } from "@/server/errors";
import { Card, CardContent } from "@/components/ui/card";
import { EnrollButton } from "@/components/learning/enroll-button";
import { QuizPlayer } from "@/components/learning/quiz-player";

export default async function TopicQuizPage({
  params,
}: {
  params: Promise<{ courseSlug: string; topicId: string }>;
}) {
  const { courseSlug, topicId } = await params;
  const user = await requireUser(`/learn/${courseSlug}/quiz/${topicId}`);

  let data: Awaited<ReturnType<typeof getTopicQuizForLearner>>;
  try {
    data = await getTopicQuizForLearner(user.id, topicId);
  } catch (err) {
    if (err instanceof AppError && err.code === "NOT_ENROLLED") {
      return (
        <div className="mx-auto max-w-xl py-12">
          <Card>
            <CardContent className="p-8 text-center space-y-4">
              <h1 className="font-serif text-2xl font-bold text-ink">
                Enroll for free to take this quiz
              </h1>
              <p className="text-sm text-muted">
                Please enroll in the course first so we can save your quiz results
                and topic mastery.
              </p>
              <div className="flex justify-center pt-2">
                <EnrollButton
                  courseSlug={courseSlug}
                  isLoggedIn={true}
                  isEnrolled={false}
                  resumeLessonId={null}
                />
              </div>
              <Link
                href={`/courses/${courseSlug}`}
                className="text-xs text-muted hover:text-teal underline"
              >
                View course overview
              </Link>
            </CardContent>
          </Card>
        </div>
      );
    }
    if (err instanceof AppError && err.code === "NOT_FOUND") {
      notFound();
    }
    throw err;
  }

  return (
    <QuizPlayer
      courseSlug={data.course.slug}
      courseTitle={data.course.title}
      topic={data.topic}
      quiz={data.quiz}
    />
  );
}
