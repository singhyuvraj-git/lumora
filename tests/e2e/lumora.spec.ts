import { expect, type Page, test } from "@playwright/test";

async function loginThroughUi(page: Page, email: string, password: string) {
  await page.goto("/login");
  await expect(page.locator("form[data-hydrated='true']")).toBeVisible();
  await page.fill("#login-email", email);
  await page.fill("#login-password", password);
  await page.getByRole("button", { name: "Log in" }).click();
}

test.describe.serial("Lumora Full-Stack End-to-End Verification", () => {
  let dsaFirstLessonId = "";
  let kabirMaterialId = "";
  let kabirConversationId = "";
  let kabirDocumentId = "";

  test("1. Auth: school & college registration, duplicate email, unknown email, wrong password, logout", async ({
    browser,
  }) => {
    const ctx1 = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": "10.20.0.1" },
    });
    const page = await ctx1.newPage();

    // Register School Student (3 steps + guardian consent)
    await page.goto("/register");
    await expect(page.locator("form[data-hydrated='true']")).toBeVisible();
    await page.fill("#reg-name", "Riya");
    await page.fill("#reg-email", "riya.school@example.com");
    await page.fill("#reg-password", "StrongPass123");
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page.getByText("Step 2 of 3")).toBeVisible();
    await expect(page.getByText("School Student")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page.getByText("Step 3 of 3")).toBeVisible();
    await page.locator("#reg-guardian").click();
    await page.getByRole("button", { name: "Create free account" }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByRole("heading", { name: /Welcome, Riya/i })
    ).toBeVisible();

    // Logout
    await expect(page.locator("header[data-hydrated='true']")).toBeVisible();
    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: /Log out/i }).click();
    await expect(page).toHaveURL(/\/login/);

    // Duplicate email registration message
    await page.goto("/register");
    await expect(page.locator("form[data-hydrated='true']")).toBeVisible();
    await page.fill("#reg-name", "Riya Duplicate");
    await page.fill("#reg-email", "riya.school@example.com");
    await page.fill("#reg-password", "StrongPass123");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Step 2 of 3")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Step 3 of 3")).toBeVisible();
    await page.locator("#reg-guardian").click();
    await page.getByRole("button", { name: "Create free account" }).click();
    await expect(
      page.getByText(/An account with this email already exists/i)
    ).toBeVisible();
    await ctx1.close();

    // Register College Student
    const ctx2 = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": "10.20.0.2" },
    });
    const page2 = await ctx2.newPage();
    await page2.goto("/register");
    await expect(page2.locator("form[data-hydrated='true']")).toBeVisible();
    await page2.fill("#reg-name", "Kabir");
    await page2.fill("#reg-email", "kabir.college@example.com");
    await page2.fill("#reg-password", "StrongPass123");
    await page2.getByRole("button", { name: "Continue" }).click();

    await expect(page2.getByText("Step 2 of 3")).toBeVisible();
    await page2.getByRole("button", { name: /College Student/i }).click();
    await page2.getByRole("button", { name: "Continue" }).click();

    await expect(page2.getByText("Step 3 of 3")).toBeVisible();
    await page2.getByRole("button", { name: "Create free account" }).click();

    await expect(page2).toHaveURL(/\/dashboard/);
    await expect(
      page2.getByRole("heading", { name: /Welcome, Kabir/i })
    ).toBeVisible();

    // Logout & verify distinct login errors
    await expect(page2.locator("header[data-hydrated='true']")).toBeVisible();
    await page2.getByRole("button", { name: "Account menu" }).click();
    await page2.getByRole("menuitem", { name: /Log out/i }).click();
    await expect(page2).toHaveURL(/\/login/);
    await expect(page2.locator("form[data-hydrated='true']")).toBeVisible();

    await page2.fill("#login-email", "unregistered.person@example.com");
    await page2.fill("#login-password", "StrongPass123");
    await page2.getByRole("button", { name: "Log in" }).click();
    await expect(
      page2.getByText(/We couldn't find an account with this email/i)
    ).toBeVisible();

    await page2.fill("#login-email", "kabir.college@example.com");
    await page2.fill("#login-password", "WrongPassword99");
    await page2.getByRole("button", { name: "Log in" }).click();
    await expect(
      page2.getByText(/That password doesn't match/i)
    ).toBeVisible();
    await ctx2.close();
  });

  test("2. Protected route redirect with next return & logged-out enroll dialog", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": "10.20.0.3" },
    });
    const page = await ctx.newPage();

    const courseRes = await page.request.get(
      "/api/courses/data-structures-and-algorithms-year-2"
    );
    expect(courseRes.ok()).toBe(true);
    const courseJson = await courseRes.json();
    dsaFirstLessonId =
      courseJson.course.modules[0].topics[0].lessons[0].id as string;
    expect(dsaFirstLessonId.length).toBeGreaterThan(5);

    // Logged-out enroll button opens friendly dialog
    await page.goto("/courses/data-structures-and-algorithms-year-2");
    await page.getByRole("button", { name: /Enroll for Free/i }).click();
    await expect(
      page.getByRole("heading", {
        name: /Create a free account or log in to enroll/i,
      })
    ).toBeVisible();

    // Visiting protected lesson redirects to /login?next=... and returns after login
    const targetLessonUrl = `/learn/data-structures-and-algorithms-year-2/${dsaFirstLessonId}`;
    await page.goto(targetLessonUrl);
    await expect(page).toHaveURL(/\/login\?next=/);
    await expect(page.locator("form[data-hydrated='true']")).toBeVisible();

    await page.fill("#login-email", "demo.college@lumora.local");
    await page.fill("#login-password", "DemoPass123!");
    await page.getByRole("button", { name: "Log in" }).click();

    await expect(page).toHaveURL(new RegExp(targetLessonUrl));
    await expect(
      page.getByRole("heading", { name: /Enroll for free to start learning/i })
    ).toBeVisible();
    await ctx.close();
  });

  test("3 & 4. Enroll for free, complete lesson (persisted on reload), grade topic quiz, and verify real dashboard counts", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": "10.20.0.4" },
    });
    const page = await ctx.newPage();

    await loginThroughUi(page, "kabir.college@example.com", "StrongPass123");
    await expect(page).toHaveURL(/\/dashboard/);

    // Enroll for free
    await page.goto("/courses/data-structures-and-algorithms-year-2");
    await page.getByRole("button", { name: /Enroll for Free/i }).click();
    await expect(page).toHaveURL(
      /\/learn\/data-structures-and-algorithms-year-2\//
    );

    // Mark lesson complete and reload to verify PostgreSQL persistence
    await page.getByRole("button", { name: /Mark complete/i }).click();
    await expect(page.getByText("Lesson completed")).toBeVisible();
    await page.reload();
    await expect(page.getByText("Lesson completed")).toBeVisible();

    // Take 4-question topic quiz
    await page.getByRole("link", { name: /Take topic quiz/i }).click();
    await expect(page).toHaveURL(
      /\/learn\/data-structures-and-algorithms-year-2\/quiz\//
    );

    for (let q = 0; q < 4; q++) {
      await page.locator("button", { hasText: /^B/ }).first().click();
      if (q < 3) {
        await page.getByRole("button", { name: "Next", exact: true }).click();
      } else {
        await page.getByRole("button", { name: "Submit quiz" }).click();
      }
    }

    await expect(
      page.getByRole("heading", { name: "Question Breakdown" })
    ).toBeVisible();

    // Dashboard shows real recorded stats (1 lesson completed, 1 quiz attempt)
    await page.goto("/dashboard");
    await expect(page.getByText(/1 attempt recorded/i)).toBeVisible();
    await expect(
      page.locator("section[aria-label='Learning statistics']")
    ).toContainText("1 completed");

    await ctx.close();
  });

  test("5 & 6. Study Studio intake -> clarifying question -> generate notes & quiz -> library -> real PDF download (%PDF-)", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": "10.20.0.5" },
    });
    const page = await ctx.newPage();

    await loginThroughUi(page, "kabir.college@example.com", "StrongPass123");
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/study");
    await expect(page.getByText(/Mock AI mode active/i)).toBeVisible();

    await page
      .getByLabel("Describe the topic you want to learn")
      .fill(
        "I am studying Data Structures and Algorithms in my second year and want to understand Trees."
      );
    await page
      .getByRole("button", { name: /Analyse & plan study material/i })
      .click();

    // Clarifying question step
    await expect(
      page.getByRole("heading", { name: /Help us tailor this accurately/i })
    ).toBeVisible();
    await page
      .getByRole("button", { name: /Core definitions & intuition/i })
      .click();
    await page.getByRole("button", { name: /Confirm answers/i }).click();

    // Here's what I understood + format selection
    await expect(
      page.getByRole("heading", { name: /Here's what I understood/i })
    ).toBeVisible();

    // Deselect Flashcards so we generate Notes & Quiz (2 materials)
    await page.getByRole("button", { name: /Flashcards/i }).click();
    await page.getByRole("button", { name: /Generate 2 materials/i }).click();

    const openLinks = page.getByRole("link", { name: /Open material/i });
    await expect(openLinks).toHaveCount(2);

    const firstHref = await openLinks.first().getAttribute("href");
    expect(firstHref).toMatch(/^\/library\/.+/);
    kabirMaterialId = firstHref!.replace("/library/", "");

    // Verify both appear in Library
    await page.goto("/library");
    await expect(page.getByText(/Detailed notes/i).first()).toBeVisible();
    await expect(page.getByText(/MCQ quiz/i).first()).toBeVisible();

    // Verify real PDF generation via Playwright Chromium
    const pdfRes = await page.request.get(
      `/api/materials/${kabirMaterialId}/pdf`
    );
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()["content-type"]).toContain("application/pdf");
    const pdfBytes = await pdfRes.body();
    expect(pdfBytes.subarray(0, 5).toString("utf8")).toBe("%PDF-");

    await ctx.close();
  });

  test("7. Inline 'Explain this' doubt solving + follow-up preserves scrollY and URL", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": "10.20.0.6" },
    });
    const page = await ctx.newPage();

    await loginThroughUi(page, "kabir.college@example.com", "StrongPass123");
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto(
      `/learn/data-structures-and-algorithms-year-2/${dsaFirstLessonId}`
    );
    await expect(page.locator("article p[data-block]").first()).toBeVisible();

    await page.evaluate(() =>
      window.scrollTo({ top: 120, behavior: "instant" })
    );
    await page.waitForTimeout(150);
    const beforeScrollY = await page.evaluate(() => window.scrollY);
    const beforeUrl = page.url();

    await page.evaluate(() => {
      const p = document.querySelector("article p[data-block]");
      if (!p || !p.firstChild) throw new Error("Paragraph missing");
      const range = document.createRange();
      range.selectNodeContents(p);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      p.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    });

    const explainBtn = page.getByTestId("explain-this-btn");
    await expect(explainBtn).toBeVisible();
    await explainBtn.click();

    const panel = page.getByTestId("doubt-panel");
    await expect(panel).toBeVisible();
    await expect(panel).toContainText("MOCK OUTPUT");

    await panel
      .getByPlaceholder("Ask a follow-up question…")
      .fill("Can you give a short example?");
    await panel.getByRole("button", { name: "Send follow-up" }).click();
    await expect(panel.getByText("Can you give a short example?")).toBeVisible();

    expect(page.url()).toBe(beforeUrl);
    const afterScrollY = await page.evaluate(() => window.scrollY);
    expect(Math.abs(afterScrollY - beforeScrollY)).toBeLessThan(10);

    // Create document + doubt conversation ID for Test 11 ownership checks
    const docRes = await page.request.post("/api/documents", {
      data: {
        title: "Kabir Private Notes",
        text: "Private study notes on balanced search trees and rotations.",
      },
    });
    expect(docRes.status()).toBe(201);
    const docJson = await docRes.json();
    kabirDocumentId = docJson.document.id;

    const doubtRes = await page.request.post("/api/ai/doubt", {
      data: {
        source: { type: "document", id: kabirDocumentId },
        selectedText: "balanced search trees and rotations",
      },
    });
    expect(doubtRes.status()).toBe(201);
    const doubtJson = await doubtRes.json();
    kabirConversationId = doubtJson.conversation.id;

    await ctx.close();
  });

  test("8. Video search without YOUTUBE_API_KEY displays honest not-configured message", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": "10.20.0.7" },
    });
    const page = await ctx.newPage();

    await loginThroughUi(page, "kabir.college@example.com", "StrongPass123");
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/resources");
    await expect(
      page.getByText(/YouTube video integration is not configured yet/i)
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /directly on YouTube/i })
    ).toBeVisible();

    await ctx.close();
  });

  test("9. Focus session start, pause, and end with concentration rating appears in history", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": "10.20.0.8" },
    });
    const page = await ctx.newPage();

    await loginThroughUi(page, "kabir.college@example.com", "StrongPass123");
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/focus");
    await page.fill("#f-goal", "Finish Tree Traversals Review");
    await page.getByRole("button", { name: /Start focus session/i }).click();

    await page.getByRole("button", { name: "Pause" }).click();
    await expect(page.getByText("Paused", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "End session" }).click();
    await page.getByRole("button", { name: /Save & finish session/i }).click();

    await expect(
      page.getByText("Finish Tree Traversals Review")
    ).toBeVisible();
    await expect(page.getByText("Focus 4/5")).toBeVisible();

    await ctx.close();
  });

  test("10. Break Zone leisure limits: fast-forward clock triggers limit modal and server rejects subsequent session", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": "10.20.0.9" },
    });
    const page = await ctx.newPage();

    await loginThroughUi(page, "riya.school@example.com", "StrongPass123");
    await expect(page).toHaveURL(/\/dashboard/);

    const setRes = await page.request.put("/api/leisure/settings", {
      data: { sessionMinutes: 1, dailyMinutes: 1 },
    });
    expect(setRes.ok()).toBe(true);

    await page.clock.install();
    await page.goto("/break/memory-match");
    await expect(page.getByTestId("leisure-countdown")).toBeVisible();

    const endPatchPromise = page.waitForResponse(
      async (r) => {
        if (
          !r.url().includes("/api/leisure/sessions/") ||
          r.request().method() !== "PATCH"
        ) {
          return false;
        }
        try {
          const json = await r.json();
          return json?.expired === true;
        } catch {
          return false;
        }
      }
    );
    await page.clock.fastForward(65_000);
    await endPatchPromise;

    const modal = page.getByTestId("leisure-limit-modal");
    await expect(modal).toBeVisible();
    await expect(modal).toContainText("Nice break! Ready to get back?");

    const blockedRes = await page.request.post("/api/leisure/sessions", {
      data: { activitySlug: "memory-match" },
    });
    expect(blockedRes.status()).toBe(403);
    const blockedJson = await blockedRes.json();
    expect(blockedJson.error.code).toBe("LEISURE_LIMIT_REACHED");

    await ctx.close();
  });

  test("11. Multi-user isolation: User B receives 404 on User A's material, PDF, conversation, and document", async ({
    browser,
  }) => {
    const ctxB = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": "10.20.0.10" },
    });
    const pageB = await ctxB.newPage();

    await loginThroughUi(pageB, "demo.school@lumora.local", "DemoPass123!");
    await expect(pageB).toHaveURL(/\/dashboard/);

    const matRes = await pageB.request.get(`/api/materials/${kabirMaterialId}`);
    expect([403, 404]).toContain(matRes.status());

    const pdfRes = await pageB.request.get(
      `/api/materials/${kabirMaterialId}/pdf`
    );
    expect([403, 404]).toContain(pdfRes.status());

    const convRes = await pageB.request.get(
      `/api/ai/conversations/${kabirConversationId}`
    );
    expect([403, 404]).toContain(convRes.status());

    const msgRes = await pageB.request.post(
      `/api/ai/conversations/${kabirConversationId}/messages`,
      { data: { message: "Trying to read someone else's chat" } }
    );
    expect([403, 404]).toContain(msgRes.status());

    const docRes = await pageB.request.get(`/api/documents/${kabirDocumentId}`);
    expect([403, 404]).toContain(docRes.status());

    await ctxB.close();
  });
});
