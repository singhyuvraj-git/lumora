# Lumora — End-to-End Browser Results

- **Live Public E2E Audit (`quality/scripts/live_audit.mjs` against `https://learnlumora.vercel.app`):**
  - Viewports tested: Mobile (`390×844`), Tablet (`768×1024`), Desktop (`1440×900`), Wide (`1920×1080`).
  - Routes tested: `/`, `/courses`, `/courses/data-structures-and-algorithms-year-2`, `/privacy`, `/login`, `/register` (24 combinations).
  - Result: `0` console errors, `0` uncaught page errors, `0` HTTP `>= 400` responses, `0` horizontal overflows, `0` missing `alt`, `0` unlabeled inputs.
  - Caught `NO_SKIP_LINK` across all routes and `NO_H1` on `/login` & `/register` -> fixed in source.
- **Full-Stack Authenticated E2E (`tests/e2e/lumora.spec.ts` & `responsive.spec.ts`):**
  - **Environmental Limitation:** Requires local PostgreSQL at `localhost:5432/lumora_test` (`playwright.config.ts`), which is not installed/running in this environment. Authenticated flows were verified via unit/route-handler tests with mocked Prisma/session boundaries instead.
