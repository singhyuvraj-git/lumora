import "server-only";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";
import type { Browser } from "playwright-core";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeKatex from "rehype-katex";
import rehypeStringify from "rehype-stringify";
import { AppError } from "@/server/errors";
import { MATERIAL_TYPE_LABELS } from "@/lib/constants";
import { getRawMaterialForOwner } from "./material.service";

const globalForBrowser = globalThis as unknown as {
  lumoraPdfBrowserPromise?: Promise<Browser>;
};

async function launchChromiumBrowser(): Promise<Browser> {
  const isServerless = Boolean(
    process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
  );

  if (isServerless) {
    const chromiumPkg = await import("@sparticuz/chromium");
    const { chromium: pwCore } = await import("playwright-core");
    const executablePath = await chromiumPkg.default.executablePath();
    return pwCore.launch({
      args: [
        ...chromiumPkg.default.args,
        "--no-sandbox",
        "--disable-setuid-sandbox",
      ],
      executablePath,
      headless: true,
    });
  }

  try {
    const { chromium } = await import("playwright");
    return await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
  } catch (localErr) {
    if (process.platform === "linux") {
      const chromiumPkg = await import("@sparticuz/chromium");
      const { chromium: pwCore } = await import("playwright-core");
      const executablePath = await chromiumPkg.default.executablePath();
      return pwCore.launch({
        args: [
          ...chromiumPkg.default.args,
          "--no-sandbox",
          "--disable-setuid-sandbox",
        ],
        executablePath,
        headless: true,
      });
    }
    throw localErr;
  }
}

async function getBrowser(): Promise<Browser> {
  if (!globalForBrowser.lumoraPdfBrowserPromise) {
    globalForBrowser.lumoraPdfBrowserPromise = launchChromiumBrowser().catch(
      (err) => {
        delete globalForBrowser.lumoraPdfBrowserPromise;
        throw err;
      }
    );
  }
  const browser = await globalForBrowser.lumoraPdfBrowserPromise;
  if (!browser.isConnected()) {
    delete globalForBrowser.lumoraPdfBrowserPromise;
    return getBrowser();
  }
  return browser;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function markdownToSanitisedHtml(md: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkRehype) // allowDangerousHtml defaults to false -> raw HTML is stripped
    .use(rehypeKatex)
    .use(rehypeStringify)
    .process(md);

  const html = String(file);
  // Convert fenced ```mermaid code blocks into <pre class="mermaid"> blocks for Mermaid JS
  return html.replace(
    /<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g,
    (_match, inner) => `<pre class="mermaid">${inner}</pre>`
  );
}

async function buildMaterialBodyHtml(
  type: string,
  content: unknown
): Promise<string> {
  if (type === "SLIDES") {
    const slides =
      (
        content as {
          slides?: {
            title: string;
            bullets: string[];
            notes?: string;
            mermaid?: string;
          }[];
        }
      )?.slides ?? [];

    return slides
      .map(
        (s, idx) => `
      <section class="slide-card">
        <div class="slide-num">Slide ${idx + 1} of ${slides.length}</div>
        <h2>${escapeHtml(s.title)}</h2>
        <ul>
          ${s.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}
        </ul>
        ${
          s.mermaid
            ? `<pre class="mermaid">${escapeHtml(s.mermaid)}</pre>`
            : ""
        }
        ${
          s.notes
            ? `<div class="speaker-notes"><strong>Notes:</strong> ${escapeHtml(
                s.notes
              )}</div>`
            : ""
        }
      </section>`
      )
      .join("\n");
  }

  if (type === "QUIZ") {
    const questions =
      (
        content as {
          questions?: {
            prompt: string;
            options: string[];
            correctIndex: number;
            explanation: string;
          }[];
        }
      )?.questions ?? [];

    const qHtml = questions
      .map(
        (q, idx) => `
      <div class="quiz-q">
        <p class="q-stem"><strong>${idx + 1}.</strong> ${escapeHtml(q.prompt)}</p>
        <ol type="A">
          ${q.options.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}
        </ol>
      </div>`
      )
      .join("\n");

    const keyHtml = questions
      .map(
        (q, idx) => `
      <li>
        <strong>Q${idx + 1}: ${String.fromCharCode(65 + q.correctIndex)}</strong> — ${escapeHtml(
          q.explanation
        )}
      </li>`
      )
      .join("\n");

    return `
      <h2>Questions</h2>
      ${qHtml}
      <div class="answer-key">
        <h2>Answer Key &amp; Explanations</h2>
        <ul>${keyHtml}</ul>
      </div>
    `;
  }

  if (type === "FLASHCARDS") {
    const cards =
      (content as { cards?: { front: string; back: string }[] })?.cards ?? [];
    return `
      <table>
        <thead>
          <tr>
            <th style="width: 42%">Prompt / Term</th>
            <th>Answer / Explanation</th>
          </tr>
        </thead>
        <tbody>
          ${cards
            .map(
              (c) => `
            <tr>
              <td><strong>${escapeHtml(c.front)}</strong></td>
              <td>${escapeHtml(c.back)}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
    `;
  }

  if (type === "PRACTICE_QUESTIONS") {
    const questions =
      (
        content as {
          questions?: {
            prompt: string;
            difficulty: string;
            hint: string;
            solutionMarkdown: string;
          }[];
        }
      )?.questions ?? [];

    const parts: string[] = [];
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const solHtml = await markdownToSanitisedHtml(q.solutionMarkdown);
      parts.push(`
        <section class="practice-card">
          <h3>Problem ${i + 1} <span class="pill">${escapeHtml(
            q.difficulty
          )}</span></h3>
          <p>${escapeHtml(q.prompt)}</p>
          <p class="hint"><em>Hint:</em> ${escapeHtml(q.hint)}</p>
          <div class="solution">
            <strong>Step-by-step Solution:</strong>
            ${solHtml}
          </div>
        </section>
      `);
    }
    return parts.join("\n");
  }

  // Markdown material types
  const mdObj = content as {
    rawMarkdown?: string;
    sections?: { heading: string; markdown: string }[];
  };
  if (mdObj?.rawMarkdown) {
    return markdownToSanitisedHtml(mdObj.rawMarkdown);
  }
  if (Array.isArray(mdObj?.sections)) {
    const combined = mdObj.sections
      .map((s) => `## ${s.heading}\n\n${s.markdown}`)
      .join("\n\n");
    return markdownToSanitisedHtml(combined);
  }
  return "<p>No content available.</p>";
}

export async function renderMaterialPdf(
  userId: string,
  materialId: string
): Promise<{ pdfBuffer: Buffer; title: string }> {
  const mat = await getRawMaterialForOwner(userId, materialId);
  if (mat.status !== "READY") {
    throw new AppError(
      "VALIDATION",
      "This study material is not ready for PDF download yet."
    );
  }

  const profile = mat.user.profile;
  const levelLabel = profile
    ? profile.category === "SCHOOL"
      ? `Class ${profile.schoolGrade ?? ""}${
          profile.board ? ` · ${profile.board}` : ""
        }`
      : `College Year ${profile.collegeYear ?? ""}${
          profile.program ? ` · ${profile.program}` : ""
        }`
    : "Student";

  const formatLabel = MATERIAL_TYPE_LABELS[mat.type] ?? mat.type;
  const dateStr = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(mat.createdAt);

  const katexCssUrl = pathToFileURL(
    path.join(process.cwd(), "public", "vendor", "katex", "katex.min.css")
  ).href;
  const mermaidJsUrl = pathToFileURL(
    path.join(process.cwd(), "public", "vendor", "mermaid", "mermaid.min.js")
  ).href;

  const bodyHtml = await buildMaterialBodyHtml(mat.type, mat.content);
  const mockWarning =
    mat.provider === "mock"
      ? `<div class="mock-banner">Generated with Mock AI Provider (for local testing — configure a real AI key in .env for authentic academic content).</div>`
      : "";

  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(mat.title)}</title>
  <link rel="stylesheet" href="${katexCssUrl}" />
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #1B1F3B;
      background: #FFFFFF;
      line-height: 1.65;
      font-size: 11pt;
      margin: 0;
      padding: 0;
    }
    .doc-header {
      border-bottom: 2px solid #0E6E6E;
      padding-bottom: 12px;
      margin-bottom: 20px;
    }
    .brand-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 9pt;
      color: #0E6E6E;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .doc-title {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 20pt;
      font-weight: 700;
      margin: 8px 0 6px;
      color: #1B1F3B;
      line-height: 1.25;
    }
    .meta-row {
      font-size: 9.5pt;
      color: #6B6F80;
    }
    .mock-banner {
      background: #FDF3E3;
      border: 1px solid #F2A541;
      color: #7C4A05;
      padding: 8px 12px;
      border-radius: 8px;
      font-size: 9.5pt;
      margin-bottom: 16px;
    }
    h1, h2, h3 {
      font-family: Georgia, "Times New Roman", serif;
      color: #1B1F3B;
      page-break-after: avoid;
    }
    h2 {
      font-size: 14.5pt;
      border-bottom: 1px solid #E7E2D9;
      padding-bottom: 4px;
      margin-top: 20px;
    }
    h3 { font-size: 12pt; margin-top: 14px; }
    p, li { orphans: 3; widows: 3; }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      background: #F5F0E6;
      padding: 1px 4px;
      border-radius: 4px;
      font-size: 9.5pt;
    }
    pre {
      background: #1B1F3B;
      color: #FBF8F3;
      padding: 10px 12px;
      border-radius: 8px;
      overflow-x: auto;
      font-size: 9pt;
    }
    pre code { background: transparent; color: inherit; padding: 0; }
    pre.mermaid {
      background: #FBF8F3;
      color: #1B1F3B;
      border: 1px solid #E7E2D9;
      text-align: center;
      page-break-inside: avoid;
    }
    blockquote {
      border-left: 3px solid #0E6E6E;
      background: #E6F2F2;
      margin: 12px 0;
      padding: 8px 12px;
      border-radius: 0 8px 8px 0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 14px 0;
      font-size: 10pt;
    }
    th, td {
      border: 1px solid #E7E2D9;
      padding: 8px 10px;
      text-align: left;
      vertical-align: top;
    }
    th { background: #F5F0E6; }
    .slide-card, .practice-card, .quiz-q {
      border: 1px solid #E7E2D9;
      border-radius: 10px;
      padding: 14px 16px;
      margin-bottom: 14px;
      page-break-inside: avoid;
    }
    .slide-num {
      font-size: 8.5pt;
      color: #0E6E6E;
      font-weight: 600;
      text-transform: uppercase;
    }
    .speaker-notes, .hint {
      font-size: 9.5pt;
      color: #6B6F80;
      margin-top: 8px;
    }
    .solution {
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px dashed #E7E2D9;
    }
    .answer-key {
      margin-top: 24px;
      page-break-before: always;
    }
    .pill {
      display: inline-block;
      font-size: 8.5pt;
      background: #E6F2F2;
      color: #0E6E6E;
      padding: 1px 8px;
      border-radius: 999px;
      font-family: sans-serif;
    }
  </style>
</head>
<body>
  <header class="doc-header">
    <div class="brand-row">
      <span>Lumora · Learn it your way</span>
      <span>${escapeHtml(formatLabel)}</span>
    </div>
    <h1 class="doc-title">${escapeHtml(mat.title)}</h1>
    <div class="meta-row">
      Prepared for ${escapeHtml(mat.user.name)} (${escapeHtml(levelLabel)}) · Mode: ${
        mat.mode === "EXAM" ? "Exam & Grade-Focused" : "Exploration & Conceptual"
      } · ${escapeHtml(dateStr)}
    </div>
  </header>
  ${mockWarning}
  <main>${bodyHtml}</main>
  <script src="${mermaidJsUrl}"></script>
  <script>
    (async function () {
      try {
        var nodes = document.querySelectorAll("pre.mermaid");
        if (nodes.length > 0 && window.mermaid) {
          window.mermaid.initialize({
            startOnLoad: false,
            securityLevel: "strict",
            theme: "default"
          });
          await window.mermaid.run({ nodes: nodes });
        }
      } catch (e) {
        console.error("Mermaid render warning:", e);
      } finally {
        window.__RENDER_DONE = true;
      }
    })();
  </script>
</body>
</html>`;

  const tmpHtmlPath = path.join(
    os.tmpdir(),
    `lumora-pdf-${randomUUID()}.html`
  );

  try {
    await fs.writeFile(tmpHtmlPath, fullHtml, "utf8");
    const browser = await getBrowser();
    const page = await browser.newPage();

    try {
      await page.goto(pathToFileURL(tmpHtmlPath).href, {
        waitUntil: "load",
        timeout: 20_000,
      });
      await page.waitForFunction(
        () =>
          (window as unknown as { __RENDER_DONE?: boolean }).__RENDER_DONE ===
          true,
        { timeout: 15_000 }
      );
      const pdfBytes = await page.pdf({
        format: "A4",
        printBackground: true,
        margin: {
          top: "18mm",
          bottom: "18mm",
          left: "16mm",
          right: "16mm",
        },
      });
      return { pdfBuffer: Buffer.from(pdfBytes), title: mat.title };
    } finally {
      await page.close().catch(() => {});
    }
  } catch (err) {
    console.error("[PDF Generation Failed]", err);
    throw new AppError(
      "PDF_FAILED",
      "Could not generate the PDF file right now. Please try again."
    );
  } finally {
    await fs.unlink(tmpHtmlPath).catch(() => {});
  }
}
