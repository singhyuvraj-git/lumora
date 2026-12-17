import { requireUser } from "@/server/auth/guards";
import { getAIStatus } from "@/server/ai/registry";
import { listUserConversations } from "@/server/services/doubt.service";
import { AIStatusBanner } from "@/components/ai/ai-status-banner";
import { StudyStudioClient } from "@/components/ai/study-studio-client";

export const metadata = {
  title: "AI Study Studio",
};

export default async function StudyStudioPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; tab?: string }>;
}) {
  const user = await requireUser("/study");
  const sp = await searchParams;
  const aiStatus = getAIStatus();
  const tutorHistory = await listUserConversations(user.id, "TUTOR");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          AI Study Studio
        </h1>
        <p className="text-sm text-muted mt-1">
          Tell Lumora what you&apos;re studying—get notes, slides, flashcards,
          practice problems, and downloadable PDFs calibrated to your academic level.
        </p>
      </div>

      <AIStatusBanner status={aiStatus} />

      <StudyStudioClient
        initialTopic={sp.topic ?? ""}
        initialTab={sp.tab === "tutor" ? "tutor" : "generate"}
        initialMode={user.profile?.learningMode ?? "EXAM"}
        preferredFormats={
          user.profile?.preferredFormats?.length
            ? user.profile.preferredFormats
            : ["DETAILED_NOTES", "QUIZ"]
        }
        studentCategory={user.profile?.category ?? "COLLEGE"}
        tutorConversations={tutorHistory.map((c) => ({
          id: c.id,
          title: c.title,
          updatedAt: c.updatedAt.toISOString(),
        }))}
      />
    </div>
  );
}
