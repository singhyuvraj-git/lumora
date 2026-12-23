# Lumora — Security Audit

- **Auth & Sessions (`src/server/auth/session.ts`):** 32-byte `base64url` tokens hashed with SHA-256 before DB storage; `httpOnly`, `sameSite: "lax"`, `secure` in production, 30-day rolling expiry.
- **CSRF & Validation (`src/server/http.ts`):** `assertSameOrigin` validates `Origin` against `APP_URL`/Vercel host on state-changing requests; Zod schemas validate all bodies/queries.
- **Password Reset TOCTOU (Fixed — P1):** `src/app/api/auth/reset-password/route.ts` previously checked `usedAt !== null` before `$transaction` and updated without a `usedAt: null` predicate. Fixed with atomic `updateMany({ where: { id, usedAt: null, expiresAt: { gt: new Date() } } })` inside `$transaction` + regression test.
- **Private PDF Cache Control (Fixed — P2):** Added `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff` to `GET /api/materials/[id]/pdf`.
- **File Uploads (`src/server/services/document.service.ts`):** Enforces 5 MB limit, `.pdf`/`.txt`/`.md` extension check, `%PDF-` magic-byte verification, and NUL-byte rejection.
- **Dependency Audit (`npm audit --omit=dev`):** `0` critical, `6` high, `1` moderate, `5` low advisories (transitive/markdown/math/ORM ecosystem; no blind breaking upgrades applied).
