import { requireUser } from "@/server/auth/guards";
import { getExternalResourceLinks } from "@/server/resources/catalog";
import { ResourcesExplorer } from "@/components/resources/resources-explorer";

export const metadata = {
  title: "Videos & Educational Resources",
};

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const user = await requireUser("/resources");
  const sp = await searchParams;
  const level = user.profile?.category ?? "COLLEGE";
  const initialTopic =
    sp.topic?.trim() ||
    user.profile?.subjects?.[0] ||
    (level === "SCHOOL" ? "Quadratic Equations" : "Binary Search Trees");

  const initialLinks = getExternalResourceLinks(initialTopic, level);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          Videos &amp; Open Educational Resources
        </h1>
        <p className="text-sm text-muted mt-1">
          Find targeted video explanations and trusted open textbooks from Khan
          Academy, NCERT, NPTEL, SWAYAM, OpenStax, and MIT OpenCourseWare.
        </p>
      </div>

      <ResourcesExplorer
        initialTopic={initialTopic}
        initialLevel={level}
        initialLinks={initialLinks}
      />
    </div>
  );
}
