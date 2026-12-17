const BASE = "http://localhost:3100";

const PUBLIC_WARMUP = [
  "/",
  "/login",
  "/register",
  "/courses",
  "/courses/data-structures-and-algorithms-year-2",
];

const AUTH_WARMUP = [
  "/dashboard",
  "/my-courses",
  "/study",
  "/library",
  "/progress",
  "/focus",
  "/break",
  "/break/memory-match",
  "/resources",
  "/api/ai/status",
  "/api/leisure/status",
];

export default async function globalSetup() {
  console.log("[e2e globalSetup] Warming up Next.js dev route bundles...");
  for (const p of PUBLIC_WARMUP) {
    await fetch(`${BASE}${p}`).catch(() => {});
  }

  // Authenticate demo user once on a dedicated warmup IP so protected client bundles compile
  let cookieHeader = "";
  try {
    const loginRes = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: BASE,
        "x-forwarded-for": "10.99.99.99",
      },
      body: JSON.stringify({
        email: "demo.college@lumora.local",
        password: "DemoPass123!",
      }),
    });
    const setCookie = loginRes.headers.get("set-cookie");
    if (setCookie) {
      cookieHeader = setCookie.split(";")[0] ?? "";
    }
  } catch {
    // ignore
  }

  for (const p of AUTH_WARMUP) {
    await fetch(`${BASE}${p}`, {
      headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
    }).catch(() => {});
  }

  if (cookieHeader) {
    await fetch(`${BASE}/api/auth/logout`, {
      method: "POST",
      headers: { Cookie: cookieHeader, Origin: BASE },
    }).catch(() => {});
  }

  console.log("[e2e globalSetup] Warmup complete.");
}
