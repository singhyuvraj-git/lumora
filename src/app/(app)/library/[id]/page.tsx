import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/guards";
import { getMaterialForOwner } from "@/server/services/material.service";
import { AppError } from "@/server/errors";
import { MaterialViewer } from "@/components/ai/material-viewer";

export default async function LibraryMaterialPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser(`/library/${id}`);

  let material: Awaited<ReturnType<typeof getMaterialForOwner>>;
  try {
    material = await getMaterialForOwner(user.id, id);
  } catch (err) {
    if (err instanceof AppError && err.code === "NOT_FOUND") {
      notFound();
    }
    throw err;
  }

  return (
    <MaterialViewer
      material={{
        id: material.id,
        type: material.type,
        mode: material.mode,
        title: material.title,
        status: material.status,
        errorMessage: material.errorMessage,
        provider: material.provider,
        createdAt: material.createdAt.toISOString(),
        content: material.content as Record<string, unknown>,
        course: material.course,
        topic: material.topic,
      }}
    />
  );
}
