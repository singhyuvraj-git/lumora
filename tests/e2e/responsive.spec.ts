import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREENS_DIR = path.join(process.cwd(), "test-results", "screens");

test("Responsive layout & visual screenshot capture across viewports", async ({
  page,
}, testInfo) => {
  fs.mkdirSync(SCREENS_DIR, { recursive: true });
  const proj = testInfo.project.name;

  // 1. Landing page
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Learn anything at your academic level/i })
  ).toBeVisible();
  await page.waitForTimeout(300);
  await page.screenshot({
    path: path.join(SCREENS_DIR, `${proj}-landing.png`),
    fullPage: true,
  });

  // 2. Course Catalogue
  await page.goto("/courses");
  await expect(
    page.getByRole("heading", { name: /Explore Free Courses/i })
  ).toBeVisible();
  await page.screenshot({
    path: path.join(SCREENS_DIR, `${proj}-catalogue.png`),
    fullPage: true,
  });

  // Log in with demo college student
  await page.goto("/login");
  await expect(page.locator("form[data-hydrated='true']")).toBeVisible();
  await page.fill("#login-email", "demo.college@lumora.local");
  await page.fill("#login-password", "DemoPass123!");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  // 3. Dashboard
  await expect(
    page.getByRole("heading", { name: /Welcome, Diya/i })
  ).toBeVisible();
  await page.waitForTimeout(300);
  await page.screenshot({
    path: path.join(SCREENS_DIR, `${proj}-dashboard.png`),
    fullPage: true,
  });

  // 4. Enroll & capture Lesson with Doubt Panel open
  await page.request.post(
    "/api/courses/database-management-systems-year-2-3/enroll"
  );
  const detailRes = await page.request.get(
    "/api/courses/database-management-systems-year-2-3"
  );
  const detailJson = await detailRes.json();
  const lessonId = detailJson.course.modules[1].topics[0].lessons[0].id;

  await page.goto(`/learn/database-management-systems-year-2-3/${lessonId}`);
  await expect(page.locator("article p[data-block]").first()).toBeVisible();

  await page.evaluate(() => {
    const p = document.querySelector("article p[data-block]");
    if (!p) return;
    const range = document.createRange();
    range.selectNodeContents(p);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    p.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  });
  await page.getByTestId("explain-this-btn").click();
  await expect(page.getByTestId("doubt-panel")).toContainText("MOCK OUTPUT");
  await page.screenshot({
    path: path.join(SCREENS_DIR, `${proj}-lesson-doubt.png`),
  });

  // 5. Focus page
  await page.goto("/focus");
  await expect(
    page.getByRole("heading", { name: /Focus & Pomodoro Studio/i })
  ).toBeVisible();
  await page.screenshot({
    path: path.join(SCREENS_DIR, `${proj}-focus.png`),
    fullPage: true,
  });

  // 6. Break Zone page
  await page.goto("/break");
  await expect(
    page.getByRole("heading", { name: /Break Zone/i })
  ).toBeVisible();
  await page.screenshot({
    path: path.join(SCREENS_DIR, `${proj}-break.png`),
    fullPage: true,
  });
});
