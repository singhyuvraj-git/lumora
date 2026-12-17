import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/server/http";
import { AppError } from "@/server/errors";
import {
  createDocumentFromPaste,
  createDocumentFromUpload,
  listUserDocuments,
} from "@/server/services/document.service";

export const maxDuration = 60;

export const GET = route({ auth: true }, async ({ user }) => {
  const documents = await listUserDocuments(user!.id);
  return NextResponse.json({ documents });
});

const pasteSchema = z.object({
  title: z.string().trim().min(1, "Please enter a document title.").max(120),
  text: z.string().min(10, "Please paste at least 10 characters.").max(100_000),
});

export const POST = route(
  {
    auth: true,
    rateLimit: { name: "doc_upload", limit: 25, windowSec: 3600, by: "user" },
  },
  async ({ req, user }) => {
    const contentType = req.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      const title = form.get("title");
      if (!(file instanceof File)) {
        throw new AppError("VALIDATION", "Please choose a .pdf, .txt, or .md file.");
      }
      const doc = await createDocumentFromUpload(
        user!.id,
        file,
        typeof title === "string" ? title : null
      );
      return NextResponse.json({ document: doc }, { status: 201 });
    }

    let raw: unknown;
    try {
      raw = await req.json();
    } catch {
      throw new AppError("VALIDATION", "Invalid request body.");
    }
    const parsed = pasteSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION",
        parsed.error.issues[0]?.message ?? "Invalid pasted document."
      );
    }

    const doc = await createDocumentFromPaste(user!.id, parsed.data);
    return NextResponse.json({ document: doc }, { status: 201 });
  }
);
