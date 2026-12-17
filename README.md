# Lumora — AI-Powered Personalised Learning Platform

> **"Learn it your way."**  
> A free, adaptive full-stack educational platform built for school (Classes 6–12) and college (Years 1–5) students.

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for the system architecture diagram, service modules, PostgreSQL schema overview, and route map.

---

## Key Capabilities

- **Adaptive AI Study Studio (`/study`):** Calibrates explanations to the student's academic category (School vs College), grade/board or year/semester/program, prior knowledge, and switchable learning mode (**Exam & Grade-Focused Mode** vs **Exploration & Conceptual Mode**). Asks clarifying questions when academic context is missing rather than guessing.
- **13 Study Material Formats & A4 PDF Export (`/library`):** Generates detailed notes, revision notes, lecture scripts, interactive slide decks, topic summaries, progressive practice questions, server-graded MCQ quizzes, active-recall flashcards, solved examples, definitions/formulas sheets, one-page cheat sheets, simple plain-English explanations, and Mermaid diagrams. Every material downloads as a clean A4 PDF rendered with KaTeX math and Mermaid diagrams via headless Playwright Chromium.
- **Inline "Explain This" Doubt Solving:** Select any confusing sentence or click a paragraph icon inside a course lesson, generated AI note, or uploaded personal PDF/Markdown document to open a lightweight floating popup (`position: fixed`, zero page navigation, preserves scroll position) with plain-language explanations and multi-turn follow-up chat.
- **Free Structured Course Catalogue (`/courses`):** Organised into `Course -> Modules -> Topics -> Lessons -> Practice Quiz -> Progress`. Seeded with 6 clearly labelled sample courses (3 CBSE school courses + 3 undergraduate courses) with **Enroll for Free**.
- **Videos & Open Educational Resources (`/resources`):** Official YouTube Data API v3 integration with academic-level query building, topic-relevance ranking (`rankVideos`), 24-hour DB caching, and `youtube-nocookie.com` embeds—plus curated OER search/portal links (Khan Academy, NCERT, CK-12, NPTEL, SWAYAM, OpenStax, MIT OpenCourseWare).
- **Real-Data Dashboard & Adaptive Recommendations (`/dashboard`, `/progress`):** Deterministic mastery formula and recommendation engine citing real recorded quiz percentages, reading progress, and recent doubts—never fabricated statistics.
- **Focus & Pomodoro Studio (`/focus`):** Persistent timestamp-based Pomodoro & custom focus timer in the top bar and Focus page, voluntary concentration self-rating, and deterministic study-habit insights (with explicit non-medical disclaimer; zero webcam/microphone use).
- **Mindful Break Zone (`/break`):** Five calm, finite break activities (Memory Match, Word Scramble, Pattern Recall, Lights Out, Brain Teasers) with server-enforced session & daily limits (School default: 10m session / 20m daily; College default: 15m session / 30m daily).

---

## Prerequisites

- **Node.js 22 LTS** (`v22.x`) and **npm**
- **PostgreSQL 17** (or PostgreSQL 15+)

On macOS with Homebrew:

```bash
brew install node@22 postgresql@17
brew link --force --overwrite node@22
brew services start postgresql@17
/opt/homebrew/opt/postgresql@17/bin/createdb lumora
/opt/homebrew/opt/postgresql@17/bin/createdb lumora_test
```

---

## Local Development Setup

```bash
cd /Users/yuvraj/.gemini/antigravity/scratch/lumora

# 1. Install packages (also copies KaTeX & Mermaid assets to public/vendor/)
npm install

# 2. Install local Playwright Chromium (used for server PDF exports & E2E tests)
npm run browsers:install

# 3. Create your environment file
cp .env.example .env
# Edit DATABASE_URL in .env if your local PostgreSQL role/port differs

# 4. Run database migrations & seed sample educational content
npx prisma migrate dev
npx prisma db seed

# 5. Start the development server on http://localhost:3000
npm run dev
```

### Seeded Demo Accounts (Non-Production Only)

When `SEED_DEMO="true"` (default outside production), `npx prisma db seed` creates two student profiles with **zero fabricated learning activity**:

| Category | Email | Password | Profile |
| --- | --- | --- | --- |
| School | `demo.school@lumora.local` | `DemoPass123!` | Class 10 · CBSE · Exam Mode |
| College | `demo.college@lumora.local` | `DemoPass123!` | Year 2 · B.Tech CS · Explore Mode |

To seed an Admin user (`role: ADMIN`, unlocks `/admin`), set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env` before running `npx prisma db seed`.

---

## Configuring External Integrations (AI, YouTube, Email)

Lumora never fakes external integrations when keys are absent. Here is what requires your keys in `.env`:

### 1. How to Insert Your AI API Keys (Primary + Groq Automatic Failover)

Open `.env` and set `AI_PROVIDER` to your primary provider (`gemini`, `groq`, `openai`, `anthropic`, or `openai-compatible`), plus `AI_FALLBACK_PROVIDERS` for automatic failover when the primary hits a rate limit, quota ceiling, or transient outage:

#### Recommended Free-First Dual-Provider Setup (Gemini Primary + Groq Secondary Fallback)
```env
AI_PROVIDER="gemini"
AI_FALLBACK_PROVIDERS="groq"

GEMINI_API_KEY="your-gemini-api-key"
GEMINI_MODEL="gemini-2.5-flash"

GROQ_API_KEY="gsk_..."
GROQ_MODEL="openai/gpt-oss-20b"
GROQ_BASE_URL="https://api.groq.com/openai/v1"
```

#### Additional Supported Providers
- **OpenAI:** `AI_PROVIDER="openai"`, `OPENAI_API_KEY="sk-..."`, `OPENAI_MODEL="gpt-4o-mini"`
- **Anthropic Claude:** `AI_PROVIDER="anthropic"`, `ANTHROPIC_API_KEY="sk-ant-..."`, `ANTHROPIC_MODEL="claude-3-5-haiku-latest"`
- **Generic OpenAI-Compatible Gateway (OpenRouter, Together, LiteLLM, Ollama):** `AI_PROVIDER="openai-compatible"`, `OPENAI_COMPATIBLE_BASE_URL`, `OPENAI_COMPATIBLE_API_KEY`, `OPENAI_COMPATIBLE_MODEL`

#### Testing Groq Independently & Verifying Failover
- **Via CLI:**
  ```bash
  npm run ai:verify           # verifies Groq standalone, Gemini primary, 429->Groq failover, and YouTube cache/fallback
  npm run ai:verify -- groq   # tests Groq (GROQ_API_KEY / openai/gpt-oss-20b) independently
  ```
- **In the Web UI:** Sign in and open **Settings → Study Preferences (`/settings/preferences`)**, then click **Test Groq independently** or **Simulate primary 429 → Groq failover** (`POST /api/ai/verify`).
- **Checking AI status:** Call `GET /api/ai/status` while signed in, or view `/study`.
- **Local Mock Mode:** Setting `AI_PROVIDER="mock"` (permitted **only** when `NODE_ENV !== "production"`) enables deterministic mock responses clearly prefixed with `[MOCK OUTPUT – no real AI configured]` for offline UI/E2E testing without spending API quota.

### 2. YouTube Data API v3 (Free-First Video Recommendations)

1. In Google Cloud Console, enable **YouTube Data API v3** and create an API key.
2. Set in `.env`:
   ```env
   YOUTUBE_API_KEY="AIza..."
   YOUTUBE_CACHE_TTL_HOURS="24"
   ```
- **Quota-conscious design:** Searches run exclusively on explicit submission (`GET /api/resources/videos`—never on keystrokes while typing), build queries from the student's **topic, academic level, preferred language, and difficulty**, rank results via `rankVideos()`, and cache responses in PostgreSQL (`ResourceCache`) for 24 hours.
- **Resilient fallback:** If `YOUTUBE_API_KEY` is missing, daily free quota is exhausted, or the API fails, Lumora serves stale cached results when available or automatically generates a level-tailored direct YouTube search URL so video discovery remains functional at zero cost.

### 3. SMTP Email (Optional in Dev — Required in Production for Password Reset)

```env
SMTP_HOST="smtp.example.com"
SMTP_PORT="587"
SMTP_USER="postmaster@example.com"
SMTP_PASS="your-smtp-password"
SMTP_FROM="Lumora <no-reply@yourdomain.com>"
```
In local development when `SMTP_HOST` is unset, `/forgot-password` prints the password reset URL to the server terminal and tells you so in the UI. In production without SMTP, it returns `503 EMAIL_NOT_CONFIGURED`.

---

## Running Tests & Quality Checks

```bash
# ESLint
npm run lint

# Strict TypeScript check
npm run typecheck

# Vitest unit test suite (auth, mastery, recommendations, focus insights, YouTube ranking, AI retry/fallback, PDF magic bytes)
npm test

# Production standalone build
npm run build

# Full Playwright E2E suite (resets & seeds lumora_test, boots app on port 3100 with AI_PROVIDER=mock)
npm run test:e2e
```

---

## Production Migrations & Deployment

### Database Migrations in Production

Never use `prisma migrate dev` in production. Apply committed migrations with:

```bash
npx prisma migrate deploy
```

### Docker & Docker Compose

Lumora uses Next.js `output: "standalone"` paired with the official `mcr.microsoft.com/playwright:v1.66.0-noble` runtime image so headless Chromium PDF rendering works out of the box.

```bash
# Run both PostgreSQL 17 and Lumora together:
AI_PROVIDER=gemini GEMINI_API_KEY=your_key docker compose up --build
```

Or build and run the container against a managed PostgreSQL database (Neon, Supabase, Railway, Render):

```bash
docker build -t lumora .
docker run -p 3000:3000 \
  -e DATABASE_URL="postgresql://user:pass@host:5432/lumora?schema=public" \
  -e APP_URL="https://lumora.yourdomain.com" \
  -e AI_PROVIDER="gemini" \
  -e GEMINI_API_KEY="your_key" \
  lumora
```
On container startup, `scripts/docker-entrypoint.sh` automatically executes `prisma migrate deploy` before launching `node server.js`.

---

## Security & Student Privacy Notes

- **Passwords & Sessions:** Passwords hashed with `bcryptjs` (cost factor 12). Database sessions use 32-byte cryptographic tokens stored only as SHA-256 hashes, delivered via `httpOnly`, `SameSite=Lax`, `Secure` (in production) cookies with 30-day rolling expiry.
- **CSRF, CSP & Ownership Isolation:** State-changing routes verify `Origin` matches `APP_URL`, enforce strict Content-Security-Policy headers, and scope every query by the authenticated session `userId`.
- **Authentication Error Trade-off:** Per explicit educational usability requirements, `/api/auth/login` distinguishes unregistered email addresses (`ACCOUNT_NOT_FOUND`) from wrong passwords (`INVALID_PASSWORD`). Because distinct messages allow account-existence enumeration, `/api/auth/login` enforces PostgreSQL-backed rate limiting (`10 attempts / 15 min / IP+email`).
- **Minors' Data Protection:** School accounts avoid collecting date of birth, phone numbers, or addresses, support first-name/nickname use, have no public profiles or social feeds, and provide full JSON data export (`/api/account/export`) and cascading account deletion (`DELETE /api/account`). Note: the parent/guardian checkbox at registration is self-attested acknowledgment rather than verified parental identity; organisations deploying Lumora publicly to children should conduct formal legal review for COPPA (US), DPDP Act (India), or GDPR-K compliance.
