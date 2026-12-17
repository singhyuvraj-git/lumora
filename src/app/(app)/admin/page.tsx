import { requireAdmin } from "@/server/auth/guards";
import { prisma } from "@/server/db";
import { LEISURE_DEFAULTS } from "@/config/leisure";
import { Card, CardContent } from "@/components/ui/card";
import { AdminPanelClient } from "@/components/admin/admin-panel";

export const metadata = {
  title: "Platform Administration",
};

export default async function AdminPage() {
  await requireAdmin();

  const [
    userCount,
    courseCount,
    enrollmentCount,
    materialCount,
    quizAttemptCount,
    courses,
    leisureSetting,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.course.count(),
    prisma.enrollment.count(),
    prisma.generatedMaterial.count(),
    prisma.quizAttempt.count(),
    prisma.course.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        category: true,
        _count: { select: { enrollments: true, topics: true } },
      },
    }),
    prisma.appSetting.findUnique({ where: { key: "leisure_defaults" } }),
  ]);

  const savedLeisure = (leisureSetting?.value ?? {}) as {
    schoolSessionMin?: number;
    schoolDailyMin?: number;
    collegeSessionMin?: number;
    collegeDailyMin?: number;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          Admin Overview
        </h1>
        <p className="text-sm text-muted mt-1">
          Manage published courses and platform-wide Break Zone default limits.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Registered Users", value: userCount },
          { label: "Total Courses", value: courseCount },
          { label: "Enrollments", value: enrollmentCount },
          { label: "AI Materials", value: materialCount },
          { label: "Quiz Attempts", value: quizAttemptCount },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <div className="text-xs text-muted">{stat.label}</div>
              <div className="font-serif text-2xl font-bold text-ink mt-1">
                {stat.value}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <AdminPanelClient
        initialCourses={courses.map((c) => ({
          id: c.id,
          title: c.title,
          levelLabel: c.levelLabel,
          categoryName: c.category.name,
          published: c.published,
          enrollments: c._count.enrollments,
          topics: c._count.topics,
        }))}
        initialLeisure={{
          schoolSessionMin:
            savedLeisure.schoolSessionMin ??
            LEISURE_DEFAULTS.SCHOOL.sessionMinutes,
          schoolDailyMin:
            savedLeisure.schoolDailyMin ?? LEISURE_DEFAULTS.SCHOOL.dailyMinutes,
          collegeSessionMin:
            savedLeisure.collegeSessionMin ??
            LEISURE_DEFAULTS.COLLEGE.sessionMinutes,
          collegeDailyMin:
            savedLeisure.collegeDailyMin ??
            LEISURE_DEFAULTS.COLLEGE.dailyMinutes,
        }}
      />
    </div>
  );
}
