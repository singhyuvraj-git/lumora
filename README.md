# Lumora

> **Learn it your way.**  
> A free, personalised AI learning platform designed for school and college students.

Lumora adapts to each student's academic level, syllabus, and preferred way of learning—combining structured free courses, an AI study studio, instant line-by-line doubt solving, curated educational videos, and healthy focus tools in one calm workspace.

---

## How Lumora Helps Students

- **Personalised to Your Level:** Tailors explanations differently for a school student revising for board exams versus a college student exploring university subjects, with switchable **Exam Mode** and **Exploration Mode**.
- **Study Materials in Any Format:** Turns any topic into clear notes, revision summaries, slide decks, flashcards, solved examples, quizzes, diagrams, and downloadable A4 PDFs.
- **Instant "Explain This" Doubt Solving:** Highlight any confusing line while reading a lesson or document to get a simple explanation and ask follow-up questions right on the page without losing your place.
- **Targeted Videos & Open Textbooks:** Finds level-appropriate video explanations and trusted open educational resources (Khan Academy, NCERT, NPTEL, SWAYAM, OpenStax, MIT OpenCourseWare) when text alone isn't enough.
- **Healthy Focus & Mindful Breaks:** Includes an adjustable Pomodoro study timer, honest progress insights, and short brain-teaser break games with healthy daily time limits.

---

## Getting Started (Local Setup)

### 1. Prerequisites

Make sure you have the following installed on your machine:
- **Node.js** `v22+` and **npm**
- **PostgreSQL** `v15+` (running locally or via a cloud Postgres URL)

Create an empty PostgreSQL database named `lumora`:

```bash
createdb lumora
```

### 2. Clone & Install

```bash
git clone https://github.com/singhyuvraj-git/lumora.git
cd lumora
npm install
npm run browsers:install
```

### 3. Configure Environment Variables

Copy the template file to create your local `.env`:

```bash
cp .env.example .env
```

Open `.env` and fill in the essentials:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/lumora?schema=public"
APP_URL="http://localhost:3000"

# Primary AI + Automatic Secondary Fallback
AI_PROVIDER="gemini"
AI_FALLBACK_PROVIDERS="groq"
GEMINI_API_KEY="your_gemini_api_key"
GROQ_API_KEY="your_groq_api_key"

# Optional: Live YouTube video recommendations (falls back to direct search links if left empty)
YOUTUBE_API_KEY="your_youtube_data_api_v3_key"
```

### 4. Set Up the Database & Run

```bash
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Open **http://localhost:3000** in your browser.

For an optimised production build locally:

```bash
npm run build
npm start
```

---

## Copyright

Copyright © 2026 Yuvraj Singh. All rights reserved.

This project and its contents may not be copied, redistributed, or used for commercial purposes without explicit permission from the author.
