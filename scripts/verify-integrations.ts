import fs from "node:fs";
import path from "node:path";

// Load .env before importing application server modules
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const idx = line.indexOf("=");
    const k = line.slice(0, idx).trim();
    const v = line.slice(idx + 1).trim().replace(/^"|"$/g, "");
    if (!(k in process.env)) {
      process.env[k] = v;
    }
  }
}

import { prisma } from "../src/server/db";
import { buildSystemPrompt } from "../src/server/ai/prompts/system";
import { buildMaterialGenerationPrompt } from "../src/server/ai/prompts/materials";
import {
  flashcardsContentSchema,
  parseJsonWithRetry,
} from "../src/server/ai/schemas";
import { AIProviderError, type AIProvider } from "../src/server/ai/types";
import { GroqProvider } from "../src/server/ai/providers/groq";
import {
  completeAI,
  getAIStatus,
  verifySingleProvider,
} from "../src/server/ai/registry";
import type { LearnerContext } from "../src/server/ai/engine";
import { searchEducationalVideos } from "../src/server/integrations/youtube";

const schoolCtx: LearnerContext = {
  userId: "verify-school",
  studentName: "Aarav",
  category: "SCHOOL",
  levelDescription: "School student — Class 10",
  boardOrProgram: "CBSE",
  subjects: ["Mathematics"],
  objective: "EXAM_PREP",
  mode: "EXAM",
  priorKnowledge: "Familiar with linear equations and factoring.",
  courseTitle: "Quadratic Equations (Class 10)",
  topicTitle: "Nature of Roots & Discriminant",
  topicKeyTerms: ["Discriminant", "Real roots"],
  lessonTitle: "Discriminant and Nature of Roots",
  lessonExcerpt: "For ax^2 + bx + c = 0, D = b^2 - 4ac determines root nature.",
  masteryLabel: "In progress",
  recentStruggles: [],
  studyRequestSummary: null,
};

const collegeCtx: LearnerContext = {
  userId: "verify-college",
  studentName: "Meera",
  category: "COLLEGE",
  levelDescription: "College student — Year 2, Semester 3",
  boardOrProgram: "B.Tech Computer Science",
  subjects: ["Data Structures and Algorithms"],
  objective: "SKILL_BUILDING",
  mode: "EXPLORATION",
  priorKnowledge: "Comfortable with arrays, pointers, and recursion.",
  courseTitle: "Data Structures & Algorithms",
  topicTitle: "Binary Search Trees",
  topicKeyTerms: ["BST invariant", "Inorder traversal"],
  lessonTitle: "BST Invariant and Search",
  lessonExcerpt: "Left subtree keys < node.key < right subtree keys.",
  masteryLabel: "Strong",
  recentStruggles: [],
  studyRequestSummary: null,
};

async function main() {
  const target = (process.argv[2] || "all").toLowerCase();
  console.log("=== Lumora Live AI & YouTube Integration Verifier ===");
  const status = getAIStatus();
  console.log(
    `Configured AI stack: primary=${status.primary} (${status.model}), fallbacks=[${status.fallbacks.join(
      ", "
    )}]`
  );

  // 1. Independent Groq verification (text + structured JSON flashcards)
  if (target === "all" || target === "groq") {
    console.log("\n[1/4] Testing Groq independently (verifySingleProvider('groq'))...");
    const res = await verifySingleProvider("groq", {
      system: buildSystemPrompt(schoolCtx),
      prompt:
        "In 2 short sentences for Class 10 CBSE exam revision, state what happens when D = b^2 - 4ac is zero.",
    });
    console.log(
      `  ✓ Groq text ok (${res.provider} / ${res.model} in ${res.latencyMs}ms):`
    );
    console.log(`    "${res.responseText.replace(/\s+/g, " ").slice(0, 220)}"`);

    const groq = new GroqProvider();
    const tJson = Date.now();
    const jsonRes = await parseJsonWithRetry(
      flashcardsContentSchema,
      (retryErr) =>
        groq.complete({
          system: buildSystemPrompt(collegeCtx),
          messages: [
            {
              role: "user",
              content: buildMaterialGenerationPrompt(
                "FLASHCARDS",
                collegeCtx,
                "Create 4 concise flashcards on Binary Search Tree invariants and time complexity.",
                retryErr
              ),
            },
          ],
          json: true,
          maxTokens: 4096,
          temperature: 0.3,
        })
    );
    console.log(
      `  ✓ Groq structured JSON schema ok (${jsonRes.data.cards.length} flashcards validated in ${
        Date.now() - tJson
      }ms)`
    );
  }

  // 2. Primary Gemini verification
  if (target === "all" || target === "gemini") {
    console.log("\n[2/4] Testing primary Gemini provider (verifySingleProvider('gemini'))...");
    const res = await verifySingleProvider("gemini", {
      system: buildSystemPrompt(collegeCtx),
      prompt:
        "In 2 concise sentences for a 2nd-year CS student, explain why inorder traversal of a BST yields sorted keys.",
    });
    console.log(
      `  ✓ Gemini primary ok (${res.provider} / ${res.model} in ${res.latencyMs}ms):`
    );
    console.log(`    "${res.responseText.replace(/\s+/g, " ").slice(0, 220)}"`);
  }

  // 3. Complete Failover Verification via completeAI()
  if (target === "all" || target === "failover") {
    console.log(
      "\n[3/4] Testing completeAI() automatic failover (Primary HTTP 429 -> Groq)..."
    );
    const rateLimitedPrimary: AIProvider = {
      id: "gemini",
      model: "gemini-2.5-flash",
      isConfigured: () => true,
      async complete() {
        throw new AIProviderError("gemini", "Simulated HTTP 429 rate limit", {
          status: 429,
          retryable: true,
        });
      },
    };
    const groqFallback = new GroqProvider();
    const failoverRes = await completeAI(
      {
        system: buildSystemPrompt(schoolCtx),
        messages: [
          {
            role: "user",
            content:
              "Give one concise Class 10 exam tip for avoiding sign mistakes in the quadratic formula.",
          },
        ],
        maxTokens: 1024,
        temperature: 0.2,
      },
      [rateLimitedPrimary, groqFallback]
    );
    if (failoverRes.provider !== "groq") {
      throw new Error(`Expected failover to groq, got ${failoverRes.provider}`);
    }
    console.log(
      `  ✓ Failover succeeded via ${failoverRes.provider} (${failoverRes.model}):`
    );
    console.log(
      `    "${failoverRes.text.replace(/\s+/g, " ").slice(0, 220)}"`
    );
  }

  // 4. YouTube Free-First API + DB Cache + Missing-Key Fallback Verification
  if (target === "all" || target === "youtube") {
    console.log(
      "\n[4/4] Testing YouTube Data API v3 search, PostgreSQL 24h cache & fallback URL..."
    );
    const params = {
      topic: "Binary Search Trees",
      subject: "Computer Science",
      category: "COLLEGE" as const,
      collegeYear: 2,
      language: "en",
      difficulty: "INTERMEDIATE" as const,
    };

    const first = await searchEducationalVideos(params);
    console.log(
      `  ✓ Live/cached search status=${first.status}, cached=${first.cached}, videos=${first.videos.length}`
    );
    if (first.videos[0]) {
      console.log(
        `    Top ranked: "${first.videos[0].title}" (${first.videos[0].channelTitle}) -> ${first.videos[0].videoUrl}`
      );
    }

    const second = await searchEducationalVideos(params);
    if (!second.cached) {
      throw new Error("Expected second identical YouTube search to hit DB cache!");
    }
    console.log(
      `  ✓ Second call served from PostgreSQL cache (cached=${second.cached}, 0 quota consumed)`
    );

    // Verify missing-key fallback on an uncached topic
    const savedKey = process.env.YOUTUBE_API_KEY;
    process.env.YOUTUBE_API_KEY = "";
    try {
      const fb = await searchEducationalVideos({
        topic: `Uncached Fallback Check ${Date.now()}`,
        category: "SCHOOL",
        schoolGrade: 10,
        language: "hi",
        difficulty: "BEGINNER",
      });
      console.log(
        `  ✓ Missing-key fallback verified: status=${fb.status}, fallback=${fb.fallback}`
      );
      console.log(`    Fallback URL: ${fb.fallbackSearchUrl}`);
    } finally {
      process.env.YOUTUBE_API_KEY = savedKey;
    }
  }

  console.log("\nAll requested live integration checks passed!");
}

main()
  .catch((err) => {
    console.error("Verification failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
