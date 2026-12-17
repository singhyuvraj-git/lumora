import { defineConfig, devices } from "@playwright/test";

const TEST_DB_URL =
  "postgresql://yuvraj@localhost:5432/lumora_test?schema=public";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: {
    timeout: 15_000,
  },
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    baseURL: "http://localhost:3100",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop-chrome",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: "mobile-pixel",
      testMatch: /responsive\.spec\.ts/,
      use: {
        ...devices["Pixel 7"],
      },
    },
    {
      name: "tablet-ipad",
      testMatch: /responsive\.spec\.ts/,
      use: {
        ...devices["iPad (gen 7)"],
        defaultBrowserType: "chromium",
      },
    },
  ],
  webServer: {
    command:
      "rm -rf .next && npx prisma migrate reset --force --skip-generate && npx next dev -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      DATABASE_URL: TEST_DB_URL,
      APP_URL: "http://localhost:3100",
      AI_PROVIDER: "mock",
      AI_FALLBACK_PROVIDERS: "",
      GEMINI_API_KEY: "",
      GROQ_API_KEY: "",
      AI_DAILY_LIMIT_PER_USER: "200",
      YOUTUBE_API_KEY: "",
      SMTP_HOST: "",
      SEED_DEMO: "true",
      PLAYWRIGHT_BROWSERS_PATH: "0",
    },
  },
});
