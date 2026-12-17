import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { safeNext } from "@/lib/utils";
import {
  computeRetryAfter,
  getWindowStart,
} from "@/server/auth/rate-limit";
import {
  computeTopicMastery,
  getMasteryLabel,
} from "@/server/services/mastery.service";
import {
  clampLeisureSettings,
  computeLeisureAllowance,
} from "@/server/services/leisure.service";
import { validateUploadedDocumentBuffer } from "@/server/services/document.service";

describe("password hashing & verification", () => {
  it("hashes passwords with bcrypt and verifies matching vs wrong inputs", async () => {
    const hash = await hashPassword("SecurePass123");
    expect(hash).not.toBe("SecurePass123");
    expect(hash.startsWith("$2")).toBe(true);
    expect(await verifyPassword("SecurePass123", hash)).toBe(true);
    expect(await verifyPassword("WrongPass123", hash)).toBe(false);
    expect(await verifyPassword("", hash)).toBe(false);
  });
});

describe("safeNext open-redirect protection", () => {
  it("accepts internal relative paths and rejects protocol-relative or external URLs", () => {
    expect(safeNext("/learn/dsa/lesson-1")).toBe("/learn/dsa/lesson-1");
    expect(safeNext("/courses/dsa?enroll=1")).toBe("/courses/dsa?enroll=1");
    expect(safeNext("//evil.example.com")).toBe("/dashboard");
    expect(safeNext("/\\evil.example.com")).toBe("/dashboard");
    expect(safeNext("https://evil.example.com")).toBe("/dashboard");
    expect(safeNext(null)).toBe("/dashboard");
    expect(safeNext("")).toBe("/dashboard");
  });
});

describe("rate-limit fixed window calculations", () => {
  it("computes deterministic windowStart and retryAfter", () => {
    const nowMs = 1_700_000_045_000; // 45s into a 60s window (1700000040 is divisible by 60? Let's check math)
    const win = getWindowStart(60, nowMs);
    expect(win.getTime() % 60_000).toBe(0);
    expect(win.getTime()).toBeLessThanOrEqual(nowMs);
    const retry = computeRetryAfter(60, nowMs);
    expect(retry).toBeGreaterThanOrEqual(1);
    expect(retry).toBeLessThanOrEqual(60);
  });
});

describe("topic mastery formula & labels", () => {
  it("weights recent quiz attempts 0.6/0.25/0.15, adds 0.3 completion, and subtracts doubt penalty", () => {
    const res = computeTopicMastery({
      recentQuizPercentages: [90, 80, 70],
      completedLessons: 1,
      totalLessons: 1,
      doubtCount7d: 0,
    });
    // weighted quiz = 0.9*0.6 + 0.8*0.25 + 0.7*0.15 = 0.54 + 0.20 + 0.105 = 0.845
    // mastery = 0.7*0.845 + 0.3*1 = 0.5915 + 0.3 = 0.8915
    expect(res.masteryScore).toBeCloseTo(0.8915, 3);
    expect(
      getMasteryLabel({
        masteryScore: res.masteryScore,
        quizAttempts: 3,
        lastQuizPct: 90,
        completedLessons: 1,
      })
    ).toBe("Strong");
  });

  it("caps doubt penalty at 0.15 and labels <60% last quiz as Needs revision", () => {
    const res = computeTopicMastery({
      recentQuizPercentages: [50],
      completedLessons: 1,
      totalLessons: 1,
      doubtCount7d: 10, // capped at 0.15
    });
    // 0.7 * 0.5 + 0.3 * 1 - 0.15 = 0.35 + 0.30 - 0.15 = 0.50
    expect(res.masteryScore).toBeCloseTo(0.5, 3);
    expect(
      getMasteryLabel({
        masteryScore: res.masteryScore,
        quizAttempts: 1,
        lastQuizPct: 50,
        completedLessons: 1,
      })
    ).toBe("Needs revision");
  });

  it("distinguishes In progress and Not started when no quiz is taken", () => {
    expect(
      getMasteryLabel({
        masteryScore: 0.3,
        quizAttempts: 0,
        lastQuizPct: null,
        completedLessons: 1,
      })
    ).toBe("In progress");

    expect(
      getMasteryLabel({
        masteryScore: 0,
        quizAttempts: 0,
        lastQuizPct: null,
        completedLessons: 0,
      })
    ).toBe("Not started");
  });
});

describe("Break Zone leisure allowance & clamping", () => {
  it("clamps school and college settings within category maximums", () => {
    expect(
      clampLeisureSettings("SCHOOL", { sessionMinutes: 25, dailyMinutes: 60 })
    ).toEqual({ sessionMinutes: 15, dailyMinutes: 30 });

    expect(
      clampLeisureSettings("COLLEGE", { sessionMinutes: 30, dailyMinutes: 90 })
    ).toEqual({ sessionMinutes: 20, dailyMinutes: 45 });

    // Allows lowering down to 1 min
    expect(
      clampLeisureSettings("SCHOOL", { sessionMinutes: 1, dailyMinutes: 1 })
    ).toEqual({ sessionMinutes: 1, dailyMinutes: 1 });
  });

  it("computes allowedSeconds as min(sessionLimit, dailyRemaining)", () => {
    const a = computeLeisureAllowance({
      sessionLimitMinutes: 10,
      dailyLimitMinutes: 20,
      usedTodaySeconds: 900, // 15m used -> 5m (300s) left
    });
    expect(a.dailyRemainingSeconds).toBe(300);
    expect(a.allowedSeconds).toBe(300);

    const exhausted = computeLeisureAllowance({
      sessionLimitMinutes: 10,
      dailyLimitMinutes: 20,
      usedTodaySeconds: 1200,
    });
    expect(exhausted.allowedSeconds).toBe(0);
  });
});

describe("document upload magic-byte & buffer validation", () => {
  it("accepts genuine %PDF- headers and rejects spoofed .pdf files", () => {
    const validPdf = new TextEncoder().encode("%PDF-1.7\n1 0 obj\n<<>>\nendobj");
    expect(
      validateUploadedDocumentBuffer({
        filename: "notes.pdf",
        mimeType: "application/pdf",
        buffer: validPdf,
      })
    ).toEqual({ ok: true, kind: "pdf" });

    const spoofedPdf = new TextEncoder().encode("<html>not a pdf</html>");
    const badRes = validateUploadedDocumentBuffer({
      filename: "notes.pdf",
      mimeType: "application/pdf",
      buffer: spoofedPdf,
    });
    expect(badRes.ok).toBe(false);
  });

  it("accepts UTF-8 .md/.txt and rejects unsupported extensions or binary NUL bytes", () => {
    const mdBytes = new TextEncoder().encode("# Trees\nBinary search tree notes");
    expect(
      validateUploadedDocumentBuffer({
        filename: "trees.md",
        mimeType: "text/markdown",
        buffer: mdBytes,
      })
    ).toEqual({ ok: true, kind: "md" });

    const exeBytes = new Uint8Array([0x4d, 0x5a, 0x00, 0x01]);
    expect(
      validateUploadedDocumentBuffer({
        filename: "bad.exe",
        mimeType: "application/octet-stream",
        buffer: exeBytes,
      }).ok
    ).toBe(false);

    expect(
      validateUploadedDocumentBuffer({
        filename: "spoof.txt",
        mimeType: "text/plain",
        buffer: exeBytes,
      }).ok
    ).toBe(false);
  });
});
