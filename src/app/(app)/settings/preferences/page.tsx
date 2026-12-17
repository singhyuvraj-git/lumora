import { requireUser } from "@/server/auth/guards";
import { getAIStatus } from "@/server/ai/registry";
import { SettingsNav } from "@/components/settings/settings-nav";
import { PreferencesForm } from "@/components/settings/preferences-form";
import { AIProviderVerificationCard } from "@/components/settings/ai-provider-verification-card";

export const metadata = { title: "Study Preferences" };

export default async function SettingsPreferencesPage() {
  const user = await requireUser("/settings/preferences");
  const aiStatus = getAIStatus();

  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          Settings
        </h1>
        <p className="text-sm text-muted mt-1">
          Choose how Lumora teaches you and which study formats appear first.
        </p>
      </div>
      <SettingsNav />
      <PreferencesForm
        initial={{
          learningMode: user.profile?.learningMode ?? "EXAM",
          objective: user.profile?.objective ?? "IMPROVE_GRADES",
          preferredFormats: user.profile?.preferredFormats ?? [],
        }}
      />
      <AIProviderVerificationCard status={aiStatus} />
    </div>
  );
}
