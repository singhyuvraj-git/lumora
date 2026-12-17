import Link from "next/link";
import { TrendingUp } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { getStudentDashboardData } from "@/server/services/dashboard.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressChartsLoader } from "@/components/dashboard/progress-charts-loader";

export const metadata = {
  title: "Progress & Topic Mastery",
};

export default async function ProgressPage() {
  const user = await requireUser("/progress");
  const data = await getStudentDashboardData(
    user.id,
    user.profile?.timezone ?? "Asia/Kolkata"
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          Learning Progress &amp; Topic Mastery
        </h1>
        <p className="text-sm text-muted mt-1">
          Detailed topic mastery scores, quiz history, and weekly study time—all
          computed from your actual recorded activity.
        </p>
      </div>

      <ProgressChartsLoader
        weeklyData={data.weeklyChart}
        quizData={data.quizHistoryChart}
      />

      {data.courseTopicBreakdown.length === 0 ? (
        <EmptyState
          icon={<TrendingUp className="h-6 w-6" />}
          title="No course mastery data yet"
          description="Enroll in a free course and complete lessons or quizzes to view your topic-by-topic mastery breakdown."
          action={
            <Button asChild>
              <Link href="/courses">Browse courses</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {data.courseTopicBreakdown.map((course) => (
            <Card key={course.courseId}>
              <CardHeader>
                <CardTitle>{course.courseTitle}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-border text-left text-xs text-muted">
                        <th className="py-2.5 pr-4">Topic</th>
                        <th className="py-2.5 px-3">Lessons</th>
                        <th className="py-2.5 px-3">Quiz Avg / Last</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 pl-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {course.topics.map((t) => {
                        const badgeVar =
                          t.label === "Strong"
                            ? "success"
                            : t.label === "Needs revision"
                            ? "saffron"
                            : t.label === "In progress"
                            ? "teal"
                            : "muted";

                        return (
                          <tr key={t.topicId}>
                            <td className="py-3 pr-4 font-medium text-ink">
                              {t.topicTitle}
                            </td>
                            <td className="py-3 px-3 text-xs text-muted">
                              {t.completedLessons}/{t.totalLessons}
                            </td>
                            <td className="py-3 px-3 text-xs text-muted">
                              {t.quizAttempts > 0
                                ? `${Math.round(t.avgQuizPct ?? 0)}% avg · ${Math.round(
                                    t.lastQuizPct ?? 0
                                  )}% last (${t.quizAttempts}x)`
                                : "Not attempted"}
                            </td>
                            <td className="py-3 px-3">
                              <Badge variant={badgeVar}>{t.label}</Badge>
                            </td>
                            <td className="py-3 pl-3 text-right space-x-2 text-xs">
                              {t.firstLessonId && (
                                <Link
                                  href={`/learn/${course.courseSlug}/${t.firstLessonId}`}
                                  className="font-semibold text-teal hover:underline"
                                >
                                  Lesson
                                </Link>
                              )}
                              <Link
                                href={`/learn/${course.courseSlug}/quiz/${t.topicId}`}
                                className="font-semibold text-teal hover:underline"
                              >
                                Quiz
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
