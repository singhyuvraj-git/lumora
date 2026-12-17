import { requireUser } from "@/server/auth/guards";
import { listUserMaterials } from "@/server/services/material.service";
import { listUserDocuments } from "@/server/services/document.service";
import { listUserConversations } from "@/server/services/doubt.service";
import { LibraryClient } from "@/components/ai/library-client";

export const metadata = {
  title: "Study Library",
};

export default async function LibraryPage() {
  const user = await requireUser("/library");

  const [materials, documents, doubts] = await Promise.all([
    listUserMaterials(user.id),
    listUserDocuments(user.id),
    listUserConversations(user.id, "DOUBT"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          Study Library
        </h1>
        <p className="text-sm text-muted mt-1">
          All your saved AI study materials, uploaded documents, and inline doubt
          explanations in one place.
        </p>
      </div>

      <LibraryClient
        initialMaterials={materials.map((m) => ({
          id: m.id,
          type: m.type,
          mode: m.mode,
          title: m.title,
          status: m.status,
          provider: m.provider,
          createdAt: m.createdAt.toISOString(),
          courseTitle: m.course?.title ?? null,
        }))}
        initialDocuments={documents.map((d) => ({
          id: d.id,
          title: d.title,
          sourceType: d.sourceType,
          charCount: d.charCount,
          createdAt: d.createdAt.toISOString(),
        }))}
        doubts={doubts.map((c) => ({
          id: c.id,
          title: c.title,
          anchorText: c.anchorText,
          lastAnswer: c.messages[0]?.content ?? "",
          sourceLabel:
            c.lesson?.title ??
            c.material?.title ??
            c.document?.title ??
            "Study Material",
          updatedAt: c.updatedAt.toISOString(),
        }))}
      />
    </div>
  );
}
