import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { SCHOOL_COURSES } from "./courses/school";
import { COLLEGE_COURSES } from "./courses/college";
import { LEISURE_ACTIVITIES } from "./leisure";

const prisma = new PrismaClient();

const CATEGORIES = [
  { slug: "mathematics", name: "Mathematics", icon: "Sigma" },
  { slug: "science", name: "Science", icon: "Atom" },
  { slug: "computer-science", name: "Computer Science", icon: "Binary" },
];

async function main() {
  console.log("[seed] Seeding categories...");
  const categoryMap = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const row = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, icon: cat.icon },
      create: cat,
    });
    categoryMap.set(cat.slug, row.id);
  }

  const allCourses = [...SCHOOL_COURSES, ...COLLEGE_COURSES];
  console.log(`[seed] Seeding ${allCourses.length} sample courses...`);

  for (const c of allCourses) {
    const categoryId = categoryMap.get(c.categorySlug);
    if (!categoryId) throw new Error(`Missing category ${c.categorySlug}`);

    // Upsert course; rebuild modules/topics/lessons/quizzes cleanly if absent
    const course = await prisma.course.upsert({
      where: { slug: c.slug },
      update: {
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        level: c.level,
        levelLabel: c.levelLabel,
        gradeMin: c.gradeMin ?? null,
        gradeMax: c.gradeMax ?? null,
        yearMin: c.yearMin ?? null,
        yearMax: c.yearMax ?? null,
        board: c.board ?? null,
        categoryId,
        difficulty: c.difficulty,
        learningObjectives: c.learningObjectives,
        prerequisites: c.prerequisites,
        estimatedHours: c.estimatedHours,
        tags: c.tags,
        coverHue: c.coverHue,
        isSample: true,
        published: true,
      },
      create: {
        slug: c.slug,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        level: c.level,
        levelLabel: c.levelLabel,
        gradeMin: c.gradeMin ?? null,
        gradeMax: c.gradeMax ?? null,
        yearMin: c.yearMin ?? null,
        yearMax: c.yearMax ?? null,
        board: c.board ?? null,
        categoryId,
        difficulty: c.difficulty,
        learningObjectives: c.learningObjectives,
        prerequisites: c.prerequisites,
        estimatedHours: c.estimatedHours,
        tags: c.tags,
        coverHue: c.coverHue,
        isSample: true,
        published: true,
      },
    });

    for (let mIdx = 0; mIdx < c.modules.length; mIdx++) {
      const m = c.modules[mIdx];
      const mod = await prisma.module.upsert({
        where: {
          courseId_order: { courseId: course.id, order: mIdx + 1 },
        },
        update: { title: m.title, summary: m.summary },
        create: {
          courseId: course.id,
          title: m.title,
          summary: m.summary,
          order: mIdx + 1,
        },
      });

      for (let tIdx = 0; tIdx < m.topics.length; tIdx++) {
        const t = m.topics[tIdx];
        const topic = await prisma.topic.upsert({
          where: {
            moduleId_order: { moduleId: mod.id, order: tIdx + 1 },
          },
          update: {
            courseId: course.id,
            title: t.title,
            slug: t.slug,
            summary: t.summary,
            examImportance: t.examImportance,
            keyTerms: t.keyTerms,
          },
          create: {
            moduleId: mod.id,
            courseId: course.id,
            title: t.title,
            slug: t.slug,
            summary: t.summary,
            order: tIdx + 1,
            examImportance: t.examImportance,
            keyTerms: t.keyTerms,
          },
        });

        await prisma.lesson.upsert({
          where: {
            topicId_order: { topicId: topic.id, order: 1 },
          },
          update: {
            title: t.lesson.title,
            contentMarkdown: t.lesson.contentMarkdown,
            estimatedMinutes: t.lesson.estimatedMinutes,
            resources: t.lesson.resources,
          },
          create: {
            topicId: topic.id,
            title: t.lesson.title,
            order: 1,
            contentMarkdown: t.lesson.contentMarkdown,
            estimatedMinutes: t.lesson.estimatedMinutes,
            resources: t.lesson.resources,
          },
        });

        const quiz = await prisma.quiz.upsert({
          where: { topicId: topic.id },
          update: { title: t.quizTitle },
          create: { topicId: topic.id, title: t.quizTitle },
        });

        for (let qIdx = 0; qIdx < t.questions.length; qIdx++) {
          const q = t.questions[qIdx];
          await prisma.quizQuestion.upsert({
            where: {
              quizId_order: { quizId: quiz.id, order: qIdx + 1 },
            },
            update: {
              prompt: q.prompt,
              options: q.options,
              correctIndex: q.correctIndex,
              explanation: q.explanation,
            },
            create: {
              quizId: quiz.id,
              order: qIdx + 1,
              prompt: q.prompt,
              options: q.options,
              correctIndex: q.correctIndex,
              explanation: q.explanation,
            },
          });
        }
      }
    }
  }

  console.log("[seed] Seeding leisure activities...");
  for (const act of LEISURE_ACTIVITIES) {
    await prisma.leisureActivity.upsert({
      where: { slug: act.slug },
      update: {
        name: act.name,
        description: act.description,
        kind: act.kind,
        enabled: act.enabled,
      },
      create: act,
    });
  }

  if (process.env.NODE_ENV !== "production" && process.env.SEED_DEMO !== "false") {
    console.log("[seed] Seeding non-production demo student accounts (no fake activity)...");
    const demoHash = await bcrypt.hash("DemoPass123!", 12);

    const schoolDemo = await prisma.user.upsert({
      where: { email: "demo.school@lumora.local" },
      update: {},
      create: {
        email: "demo.school@lumora.local",
        name: "Aarav (Demo School)",
        passwordHash: demoHash,
        role: "STUDENT",
        profile: {
          create: {
            category: "SCHOOL",
            schoolGrade: 10,
            board: "CBSE",
            subjects: ["Mathematics", "Science"],
            objective: "EXAM_PREP",
            learningMode: "EXAM",
            preferredFormats: ["DETAILED_NOTES", "REVISION_SHEET", "QUIZ"],
            guardianConsentAt: new Date(),
          },
        },
        focusSettings: { create: {} },
        leisureSettings: { create: { sessionMinutes: 10, dailyMinutes: 20 } },
      },
    });

    const collegeDemo = await prisma.user.upsert({
      where: { email: "demo.college@lumora.local" },
      update: {},
      create: {
        email: "demo.college@lumora.local",
        name: "Diya (Demo College)",
        passwordHash: demoHash,
        role: "STUDENT",
        profile: {
          create: {
            category: "COLLEGE",
            collegeYear: 2,
            semester: 4,
            program: "B.Tech Computer Science",
            subjects: ["Data Structures & Algorithms", "Database Management Systems"],
            objective: "EXPLORE",
            learningMode: "EXPLORATION",
            preferredFormats: ["DETAILED_NOTES", "SLIDES", "PRACTICE_QUESTIONS"],
          },
        },
        focusSettings: { create: {} },
        leisureSettings: { create: { sessionMinutes: 15, dailyMinutes: 30 } },
      },
    });

    console.log(`[seed] Demo accounts ready: ${schoolDemo.email}, ${collegeDemo.email}`);
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPass = process.env.SEED_ADMIN_PASSWORD?.trim();
  if (adminEmail && adminPass) {
    const adminHash = await bcrypt.hash(adminPass, 12);
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: { role: "ADMIN" },
      create: {
        email: adminEmail,
        name: "Lumora Admin",
        passwordHash: adminHash,
        role: "ADMIN",
        profile: {
          create: {
            category: "COLLEGE",
            collegeYear: 4,
            subjects: ["Computer Science"],
            objective: "EXPLORE",
            learningMode: "EXPLORATION",
            preferredFormats: ["DETAILED_NOTES"],
          },
        },
        focusSettings: { create: {} },
        leisureSettings: { create: { sessionMinutes: 15, dailyMinutes: 30 } },
      },
    });
    console.log(`[seed] Admin account ensured: ${adminEmail}`);
  }

  console.log("[seed] Done.");
}

main()
  .catch((err) => {
    console.error("[seed] Failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
