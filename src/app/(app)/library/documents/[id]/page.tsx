import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Sparkles } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { getDocumentForOwner } from "@/server/services/document.service";
import { AppError } from "@/server/errors";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { SelectableContent } from "@/components/ai/selectable-content";

export default async function DocumentReaderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser(`/library/documents/${id}`);

  let doc: Awaited<ReturnType<typeof getDocumentForOwner>>;
  try {
    doc = await getDocumentForOwner(user.id, id);
  } catch (err) {
    if (err instanceof AppError && err.code === "NOT_FOUND") {
      notFound();
    }
    throw err;
  }

  const paragraphs = doc.text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        href="/library"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-teal"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Study Library
      </Link>

      <header className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default" className="uppercase">
            {doc.sourceType}
          </Badge>
          <span className="inline-flex items-center gap-1 text-xs text-teal">
            <Sparkles className="h-3.5 w-3.5" />
            Select any sentence or paragraph to click &ldquo;Explain this&rdquo;
          </span>
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          {doc.title}
        </h1>
      </header>

      <Card>
        <CardContent className="p-6 sm:p-8">
          <SelectableContent
            source={{ type: "document", id: doc.id }}
            topicHint={doc.title}
          >
            <div className="lumora-prose space-y-4">
              {paragraphs.map((para, idx) => (
                <p key={idx} data-block className="whitespace-pre-line">
                  {para}
                </p>
              ))}
            </div>
          </SelectableContent>
        </CardContent>
      </Card>
    </div>
  );
}
