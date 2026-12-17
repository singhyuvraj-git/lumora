import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Compass } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { getEnrolledCourses } from "@/server/services/enrollment.service";
import { formatMinutes } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AnimatedProgressBar } from "@/components/ui/animated-progress";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = {
  title: "My Courses",
};

export default async function MyCoursesPage() {
  const user = await requireUser("/my-courses");
  const enrollments = await getEnrolledCourses(user.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
            My Courses
          </h1>
          <p className="text-sm text-muted mt-1">
            Resume right where you left off or explore new subjects.
          </p>
        </div>
        <Button variant="secondary" asChild>
          <Link href="/courses">
            <Compass className="h-4 w-4" />
            Browse catalogue
          </Link>
        </Button>
      </div>

      {enrollments.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="You haven't enrolled in any courses yet"
          description="Explore our free school and college courses to start tracking lessons, quizzes, and topic mastery."
          action={
            <Button asChild>
              <Link href="/courses">Browse free courses</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {enrollments.map((item) => (
            <Card key={item.id} className="overflow-hidden">
              <CardContent className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="teal">{item.course.levelLabel}</Badge>
                  {item.course.isSample && (
                    <Badge variant="saffron">Sample content</Badge>
                  )}
                </div>

                <div>
                  <Link
                    href={`/courses/${item.course.slug}`}
                    className="font-serif text-xl font-semibold text-ink hover:text-teal transition-colors"
                  >
                    {item.course.title}
                  </Link>
                  <p className="text-sm text-muted mt-1 line-clamp-2">
                    {item.course.subtitle}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink">
                      {item.completedLessons} of {item.totalLessons} lessons completed
                    </span>
                    <span className="font-semibold text-teal">
                      {item.progressPct}%
                    </span>
                  </div>
                  <AnimatedProgressBar
                    value={item.progressPct}
                    label={`${item.course.title} progress`}
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border/70">
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                    <Clock className="h-3.5 w-3.5" />
                    {formatMinutes(item.totalSeconds / 60)} studied
                  </span>
                  {item.resumeLessonId && (
                    <Button size="sm" asChild>
                      <Link
                        href={`/learn/${item.course.slug}/${item.resumeLessonId}`}
                      >
                        {item.completedLessons > 0 ? "Resume" : "Start learning"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
