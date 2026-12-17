import "server-only";
import { extractText } from "unpdf";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_DOC_TEXT_CHARS = 100_000;

export function sanitizeDocumentTitle(raw: string): string {
  const cleaned = raw
    .replace(/\.[a-z0-9]{1,5}$/i, "")
    .replace(/[^\w\s.,()\-–—:]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  return cleaned || "Uploaded Study Document";
}

export function validateUploadedDocumentBuffer(params: {
  filename: string;
  mimeType: string;
  buffer: Uint8Array;
}): { ok: true; kind: "pdf" | "txt" | "md" } | { ok: false; reason: string } {
  if (params.buffer.byteLength === 0) {
    return { ok: false, reason: "Uploaded file is empty." };
  }
  if (params.buffer.byteLength > MAX_UPLOAD_BYTES) {
    return { ok: false, reason: "File exceeds the 5 MB upload limit." };
  }

  const lowerName = params.filename.trim().toLowerCase();
  const ext = lowerName.endsWith(".pdf")
    ? "pdf"
    : lowerName.endsWith(".txt")
    ? "txt"
    : lowerName.endsWith(".md")
    ? "md"
    : null;

  if (!ext) {
    return {
      ok: false,
      reason: "Unsupported file extension. Allowed formats: .pdf, .txt, .md.",
    };
  }

  if (ext === "pdf") {
    if (
      params.mimeType &&
      params.mimeType !== "application/pdf" &&
      params.mimeType !== "application/x-pdf"
    ) {
      return { ok: false, reason: "Invalid MIME type for PDF file." };
    }
    // Check %PDF- magic bytes (0x25 0x50 0x44 0x46 0x2D)
    if (
      params.buffer.byteLength < 5 ||
      params.buffer[0] !== 0x25 ||
      params.buffer[1] !== 0x50 ||
      params.buffer[2] !== 0x44 ||
      params.buffer[3] !== 0x46 ||
      params.buffer[4] !== 0x2d
    ) {
      return {
        ok: false,
        reason: "File does not contain valid PDF header (%PDF-).",
      };
    }
    return { ok: true, kind: "pdf" };
  }

  // For .txt and .md, reject binary files containing NUL bytes in first 4KB
  const checkLen = Math.min(4096, params.buffer.byteLength);
  for (let i = 0; i < checkLen; i++) {
    if (params.buffer[i] === 0x00) {
      return {
        ok: false,
        reason: "Text document appears to contain binary data.",
      };
    }
  }

  return { ok: true, kind: ext };
}

export async function createDocumentFromUpload(
  userId: string,
  file: File,
  customTitle?: string | null
) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = validateUploadedDocumentBuffer({
    filename: file.name,
    mimeType: file.type,
    buffer: bytes,
  });

  if (!check.ok) {
    throw new AppError("VALIDATION", check.reason);
  }

  let extracted = "";
  if (check.kind === "pdf") {
    try {
      const res = await extractText(bytes, { mergePages: true });
      extracted = typeof res.text === "string" ? res.text : String(res.text ?? "");
    } catch {
      throw new AppError(
        "VALIDATION",
        "Could not extract readable text from this PDF. Try pasting the text directly if it is a scanned image."
      );
    }
  } else {
    extracted = new TextDecoder("utf-8").decode(bytes);
  }

  const trimmed = extracted.replace(/\0/g, "").trim();
  if (trimmed.length < 10) {
    throw new AppError(
      "VALIDATION",
      "Document contains too little readable text (minimum 10 characters)."
    );
  }

  const capped = trimmed.slice(0, MAX_DOC_TEXT_CHARS);
  const title = sanitizeDocumentTitle(customTitle?.trim() || file.name);

  return prisma.userDocument.create({
    data: {
      userId,
      title,
      sourceType: check.kind,
      text: capped,
      charCount: capped.length,
    },
  });
}

export async function createDocumentFromPaste(
  userId: string,
  input: { title: string; text: string }
) {
  const trimmed = input.text.replace(/\0/g, "").trim();
  if (trimmed.length < 10) {
    throw new AppError(
      "VALIDATION",
      "Please paste at least 10 characters of study text."
    );
  }
  if (trimmed.length > MAX_DOC_TEXT_CHARS) {
    throw new AppError(
      "VALIDATION",
      `Pasted text exceeds the ${MAX_DOC_TEXT_CHARS.toLocaleString()}-character limit.`
    );
  }

  const title = sanitizeDocumentTitle(input.title);
  return prisma.userDocument.create({
    data: {
      userId,
      title,
      sourceType: "paste",
      text: trimmed,
      charCount: trimmed.length,
    },
  });
}

export async function listUserDocuments(userId: string) {
  return prisma.userDocument.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      sourceType: true,
      charCount: true,
      createdAt: true,
    },
  });
}

export async function getDocumentForOwner(userId: string, docId: string) {
  const doc = await prisma.userDocument.findUnique({
    where: { id: docId },
  });
  if (!doc || doc.userId !== userId) {
    throw new AppError("NOT_FOUND", "Document not found.");
  }
  return doc;
}

export async function deleteDocumentForOwner(userId: string, docId: string) {
  const doc = await prisma.userDocument.findUnique({
    where: { id: docId },
    select: { id: true, userId: true },
  });
  if (!doc || doc.userId !== userId) {
    throw new AppError("NOT_FOUND", "Document not found.");
  }
  await prisma.userDocument.delete({ where: { id: docId } });
}
