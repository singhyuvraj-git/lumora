import type { Difficulty, StudentCategory } from "@prisma/client";
import { Compass, Sparkles } from "lucide-react";
import { getSessionUser } from "@/server/auth/guards";
import { listCategories, listCourses } from "@/server/services/course.service";
import { CourseCard } from "@/components/learning/course-card";
import { CatalogueFilters } from "@/components/learning/catalogue-filters";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = {
  title: "Course Catalogue",
};

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    level?: string;
    category?: string;
    difficulty?: string;
    gradeOrYear?: string;
    duration?: string;
    sort?: string;
  }>;
}) {
  const sp = await searchParams;
  const user = await getSessionUser();

  const level =
    sp.level === "SCHOOL" || sp.level === "COLLEGE"
      ? (sp.level as StudentCategory)
      : undefined;
  const difficulty =
    sp.difficulty === "BEGINNER" ||
    sp.difficulty === "INTERMEDIATE" ||
    sp.difficulty === "ADVANCED"
      ? (sp.difficulty as Difficulty)
      : undefined;
  const duration =
    sp.duration === "short" ||
    sp.duration === "medium" ||
    sp.duration === "long"
      ? sp.duration
      : undefined;
  const sort =
    sp.sort === "recommended" || sp.sort === "title" || sp.sort === "duration"
      ? sp.sort
      : "recommended";

  const [categories, courses] = await Promise.all([
    listCategories(),
    listCourses(
      {
        q: sp.q,
        level,
        category: sp.category,
        difficulty,
        gradeOrYear: sp.gradeOrYear ? Number(sp.gradeOrYear) : undefined,
        duration,
        sort,
      },
      user?.profile ?? null
    ),
  ]);

  const noActiveFilters =
    !sp.q && !level && !sp.category && !difficulty && !duration;
  const recommended =
    user?.profile && noActiveFilters ? courses.slice(0, 3) : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-2">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
          Explore Free Courses
        </h1>
        <p className="text-muted max-w-2xl">
          Structured modules, interactive lessons, topic quizzes, and AI doubt
          support—free for every school and college student.
        </p>
      </div>

      <CatalogueFilters
        categories={categories.map((c) => ({ slug: c.slug, name: c.name }))}
        initial={{
          q: sp.q,
          level,
          category: sp.category,
          difficulty,
          duration,
          sort,
        }}
      />

      {recommended.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4.5 w-4.5 text-saffron" />
            <h2 className="font-serif text-xl font-semibold text-ink">
              Recommended for your profile
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recommended.map((c) => (
              <CourseCard key={`rec-${c.id}`} course={c} />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {noActiveFilters ? "All courses" : `Matching courses (${courses.length})`}
          </h2>
        </div>

        {courses.length === 0 ? (
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title="No courses match those filters"
            description="Try clearing a filter or searching for a broader topic—or head to Study Studio to generate custom materials on any topic."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
