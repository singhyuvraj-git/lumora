import { requireUser } from "@/server/auth/guards";
import { AppShell } from "@/components/layout/app-shell";
import { FocusProvider } from "@/components/focus/focus-provider";

export default async function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  return (
    <FocusProvider>
      <AppShell
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          profile: user.profile
            ? {
                category: user.profile.category,
                schoolGrade: user.profile.schoolGrade,
                board: user.profile.board,
                collegeYear: user.profile.collegeYear,
                semester: user.profile.semester,
                program: user.profile.program,
                learningMode: user.profile.learningMode,
              }
            : null,
        }}
      >
        {children}
      </AppShell>
    </FocusProvider>
  );
}
