import { describe, expect, it } from "vitest";
import { z } from "zod";
import { deriveRecommendations } from "@/server/services/recommendation.service";
import { computeFocusInsights, FOCUS_DISCLAIMER } from "@/server/services/focus.service";
import {
  buildDirectYouTubeSearchUrl,
  buildEducationalVideoQuery,
  parseIsoDurationSeconds,
  rankVideos,
} from "@/server/integrations/youtube";
import {
  parseJsonWithRetry,
  parseMarkdownSections,
} from "@/server/ai/schemas";
import {
  completeAI,
  createProviderById,
  getConfiguredProviders,
} from "@/server/ai/registry";
import { GroqProvider, DEFAULT_GROQ_MODEL } from "@/server/ai/providers/groq";
import { AIProviderError, type AIProvider } from "@/server/ai/types";

describe("recommendation rules with real-number reasons", () => {
  it("generates REVISION, SIMPLER_EXPLANATION, TAKE_QUIZ, and RESUME_LESSON citing real metrics", () => {
    const recs = deriveRecommendations({
      inProgressLesson: {
        lessonId: "les-1",
        lessonTitle: "Binary Search Trees",
        courseId: "c-dsa",
        courseSlug: "dsa",
        activeSeconds: 420,
        scrollFraction: 0.45,
      },
      hasEnrollments: true,
      suggestedCourses: [],
      topics: [
        {
          topicId: "top-tx",
          topicTitle: "Transaction Management",
          courseId: "c-dbms",
          courseSlug: "dbms",
          firstLessonId: "les-tx",
          estimatedMinutes: 12,
          activeSeconds: 700,
          completedLessons: 1,
          totalLessons: 1,
          masteryScore: 0.42,
          quizAttempts: 2,
          lastQuizPct: 45,
          avgQuizPct: 48,
          doubtCount7d: 4,
          confusedCount: 1,
          lastActivityAtMs: Date.now(),
        },
        {
          topicId: "top-norm",
          topicTitle: "Normalisation",
          courseId: "c-dbms",
          courseSlug: "dbms",
          firstLessonId: "les-norm",
          estimatedMinutes: 12,
          activeSeconds: 600,
          completedLessons: 1,
          totalLessons: 1,
          masteryScore: 0.3,
          quizAttempts: 0,
          lastQuizPct: null,
          avgQuizPct: null,
          doubtCount7d: 0,
          confusedCount: 0,
          lastActivityAtMs: Date.now(),
        },
      ],
    });

    const resume = recs.find((r) => r.type === "RESUME_LESSON");
    expect(resume?.reason).toContain("7 min");
    expect(resume?.reason).toContain("45%");

    const revision = recs.find((r) => r.type === "REVISION");
    expect(revision?.title).toContain("Transaction Management");
    expect(revision?.reason).toContain("45%");
    expect(revision?.reason).toContain("2 attempts");

    const simpler = recs.find((r) => r.type === "SIMPLER_EXPLANATION");
    expect(simpler?.reason).toContain("4 inline doubts");

    const takeQuiz = recs.find((r) => r.type === "TAKE_QUIZ");
    expect(takeQuiz?.title).toContain("Normalisation");
    expect(takeQuiz?.reason).toContain("1/1 lessons");
  });
});

describe("focus insights rule engine", () => {
  it("requires at least 5 finished sessions before emitting insights", () => {
    const res = computeFocusInsights([
      {
        focusMinutes: 50,
        status: "ABANDONED",
        pauseCount: 5,
        tabLeaveCount: 5,
        focusRating: 1,
        goalAchieved: false,
      },
    ]);
    expect(res.ready).toBe(false);
    expect(res.neededSessions).toBe(4);
    expect(res.disclaimer).toBe(FOCUS_DISCLAIMER);
  });

  it("recommends shorter intervals and distraction tips when long sessions fail frequently", () => {
    const sessions = Array.from({ length: 6 }, (_, i) => ({
      focusMinutes: 50,
      status: (i === 0 ? "COMPLETED" : "ABANDONED") as "COMPLETED" | "ABANDONED",
      pauseCount: 4,
      tabLeaveCount: 5,
      focusRating: 2,
      goalAchieved: false,
    }));

    const res = computeFocusInsights(sessions);
    expect(res.ready).toBe(true);
    const ids = res.insights.map((x) => x.id);
    expect(ids).toContain("shorter_intervals");
    expect(ids).toContain("reduce_interruptions");
    expect(ids).toContain("single_tab_focus");
    expect(ids).toContain("active_recall_shift");
    expect(ids).toContain("smaller_session_goals");
  });
});

describe("YouTube video ranking & ISO duration parser", () => {
  it("parses ISO-8601 video durations accurately", () => {
    expect(parseIsoDurationSeconds("PT14M30S")).toBe(870);
    expect(parseIsoDurationSeconds("PT1H2M5S")).toBe(3725);
  });

  it("prioritises topic-specific videos from trusted channels over broad playlists or #shorts", () => {
    const ranked = rankVideos(
      [
        {
          videoId: "broad-1",
          title: "Data Structures Full Course 10 Hours Playlist",
          description: "Complete course on arrays, linked lists, graphs",
          channelTitle: "Random Channel",
          thumbnailUrl: "https://i.ytimg.com/vi/1/mqdefault.jpg",
          publishedAt: "2025-01-01",
          durationSec: 36_000,
          viewCount: 500_000,
        },
        {
          videoId: "short-1",
          title: "Binary Search Trees in 30 seconds #shorts",
          description: "Quick short",
          channelTitle: "Random Shorts",
          thumbnailUrl: "https://i.ytimg.com/vi/2/mqdefault.jpg",
          publishedAt: "2025-01-01",
          durationSec: 30,
          viewCount: 100_000,
        },
        {
          videoId: "exact-1",
          title: "Binary Search Trees: Insertion and Deletion Explained",
          description: "Step-by-step lecture on Binary Search Trees (BST)",
          channelTitle: "Abdul Bari",
          thumbnailUrl: "https://i.ytimg.com/vi/3/mqdefault.jpg",
          publishedAt: "2025-01-01",
          durationSec: 960, // 16 min
          viewCount: 250_000,
        },
      ],
      "Binary Search Trees"
    );

    expect(ranked[0].videoId).toBe("exact-1");
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
  });
});

describe("AI output parsers & Zod retry loop", () => {
  it("splits markdown into ## sections", () => {
    const parsed = parseMarkdownSections(
      "## Intuition\nTrees are hierarchical.\n\n## Complexity\nSearch takes $O(\\log n)$."
    );
    expect(parsed.sections).toHaveLength(2);
    expect(parsed.sections[0].heading).toBe("Intuition");
    expect(parsed.sections[1].heading).toBe("Complexity");
  });

  it("retries once with validation error feedback when first JSON output is invalid", async () => {
    const schema = z.object({ answer: z.number().int() });
    let calls = 0;
    let feedbackReceived: string | undefined;

    const result = await parseJsonWithRetry(schema, async (retryErr) => {
      calls++;
      feedbackReceived = retryErr;
      if (calls === 1) {
        return {
          text: '{"answer": "not-a-number"}',
          provider: "test",
          model: "m1",
        };
      }
      return {
        text: "```json\n{\"answer\": 42}\n```",
        provider: "test",
        model: "m1",
      };
    });

    expect(calls).toBe(2);
    expect(feedbackReceived).toContain("answer");
    expect(result.data).toEqual({ answer: 42 });
  });
});

describe("AI provider registry fallback", () => {
  it("falls back to secondary provider on retryable error", async () => {
    const failingPrimary: AIProvider = {
      id: "primary",
      model: "p-1",
      isConfigured: () => true,
      async complete() {
        throw new AIProviderError("primary", "HTTP 429 rate limit", {
          status: 429,
          retryable: true,
        });
      },
    };

    const workingFallback: AIProvider = {
      id: "fallback",
      model: "f-1",
      isConfigured: () => true,
      async complete() {
        return {
          text: "Fallback response succeeded",
          provider: "fallback",
          model: "f-1",
        };
      },
    };

    const res = await completeAI(
      {
        system: "Tutor",
        messages: [{ role: "user", content: "Explain trees" }],
      },
      [failingPrimary, workingFallback]
    );

    expect(res.provider).toBe("fallback");
    expect(res.text).toBe("Fallback response succeeded");
  });

  it("does not fall back when error is non-retryable (e.g., 401 bad key)", async () => {
    let fallbackCalled = false;
    const badKeyPrimary: AIProvider = {
      id: "primary",
      model: "p-1",
      isConfigured: () => true,
      async complete() {
        throw new AIProviderError("primary", "HTTP 401 unauthorized", {
          status: 401,
          retryable: false,
        });
      },
    };
    const fallback: AIProvider = {
      id: "fallback",
      model: "f-1",
      isConfigured: () => true,
      async complete() {
        fallbackCalled = true;
        return { text: "ok", provider: "fallback", model: "f-1" };
      },
    };

    await expect(
      completeAI(
        { system: "s", messages: [{ role: "user", content: "hi" }] },
        [badKeyPrimary, fallback]
      )
    ).rejects.toThrow(/401/);
    expect(fallbackCalled).toBe(false);
  });

  it("registers GroqProvider with openai/gpt-oss-20b default and wires gemini -> groq fallback chain", () => {
    const prevPrimary = process.env.AI_PROVIDER;
    const prevFallback = process.env.AI_FALLBACK_PROVIDERS;
    const prevGeminiKey = process.env.GEMINI_API_KEY;
    const prevGroqKey = process.env.GROQ_API_KEY;
    const prevGroqModel = process.env.GROQ_MODEL;

    try {
      process.env.AI_PROVIDER = "gemini";
      process.env.AI_FALLBACK_PROVIDERS = "groq";
      process.env.GEMINI_API_KEY = "test-gemini-key";
      process.env.GROQ_API_KEY = "test-groq-key";
      delete process.env.GROQ_MODEL;

      const groq = createProviderById("groq");
      expect(groq).not.toBeNull();
      expect(groq?.id).toBe("groq");
      expect(groq?.model).toBe(DEFAULT_GROQ_MODEL);
      expect(groq?.isConfigured()).toBe(true);

      const chain = getConfiguredProviders();
      expect(chain.map((p) => p.id)).toEqual(["gemini", "groq"]);
    } finally {
      process.env.AI_PROVIDER = prevPrimary;
      process.env.AI_FALLBACK_PROVIDERS = prevFallback;
      process.env.GEMINI_API_KEY = prevGeminiKey;
      process.env.GROQ_API_KEY = prevGroqKey;
      if (prevGroqModel !== undefined) process.env.GROQ_MODEL = prevGroqModel;
    }
  });

  it("fails over to Groq across 429 rate-limit, 503 outage, and timeout errors", async () => {
    for (const errCase of [
      new AIProviderError("gemini", "Gemini HTTP 429 rate limit", {
        status: 429,
        retryable: true,
      }),
      new AIProviderError("gemini", "Gemini HTTP 503 unavailable", {
        status: 503,
        retryable: true,
      }),
      new AIProviderError("gemini", "Gemini request timed out after 90 seconds.", {
        retryable: true,
      }),
    ]) {
      const failingGemini: AIProvider = {
        id: "gemini",
        model: "gemini-2.5-flash",
        isConfigured: () => true,
        async complete() {
          throw errCase;
        },
      };
      const groqFallback: AIProvider = {
        id: "groq",
        model: "openai/gpt-oss-20b",
        isConfigured: () => true,
        async complete() {
          return {
            text: "Groq fallback answer",
            provider: "groq",
            model: "openai/gpt-oss-20b",
          };
        },
      };

      const res = await completeAI(
        {
          system: "Calibrated tutor",
          messages: [{ role: "user", content: "Explain BST search" }],
        },
        [failingGemini, groqFallback]
      );
      expect(res.provider).toBe("groq");
      expect(res.model).toBe("openai/gpt-oss-20b");
    }
  });

  it("GroqProvider retries without strict response_format if json_validate_failed occurs", async () => {
    const originalFetch = globalThis.fetch;
    let fetchCalls = 0;

    try {
      globalThis.fetch = (async (_input, init) => {
        fetchCalls++;
        const parsedBody = JSON.parse(String(init?.body ?? "{}"));
        // Verify reasoning headroom >= 4096 even when caller passed 500
        expect(parsedBody.max_tokens).toBeGreaterThanOrEqual(4096);

        if (fetchCalls === 1) {
          expect(parsedBody.response_format).toEqual({ type: "json_object" });
          return new Response(
            JSON.stringify({
              error: { code: "json_validate_failed", message: "fenced json" },
            }),
            { status: 400 }
          );
        }
        expect(parsedBody.response_format).toBeUndefined();
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: '```json\n{"ok": true}\n```',
                },
              },
            ],
          }),
          { status: 200 }
        );
      }) as typeof fetch;

      const groq = new GroqProvider({
        apiKey: "gsk_unit_test_secret",
        model: "openai/gpt-oss-20b",
      });

      const out = await groq.complete({
        system: "Return JSON",
        messages: [{ role: "user", content: "Test" }],
        json: true,
        maxTokens: 500,
      });

      expect(fetchCalls).toBe(2);
      expect(out.provider).toBe("groq");
      expect(out.text).toContain('"ok": true');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

describe("YouTube free-first query builder & fallback URL generation", () => {
  it("incorporates topic, academic level, preferred language, and learning difficulty", () => {
    const schoolHindiBeginner = buildEducationalVideoQuery({
      topic: "Quadratic Equations",
      subject: "Mathematics",
      category: "SCHOOL",
      schoolGrade: 10,
      language: "hi",
      difficulty: "BEGINNER",
    });
    expect(schoolHindiBeginner).toContain("Quadratic Equations");
    expect(schoolHindiBeginner).toContain("class 10");
    expect(schoolHindiBeginner).toContain("Mathematics");
    expect(schoolHindiBeginner).toContain("basics step by step");
    expect(schoolHindiBeginner).toContain("in Hindi");

    const collegeAdvancedUrl = buildDirectYouTubeSearchUrl({
      topic: "AVL Tree Rotations",
      subject: "Computer Science",
      category: "COLLEGE",
      collegeYear: 2,
      language: "en",
      difficulty: "ADVANCED",
    });
    expect(collegeAdvancedUrl).toMatch(
      /^https:\/\/www\.youtube\.com\/results\?search_query=/
    );
    expect(decodeURIComponent(collegeAdvancedUrl)).toContain(
      "AVL Tree Rotations university lecture Computer Science advanced in depth"
    );
  });
});
