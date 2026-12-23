# Lumora — Final QA Report

| Gate | Command | Exit Code | Result | Environmental Limitation |
| --- | --- | --- | --- | --- |
| Dependency Integrity | `npm ci --no-audit --no-fund` | `0` | `706` packages installed, Prisma Client `v6.19.3` generated | None |
| Lint | `npx eslint src tests` | `0` | `0` errors, `0` warnings | None |
| Type Checking | `npm run typecheck` (`tsc --noEmit`) | `0` | Passed cleanly | None |
| Unit & Regression Tests | `npm test` (`vitest run`) | `0` | `3` files, `27` passed, `0` failed, `0` skipped | Route-handler DB boundaries mocked in `security_and_schemas.test.ts` |
| Production Build | `npm run build` | `0` | `53/53` static pages generated, middleware + routes compiled | None |
| Live Responsive & A11y Audit | `node quality/scripts/live_audit.mjs` | `0` | `24` viewport×route checks (`390×844`, `768×1024`, `1440×900`, `1920×1080`), `0` console/HTTP/overflow errors | Read-only public routes on `learnlumora.vercel.app` |
| Full-Stack DB E2E | `npm run test:e2e` | Not run | Blocked | Local PostgreSQL (`localhost:5432/lumora_test`) not installed in this environment |
| Security Dependency Audit | `npm audit --omit=dev --json` | `1` (advisories present) | `0` critical, `6` high, `1` moderate, `5` low | Reported in `SECURITY_AUDIT.md`; no blind major upgrades |
