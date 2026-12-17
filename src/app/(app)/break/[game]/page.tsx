import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/guards";
import { prisma } from "@/server/db";
import { BreakSessionRunner } from "@/components/leisure/break-session-runner";

export default async function BreakGamePage({
  params,
}: {
  params: Promise<{ game: string }>;
}) {
  const { game } = await params;
  await requireUser(`/break/${game}`);

  const activity = await prisma.leisureActivity.findUnique({
    where: { slug: game },
  });

  if (!activity || !activity.enabled) {
    notFound();
  }

  return (
    <BreakSessionRunner
      activity={{
        slug: activity.slug,
        name: activity.name,
        description: activity.description,
      }}
    />
  );
}
