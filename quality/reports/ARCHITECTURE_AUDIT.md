# Lumora — Architecture Audit

- **Repository:** `https://github.com/singhyuvraj-git/lumora.git` (`main` @ `99838ef` baseline)
- **Framework:** Next.js `15.5.31` App Router, React `19.1.0`, TypeScript `5`, Tailwind CSS `v4`
- **Database:** PostgreSQL + Prisma `6.19.3` (`prisma/schema.prisma`)
- **AI Layer:** Provider-agnostic `AIProvider` interface (`src/server/ai/registry.ts`) with Gemini primary, Groq/OpenAI/Anthropic/OpenAI-compatible fallbacks, 90s `AbortController`, and PostgreSQL rate limiting.
- **HTTP Boundary:** Centralized `route()` wrapper (`src/server/http.ts`) enforcing same-origin CSRF checks, Zod body/query validation, session/admin auth, and fixed-window PostgreSQL rate limits.
- **Server/Client Boundaries:** Verified `"server-only"` imports on all `src/server/*` modules and clean `"use client"` separation on interactive UI components.
- **CI Workflows:** `.github/workflows/` is not currently present in the repository.
