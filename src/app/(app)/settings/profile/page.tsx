import { requireUser } from "@/server/auth/guards";
import { SettingsNav } from "@/components/settings/settings-nav";
import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";

export const metadata = { title: "Academic Profile" };

export default async function SettingsProfilePage() {
  const user = await requireUser("/settings/profile");

  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          Settings
        </h1>
        <p className="text-sm text-muted mt-1">
          Keep your academic level and learning preferences up to date.
        </p>
      </div>
      <SettingsNav />
      <ProfileSettingsForm
        initial={{
          name: user.name,
          category: user.profile?.category ?? "SCHOOL",
          schoolGrade: user.profile?.schoolGrade ?? 10,
          board: user.profile?.board ?? "CBSE",
          collegeYear: user.profile?.collegeYear ?? 1,
          semester: user.profile?.semester ?? null,
          program: user.profile?.program ?? "",
          institution: user.profile?.institution ?? "",
          subjects: user.profile?.subjects ?? [],
          priorKnowledge: user.profile?.priorKnowledge ?? "",
        }}
      />
    </div>
  );
}
