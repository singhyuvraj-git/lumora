import { requireUser } from "@/server/auth/guards";
import { SettingsNav } from "@/components/settings/settings-nav";
import { AccountSettingsPanel } from "@/components/settings/account-settings-panel";

export const metadata = { title: "Account & Privacy" };

export default async function SettingsAccountPage() {
  const user = await requireUser("/settings/account");

  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          Settings
        </h1>
        <p className="text-sm text-muted mt-1">
          Manage your password, export your data, or delete your account.
        </p>
      </div>
      <SettingsNav />
      <AccountSettingsPanel email={user.email} />
    </div>
  );
}
