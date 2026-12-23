# Lumora — Bugs Fixed

| Severity | Area | Root Cause | Fix Applied | Regression Test |
| --- | --- | --- | --- | --- |
| **P1 (Security/Concurrency)** | `src/app/api/auth/reset-password/route.ts` | TOCTOU race condition: `usedAt` checked before `$transaction`, then `update` lacked `usedAt: null` guard | Atomic `updateMany({ where: { id, usedAt: null, expiresAt: { gt: now } } })` inside `$transaction` + `count !== 1` check | `tests/unit/security_and_schemas.test.ts` |
| **P2 (AI Reliability)** | `src/server/ai/schemas.ts` | `stripJsonFences()` anchored with `^...$`, failing when LLMs include prose before/after ```` ```json ... ``` ```` | Unanchored fence extraction in `stripJsonFences()` | `tests/unit/security_and_schemas.test.ts` |
| **P2 (Security/Privacy)** | `src/app/api/materials/[id]/pdf/route.ts` | Private student PDF responses lacked `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff` | Added `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff` headers | `tests/unit/security_and_schemas.test.ts` |
| **P2 (Accessibility)** | `src/app/(marketing)/layout.tsx`, `(auth)/layout.tsx`, `src/components/layout/app-shell.tsx` | Missing WCAG 2.4.1 skip-to-content link, `aria-current="page"`, and mobile drawer dialog semantics | Added skip links, `id="main-content"`, `aria-current`, `aria-expanded`, and `role="dialog"` | Verified by `eslint`, `tsc`, and `next build` |
| **P2 (Accessibility)** | `src/components/auth/login-form.tsx`, `src/components/auth/register-form.tsx` | `/login` and `/register` had no `<h1>` heading (used `CardTitle` `<h3>`) | Changed primary form heading to semantic `<h1>` | Verified by `eslint`, `tsc`, and `next build` |
