import { requireUser } from "@/server/auth/guards";
import { getLeisureStatus } from "@/server/services/leisure.service";
import { BreakHub } from "@/components/leisure/break-hub";

export const metadata = {
  title: "Break Zone",
};

export default async function BreakZonePage() {
  const user = await requireUser("/break");
  const status = await getLeisureStatus(user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          Break Zone
        </h1>
        <p className="text-sm text-muted mt-1">
          Short, calm brain refreshers for study breaks—with healthy daily time
          limits so breaks never turn into endless distraction.
        </p>
      </div>

      <BreakHub initialStatus={status} />
    </div>
  );
}
