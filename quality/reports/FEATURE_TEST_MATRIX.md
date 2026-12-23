# Lumora — Feature Test Matrix

| Feature | Source / Route | Expected Behavior | Test Performed | Result | Defect / Limitation |
| --- | --- | --- | --- | --- | --- |
| Health Check | `src/app/api/health/route.ts` (`/api/health`) | Returns DB + AI + YouTube config status | Live HTTP GET on `learnlumora.vercel.app` | Pass (`200`, `db: connected`) | None |
| Auth & Reset Password | `src/app/api/auth/*`, `/login`, `/register`, `/reset-password` | Safe session cookies, single-use reset token | Unit tests (`core.test.ts`, `security_and_schemas.test.ts`) + Live Playwright `/login`, `/register` | Pass | Fixed TOCTOU reset-token race + missing `<h1>` on `/login` & `/register`; local DB E2E blocked (no local Postgres) |
| Landing & AdaptationPreview | `src/app/(marketing)/page.tsx` (`/`) | Responsive editorial hero & School/College tabs | Live Playwright across 4 viewports | Pass | Added skip-to-content link |
| Courses Catalogue & Detail | `/courses`, `/courses/[slug]` | Lists seeded courses & syllabi | Live Playwright across 4 viewports | Pass | Authenticated enroll/quiz E2E blocked (no local Postgres) |
| AI Study Studio & Schemas | `src/server/ai/schemas.ts`, `registry.ts` | Reliable JSON extraction & provider failover | Unit tests (`intelligence.test.ts`, `security_and_schemas.test.ts`) | Pass | Fixed prose-wrapped JSON fence extraction |
| PDF Export | `src/app/api/materials/[id]/pdf/route.ts`, `pdf.service.ts` | Sanitised A4 PDF with private cache headers | Unit test (`security_and_schemas.test.ts`) | Pass | Added `Cache-Control: private, no-store` & `nosniff` |
| Mastery, Focus, Break Zone, YouTube | `src/server/services/*`, `src/server/integrations/youtube.ts` | Deterministic scoring, server caps, video ranking | Unit tests (`core.test.ts`, `intelligence.test.ts`) | Pass | Authenticated DB E2E blocked (no local Postgres) |
