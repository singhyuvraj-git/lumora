# Lumora — Architecture Overview

**Lumora** (*"Learn it your way."*) is a free, personalised AI-powered learning platform for school (Classes 6–12) and college (Years 1–5) students. It adapts content depth, syllabus alignment, study formats, focus guidance, and healthy break limits to each learner's profile and real recorded activity.

---

## 1. High-Level System Architecture

```mermaid
flowchart TB
  Browser["Next.js 15 Client (React 19, Tailwind v4, Framer Motion)"]
  Middleware["Edge Middleware (Cookie check, x-pathname)"]
  AppRouter["Next.js App Router (Server Components & Route Handlers)"]
  HttpWrapper["route() Wrapper (Zod, Auth Guards, Rate Limit, Origin CSRF)"]
  Services["Modular Domain Services (src/server/services/*)"]
  AILayer["Modular AI Layer (Registry + Providers + Learner Context)"]
  PDFService["PDF Renderer (Unified HTML + Playwright Chromium)"]
  Integrations["External Integrations (YouTube Data API v3, SMTP, OER Catalog)"]
  Postgres[("PostgreSQL 17 (Prisma 6 ORM)")]

  Browser --> Middleware --> AppRouter
  AppRouter --> HttpWrapper --> Services
  Services --> Postgres
  Services --> AILayer
  Services --> PDFService
  Services --> Integrations
  AILayer -->|"Plain fetch + 90s AbortController"| Providers["Gemini / OpenAI / Anthropic / OpenAI-Compatible / Mock"]
```

---

## 2. Core Modules (`src/server/`)

All server modules import `server-only` and enforce user ownership via the authenticated session (`userId` is never trusted from client bodies).

| Module | Responsibility |
| --- | --- |
| `db.ts` | Singleton Prisma client with safe connection reuse in development |
| `errors.ts` | Typed `AppError` hierarchy and stable API error codes |
| `http.ts` | `route()` handler wrapper: CSRF Origin validation, Zod body/query parsing, PostgreSQL-backed rate limiting, session/role enforcement, safe JSON error mapping |
| `auth/password.ts` | `bcryptjs` (cost 12) password hashing & verification |
| `auth/session.ts` | 32-byte cryptographic session tokens stored as SHA-256 hashes; `lumora_session` httpOnly cookie with 30-day rolling expiry |
| `auth/guards.ts` | `getSessionUser()`, `requireUser()`, `requireAdmin()` |
| `auth/rate-limit.ts` | PostgreSQL fixed-window atomic rate limiter (`INSERT ... ON CONFLICT DO UPDATE`) |
| `services/profile.service.ts` | Student onboarding profile, mode switching (`EXAM` / `EXPLORATION`), preferences |
| `services/course.service.ts` | Public course catalogue search/filtering, course syllabus retrieval, admin publish toggles |
| `services/enrollment.service.ts` | Free course enrollment/unenrollment and last-accessed lesson tracking |
| `services/progress.service.ts` | Active reading time clamping, scroll position resume, lesson completion, `ActivityDay` updates |
| `services/quiz.service.ts` | Answer-stripped quiz delivery, server-side grading, attempt persistence |
| `services/mastery.service.ts` | Deterministic topic mastery scoring (`0.7 * weightedQuiz + 0.3 * completion - doubtPenalty`) and labels (`Strong`, `Needs revision`, `In progress`, `Not started`) |
| `services/material.service.ts` | Synchronous AI generation of notes, slides, quizzes, flashcards, practice sets, and diagrams; ownership checks |
| `services/doubt.service.ts` | "Explain this" inline anchor doubt solving & follow-up conversation threads |
| `services/document.service.ts` | `.pdf` / `.txt` / `.md` upload validation (MIME + `%PDF-` magic bytes), `unpdf` text extraction, pasted notes |
| `services/pdf.service.ts` | Sanitised markdown-to-HTML + KaTeX + Mermaid rendering via headless Playwright Chromium (`page.pdf`) |
| `services/recommendation.service.ts` | Deterministic rule engine deriving next actions with real-number reasons |
| `services/focus.service.ts` | Pomodoro & custom session lifecycle, `FocusStat` updates, and deterministic study-habit insights |
| `services/leisure.service.ts` | Timezone-aware daily/session leisure budgets and server-enforced heartbeats |
| `services/goal.service.ts` | Student learning goals and real-data milestone calculation |
| `services/resource.service.ts` | YouTube Data API v3 search/ranking + OER curated search links |
| `services/mail.service.ts` | Password reset email delivery via `nodemailer` (console fallback in development only) |
| `services/account.service.ts` | Password update, full JSON data export, and cascading account deletion |

---

## 3. PostgreSQL Database Tables

- **Auth & Profile:** `User`, `Session`, `PasswordResetToken`, `StudentProfile`
- **Courses & Curriculum:** `Category`, `Course`, `Module`, `Topic`, `Lesson`, `Quiz`, `QuizQuestion`
- **Learning & Mastery:** `Enrollment`, `LessonProgress`, `QuizAttempt`, `TopicMastery`, `LearningEvent`, `ActivityDay`
- **AI & Library:** `StudyRequest`, `GeneratedMaterial`, `AIConversation`, `AIMessage`, `UserDocument`
- **Focus & Leisure:** `StudySession`, `FocusSettings`, `FocusStat`, `LeisureActivity`, `LeisureSession`, `LeisureSettings`
- **Personalisation & Infra:** `Recommendation`, `LearningGoal`, `ResourceCache`, `RateLimitBucket`, `AppSetting`

---

## 4. Application Routes

### Public & Auth Pages
- `/` — Editorial landing page with interactive School/College adaptation preview and real catalogue categories
- `/courses`, `/courses/[slug]` — Public course catalogue and syllabus preview with **Enroll for Free**
- `/privacy` — Privacy & minors' data protection notice
- `/login`, `/register`, `/forgot-password`, `/reset-password` — Authentication flows preserving safe `next` redirects

### Protected Student App Pages
- `/dashboard` — Personalised home: mode toggle, resume lesson, course mastery summaries, real-data stats, recommendations, goals
- `/my-courses` — Enrolled courses and progress bars
- `/learn/[courseSlug]/[lessonId]` — Lesson reader with curriculum sidebar, `SelectableContent` ("Explain this"), active time tracking, and "Struggling with this?" drawer
- `/learn/[courseSlug]/quiz/[topicId]` — Interactive topic quiz with server grading and explanations
- `/study` — Study Studio: "Learn a topic" (intake -> clarifying Qs -> multi-format generation) and "Ask the tutor"
- `/library`, `/library/[id]`, `/library/documents/[id]` — Saved AI materials (notes, slide presenter, flashcards, quizzes, practice), uploaded documents, and doubt history
- `/progress` — Mastery breakdown, quiz score chart, weekly study bars
- `/focus` — Pomodoro & custom timer, focus goals, session history, study-habit insights
- `/break`, `/break/[game]` — Break Zone mini-games (Memory Match, Word Scramble, Pattern Recall, Lights Out, Brain Teasers) with server-enforced limits
- `/resources` — Video search and OER directory (Khan Academy, NCERT, NPTEL, SWAYAM, OpenStax, MIT OCW)
- `/settings/profile`, `/settings/account`, `/settings/preferences` — Profile editing, mode/format defaults, password change, JSON export, account deletion
- `/admin` — Admin-only overview, course publish toggles, and global leisure default settings

---

## 5. API Endpoints

- **Auth & Account:** `POST /api/auth/{register,login,logout,forgot-password,reset-password}`, `GET /api/auth/me`, `GET/PATCH /api/profile`, `POST /api/account/password`, `GET /api/account/export`, `DELETE /api/account`
- **Courses & Progress:** `GET /api/courses`, `GET /api/courses/[slug]`, `POST/DELETE /api/courses/[slug]/enroll`, `POST /api/progress/lessons/[lessonId]`, `GET /api/quizzes/[topicId]`, `POST /api/quizzes/[topicId]/attempts`, `GET /api/dashboard`, `GET /api/progress`
- **AI & Materials:** `GET /api/ai/status`, `POST /api/ai/verify`, `POST /api/ai/intake`, `POST /api/ai/intake/[id]/answers`, `POST /api/materials`, `GET/DELETE /api/materials/[id]`, `POST /api/materials/[id]/attempts`, `GET /api/materials/[id]/pdf`, `POST /api/ai/doubt`, `GET /api/ai/conversations/[id]`, `POST /api/ai/conversations/[id]/messages`, `GET/POST /api/documents`, `GET/DELETE /api/documents/[id]`
- **Resources & Goals:** `GET /api/resources/videos` (topic + level + language + difficulty query builder, 24h DB cache, stale-cache & direct-YouTube search URL fallback), `GET /api/resources/links`, `GET /api/recommendations`, `PATCH /api/recommendations/[id]`, `GET/POST /api/goals`, `PATCH/DELETE /api/goals/[id]`
- **Focus & Leisure:** `POST /api/focus/sessions`, `PATCH /api/focus/sessions/[id]`, `GET /api/focus/sessions`, `GET/PUT /api/focus/settings`, `GET /api/focus/insights`, `GET /api/leisure/status`, `POST /api/leisure/sessions`, `PATCH /api/leisure/sessions/[id]`, `PUT /api/leisure/settings`
- **Admin:** `PATCH /api/admin/courses/[id]`, `PUT /api/admin/settings/leisure`

---

## 6. Modular AI Integration Interface (`src/server/ai/`)

```ts
export interface AIProvider {
  readonly id: string;
  readonly model: string;
  isConfigured(): boolean;
  complete(req: {
    system: string;
    messages: { role: 'user' | 'assistant'; content: string }[];
    json?: boolean;
    maxTokens?: number;
    temperature?: number;
  }): Promise<{ text: string; provider: string; model: string }>;
}
```

- **Providers:** `gemini` (REST `v1beta`), `groq` (`GROQ_API_KEY`, default `openai/gpt-oss-20b`), `openai`, `anthropic` (Messages API), `openai-compatible` (OpenRouter, LiteLLM, Ollama, etc.), and `mock` (restricted strictly to `AI_PROVIDER=mock` with `NODE_ENV !== 'production'`).
- **Fallback & Reliability:** `completeAI()` tries `AI_PROVIDER` followed by `AI_FALLBACK_PROVIDERS` (e.g., `gemini` → `groq`) on retryable errors (`408`, `429`, `403` quota, `5xx`, network timeout, or empty output), while `verifySingleProvider()` / `POST /api/ai/verify` lets operators test `groq` or failover independently. Every request enforces a 90s `AbortController` timeout and daily/hourly PostgreSQL rate limits.
- **Learner Context Engine (`engine.ts`):** Injects the student's category (school/college), grade/board or year/semester/program, learning mode (`EXAM` vs `EXPLORATION`), topic mastery, and recent confusion signals into every prompt so responses stay calibrated to their exact academic level.
