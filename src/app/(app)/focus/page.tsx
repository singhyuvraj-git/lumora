import { requireUser } from "@/server/auth/guards";
import {
  getActiveFocusSession,
  getFocusInsightsForUser,
  getFocusSettings,
  listFocusSessions,
} from "@/server/services/focus.service";
import { getEnrolledCourses } from "@/server/services/enrollment.service";
import { FocusDashboard } from "@/components/focus/focus-dashboard";

export const metadata = {
  title: "Focus & Pomodoro Timer",
};

export default async function FocusPage() {
  const user = await requireUser("/focus");

  const [activeSession, sessions, settings, insights, enrolled] =
    await Promise.all([
      getActiveFocusSession(user.id),
      listFocusSessions(user.id),
      getFocusSettings(user.id),
      getFocusInsightsForUser(user.id),
      getEnrolledCourses(user.id),
    ]);

  const lessonOptions = enrolled.flatMap((e) =>
    e.course.modules.flatMap((m) =>
      m.topics.flatMap((t) =>
        t.lessons.map((l) => ({
          id: l.id,
          label: `${e.course.title} · ${l.title}`,
          courseId: e.course.id,
        }))
      )
    )
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          Focus &amp; Pomodoro Studio
        </h1>
        <p className="text-sm text-muted mt-1">
          Flexible focus blocks, restorative breaks, and gentle study-habit
          insights tailored to your rhythm.
        </p>
      </div>

      <FocusDashboard
        serverActive={
          activeSession
            ? {
                id: activeSession.id,
                focusMinutes: activeSession.focusMinutes,
                shortBreakMinutes: activeSession.shortBreakMinutes,
                longBreakMinutes: activeSession.longBreakMinutes,
                plannedCycles: activeSession.plannedCycles,
                goal: activeSession.goal,
                focusSeconds: activeSession.focusSeconds,
              }
            : null
        }
        initialSessions={sessions.map((s) => ({
          id: s.id,
          kind: s.kind,
          focusMinutes: s.focusMinutes,
          plannedCycles: s.plannedCycles,
          completedCycles: s.completedCycles,
          goal: s.goal,
          goalAchieved: s.goalAchieved,
          status: s.status,
          startedAt: s.startedAt.toISOString(),
          focusSeconds: s.focusSeconds,
          pauseCount: s.pauseCount,
          focusRating: s.focusRating,
          lessonTitle: s.lesson?.title ?? null,
        }))}
        initialSettings={{
          focusMinutes: settings.focusMinutes,
          shortBreakMinutes: settings.shortBreakMinutes,
          longBreakMinutes: settings.longBreakMinutes,
          cyclesBeforeLong: settings.cyclesBeforeLong,
          autoStartBreaks: settings.autoStartBreaks,
          sound: settings.sound,
          notifications: settings.notifications,
        }}
        insights={insights}
        lessonOptions={lessonOptions}
      />
    </div>
  );
}
