import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { renderMaterialPdf } from "@/server/services/pdf.service";
import { slugify } from "@/lib/utils";

export const maxDuration = 60;

export const GET = route<undefined, undefined, { id: string }>(
  {
    auth: true,
    rateLimit: { name: "material_pdf", limit: 20, windowSec: 3600, by: "user" },
  },
  async ({ user, params }) => {
    const { pdfBuffer, title } = await renderMaterialPdf(user!.id, params.id);
    const filename = `${slugify(title)}.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(pdfBuffer.byteLength),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
);
