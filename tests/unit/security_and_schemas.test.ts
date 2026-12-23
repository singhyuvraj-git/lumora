import { describe, expect, it, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { z } from "zod";
import { parseJsonWithRetry, stripJsonFences } from "@/server/ai/schemas";

describe("AI structured JSON fence extraction", () => {
  it("extracts JSON when wrapped in prose and markdown fences", () => {
    const raw =
      'Here is your structured output:\n```json\n{"topic": "Binary Search Trees", "count": 3}\n```\nHope this helps!';
    expect(stripJsonFences(raw)).toBe(
      '{"topic": "Binary Search Trees", "count": 3}'
    );
  });

  it("parses prose-wrapped fenced JSON on first attempt without wasting a retry", async () => {
    const schema = z.object({ topic: z.string(), count: z.number() });
    const generate = vi.fn().mockResolvedValue({
      text: 'Sure! Here is the JSON:\n```json\n{"topic":"Graphs","count":5}\n```',
      provider: "gemini",
      model: "gemini-2.5-flash",
    });

    const result = await parseJsonWithRetry(schema, generate);
    expect(result.data).toEqual({ topic: "Graphs", count: 5 });
    expect(generate).toHaveBeenCalledTimes(1);
  });
});

describe("reset-password atomic token consumption", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("rejects concurrent replay when updateMany claims 0 rows", async () => {
    const mockTx = {
      passwordResetToken: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
      user: {
        update: vi.fn(),
      },
    };

    vi.doMock("@/server/db", () => ({
      prisma: {
        passwordResetToken: {
          findUnique: vi.fn().mockResolvedValue({
            id: "tok-1",
            userId: "user-1",
            usedAt: null,
            expiresAt: new Date(Date.now() + 60_000),
          }),
        },
        $transaction: vi.fn(async (cb: (tx: typeof mockTx) => Promise<void>) =>
          cb(mockTx)
        ),
        rateLimitBucket: {
          upsert: vi.fn().mockResolvedValue({ count: 1 }),
        },
      },
    }));

    vi.doMock("@/server/auth/rate-limit", () => ({
      checkRateLimit: vi.fn().mockResolvedValue(undefined),
    }));

    vi.doMock("@/server/auth/session", () => ({
      deleteAllUserSessions: vi.fn().mockResolvedValue(undefined),
      hashToken: vi.fn((t: string) => `hash:${t}`),
      getSessionFromCookie: vi.fn().mockResolvedValue(null),
    }));

    const { POST } = await import("@/app/api/auth/reset-password/route");
    const req = new NextRequest("http://localhost:3000/api/auth/reset-password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        token: "valid-reset-token-1234567890",
        password: "NewStrongPassword123",
      }),
    });

    const res = await POST(req, { params: Promise.resolve({}) });
    expect(res.status).toBe(422);
    const json = await res.json();
    expect(json.error?.code).toBe("VALIDATION");
    expect(mockTx.user.update).not.toHaveBeenCalled();
  });
});

describe("PDF download privacy headers", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("sets Cache-Control: private, no-store and X-Content-Type-Options: nosniff", async () => {
    vi.doMock("@/server/auth/session", () => ({
      getSessionFromCookie: vi.fn().mockResolvedValue({
        user: { id: "user-1", role: "STUDENT" },
        token: "tok",
      }),
    }));

    vi.doMock("@/server/auth/rate-limit", () => ({
      checkRateLimit: vi.fn().mockResolvedValue(undefined),
    }));

    vi.doMock("@/server/services/pdf.service", () => ({
      renderMaterialPdf: vi.fn().mockResolvedValue({
        pdfBuffer: Buffer.from("%PDF-1.7\n"),
        title: "Binary Search Trees Notes",
      }),
    }));

    const { GET } = await import("@/app/api/materials/[id]/pdf/route");
    const req = new NextRequest("http://localhost:3000/api/materials/mat-1/pdf");
    const res = await GET(req, { params: Promise.resolve({ id: "mat-1" }) });

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("content-type")).toBe("application/pdf");
  });
});
