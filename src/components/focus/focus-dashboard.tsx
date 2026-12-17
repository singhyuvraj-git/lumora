"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Coffee,
  Info,
  Lightbulb,
  Pause,
  Play,
  SkipForward,
  Square,
  Timer,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { cn, formatMinutes, formatSeconds } from "@/lib/utils";
import { useFocusTimer } from "./focus-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedProgressRing } from "@/components/ui/animated-progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FocusSettingsShape {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesBeforeLong: number;
  autoStartBreaks: boolean;
  sound: boolean;
  notifications: boolean;
}

interface SessionHistoryItem {
  id: string;
  kind: "POMODORO" | "CUSTOM";
  focusMinutes: number;
  plannedCycles: number;
  completedCycles: number;
  goal: string | null;
  goalAchieved: boolean | null;
  status: "ACTIVE" | "COMPLETED" | "ABANDONED";
  startedAt: string;
  focusSeconds: number;
  pauseCount: number;
  focusRating: number | null;
  lessonTitle: string | null;
}

const PRESETS = [
  { label: "Classic 25 / 5", focus: 25, short: 5, long: 15, cycles: 4 },
  { label: "Deep 50 / 10", focus: 50, short: 10, long: 20, cycles: 2 },
  { label: "Gentle 15 / 3", focus: 15, short: 3, long: 10, cycles: 3 },
];

export function FocusDashboard({
  serverActive,
  initialSessions,
  initialSettings,
  insights,
  lessonOptions,
}: {
  serverActive: {
    id: string;
    focusMinutes: number;
    shortBreakMinutes: number;
    longBreakMinutes: number;
    plannedCycles: number;
    goal: string | null;
    focusSeconds: number;
  } | null;
  initialSessions: SessionHistoryItem[];
  initialSettings: FocusSettingsShape;
  insights: {
    ready: boolean;
    neededSessions: number;
    disclaimer: string;
    insights: {
      id: string;
      title: string;
      suggestion: string;
      evidence: string;
    }[];
  };
  lessonOptions: { id: string; label: string; courseId: string }[];
}) {
  const router = useRouter();
  const timer = useFocusTimer();

  const [focusMinutes, setFocusMinutes] = useState(
    initialSettings.focusMinutes
  );
  const [shortBreakMinutes, setShortBreakMinutes] = useState(
    initialSettings.shortBreakMinutes
  );
  const [longBreakMinutes, setLongBreakMinutes] = useState(
    initialSettings.longBreakMinutes
  );
  const [plannedCycles, setPlannedCycles] = useState(2);
  const [goal, setGoal] = useState("");
  const [lessonId, setLessonId] = useState<string>("NONE");

  const [settings, setSettings] = useState(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [starting, setStarting] = useState(false);

  const [sessions, setSessions] = useState(initialSessions);

  // End-of-session rating dialog
  const [endDialogOpen, setEndDialogOpen] = useState(false);
  const [rating, setRating] = useState<number>(4);
  const [goalAchieved, setGoalAchieved] = useState<boolean>(true);
  const [endingSession, setEndingSession] = useState(false);

  async function refreshHistory() {
    try {
      const res = await apiFetch<{ sessions: SessionHistoryItem[] }>(
        "/api/focus/sessions"
      );
      setSessions(res.sessions);
    } catch {
      // ignore
    }
  }

  async function handleStartSession() {
    setStarting(true);
    try {
      const chosenLesson = lessonOptions.find((l) => l.id === lessonId);
      const kind =
        focusMinutes === 25 && shortBreakMinutes === 5 ? "POMODORO" : "CUSTOM";

      const res = await apiFetch<{
        session: { id: string };
      }>("/api/focus/sessions", {
        method: "POST",
        json: {
          kind,
          focusMinutes,
          shortBreakMinutes,
          longBreakMinutes,
          plannedCycles,
          goal: goal.trim() || null,
          lessonId: chosenLesson?.id ?? null,
          courseId: chosenLesson?.courseId ?? null,
        },
      });

      timer.startTimerSession({
        sessionId: res.session.id,
        focusMinutes,
        shortBreakMinutes,
        longBreakMinutes,
        plannedCycles,
        cyclesBeforeLong: settings.cyclesBeforeLong,
        autoStartBreaks: settings.autoStartBreaks,
        sound: settings.sound,
        goal: goal.trim() || null,
      });

      toast.success("Focus timer started!");
      refreshHistory();
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "FOCUS_ACTIVE") {
        toast.error(err.message);
      } else {
        toast.error("Could not start focus session.");
      }
    } finally {
      setStarting(false);
    }
  }

  async function handleConfirmEnd() {
    setEndingSession(true);
    try {
      await timer.finishSession({
        focusRating: rating,
        goalAchieved: timer.goal ? goalAchieved : null,
      });
      setEndDialogOpen(false);
      toast.success("Focus session saved to your history.");
      await refreshHistory();
      router.refresh();
    } catch {
      toast.error("Could not end focus session.");
    } finally {
      setEndingSession(false);
    }
  }

  async function handleAbandonOrphanServerSession(id: string) {
    try {
      await apiFetch(`/api/focus/sessions/${id}`, {
        method: "PATCH",
        json: { action: "end" },
      });
      toast.success("Previous unfinished session closed.");
      await refreshHistory();
      router.refresh();
    } catch {
      toast.error("Could not close session.");
    }
  }

  async function handleSaveSettings() {
    setSavingSettings(true);
    try {
      if (
        settings.notifications &&
        typeof Notification !== "undefined" &&
        Notification.permission === "default"
      ) {
        await Notification.requestPermission().catch(() => {});
      }
      await apiFetch("/api/focus/settings", {
        method: "PUT",
        json: {
          ...settings,
          focusMinutes,
          shortBreakMinutes,
          longBreakMinutes,
        },
      });
      toast.success("Focus timer defaults saved.");
    } catch {
      toast.error("Could not save settings.");
    } finally {
      setSavingSettings(false);
    }
  }

  const ringPct =
    timer.phase === "idle"
      ? 100
      : timer.totalPhaseSec > 0
      ? Math.round((timer.remainingSec / timer.totalPhaseSec) * 100)
      : 0;

  const isBreakPhase =
    timer.phase === "short_break" || timer.phase === "long_break";

  return (
    <div className="space-y-6">
      {/* Orphan server active session banner if localStorage was cleared */}
      {serverActive && timer.phase === "idle" && (
        <Card className="border-saffron/40 bg-saffron-soft/60">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <span>
              You have an unfinished {serverActive.focusMinutes}-minute focus
              session in progress.
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() =>
                  timer.startTimerSession({
                    sessionId: serverActive.id,
                    focusMinutes: serverActive.focusMinutes,
                    shortBreakMinutes: serverActive.shortBreakMinutes,
                    longBreakMinutes: serverActive.longBreakMinutes,
                    plannedCycles: serverActive.plannedCycles,
                    goal: serverActive.goal,
                    alreadyElapsedSec: serverActive.focusSeconds,
                  })
                }
              >
                Resume timer
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  handleAbandonOrphanServerSession(serverActive.id)
                }
              >
                End session
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Main Timer Card */}
        <Card>
          <CardContent className="p-6 sm:p-8 flex flex-col items-center text-center space-y-6">
            <div className="flex items-center gap-2">
              <Badge
                variant={
                  timer.phase === "idle"
                    ? "muted"
                    : isBreakPhase
                    ? "saffron"
                    : "teal"
                }
              >
                {timer.phase === "idle" && "Ready to focus"}
                {timer.phase === "focus" &&
                  `Focus · Cycle ${timer.currentCycle} of ${timer.plannedCycles}`}
                {timer.phase === "short_break" && "Short Break"}
                {timer.phase === "long_break" && "Long Break"}
              </Badge>
            </div>

            <AnimatedProgressRing
              value={ringPct}
              size={220}
              strokeWidth={12}
              colorClassName={isBreakPhase ? "text-saffron" : "text-teal"}
            >
              <div>
                <div
                  data-testid="focus-countdown"
                  className="font-mono text-4xl font-bold text-ink"
                >
                  {timer.phase === "idle"
                    ? formatSeconds(focusMinutes * 60)
                    : formatSeconds(timer.remainingSec)}
                </div>
                <div className="text-xs text-muted mt-1">
                  {timer.phase === "idle"
                    ? `${plannedCycles} × ${focusMinutes}m planned`
                    : timer.isPaused
                    ? "Paused"
                    : "Running"}
                </div>
              </div>
            </AnimatedProgressRing>

            {timer.goal && timer.phase !== "idle" && (
              <p className="text-xs text-ink-soft bg-paper-warm px-3.5 py-1.5 rounded-full">
                <strong>Session goal:</strong> {timer.goal}
              </p>
            )}

            {isBreakPhase && (
              <div className="rounded-xl border border-saffron/40 bg-saffron-soft p-3.5 text-xs space-y-2 w-full max-w-md">
                <p className="font-medium text-ink">
                  Step away from your notes for a few minutes!
                </p>
                <Button size="sm" variant="secondary" asChild>
                  <Link href="/break">
                    <Coffee className="h-3.5 w-3.5" />
                    Take a break in the Break Zone
                  </Link>
                </Button>
              </div>
            )}

            {timer.phase === "idle" ? (
              <div className="w-full space-y-5 text-left pt-2">
                <div className="space-y-2">
                  <Label>Presets</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {PRESETS.map((p) => {
                      const active =
                        focusMinutes === p.focus &&
                        shortBreakMinutes === p.short;
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            setFocusMinutes(p.focus);
                            setShortBreakMinutes(p.short);
                            setLongBreakMinutes(p.long);
                            setPlannedCycles(p.cycles);
                          }}
                          className={cn(
                            "rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
                            active
                              ? "border-teal bg-teal-soft text-teal"
                              : "border-border hover:bg-paper-warm text-ink"
                          )}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="f-min" className="text-xs">
                      Focus (5–90m)
                    </Label>
                    <Input
                      id="f-min"
                      type="number"
                      min={5}
                      max={90}
                      value={focusMinutes}
                      onChange={(e) =>
                        setFocusMinutes(
                          Math.max(5, Math.min(90, Number(e.target.value) || 25))
                        )
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sb-min" className="text-xs">
                      Break (1–30m)
                    </Label>
                    <Input
                      id="sb-min"
                      type="number"
                      min={1}
                      max={30}
                      value={shortBreakMinutes}
                      onChange={(e) =>
                        setShortBreakMinutes(
                          Math.max(1, Math.min(30, Number(e.target.value) || 5))
                        )
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="cy-num" className="text-xs">
                      Cycles (1–8)
                    </Label>
                    <Input
                      id="cy-num"
                      type="number"
                      min={1}
                      max={8}
                      value={plannedCycles}
                      onChange={(e) =>
                        setPlannedCycles(
                          Math.max(1, Math.min(8, Number(e.target.value) || 1))
                        )
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="f-goal">Focus goal (optional)</Label>
                  <Input
                    id="f-goal"
                    placeholder="e.g., Finish BST deletion notes & 4-question quiz"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                  />
                </div>

                {lessonOptions.length > 0 && (
                  <div className="space-y-1.5">
                    <Label>Link to enrolled lesson (optional)</Label>
                    <Select value={lessonId} onValueChange={setLessonId}>
                      <SelectTrigger>
                        <SelectValue placeholder="No specific lesson" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">No specific lesson</SelectItem>
                        {lessonOptions.map((l) => (
                          <SelectItem key={l.id} value={l.id}>
                            {l.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <Button
                  type="button"
                  size="lg"
                  className="w-full"
                  loading={starting}
                  onClick={handleStartSession}
                >
                  <Play className="h-4 w-4" />
                  Start focus session
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap justify-center gap-3">
                {timer.isPaused ? (
                  <Button onClick={() => timer.resumeTimer()}>
                    <Play className="h-4 w-4" />
                    Resume
                  </Button>
                ) : (
                  <Button variant="secondary" onClick={() => timer.pauseTimer()}>
                    <Pause className="h-4 w-4" />
                    Pause
                  </Button>
                )}

                {isBreakPhase && (
                  <Button
                    variant="outline"
                    onClick={() => timer.startNextPhase()}
                  >
                    <SkipForward className="h-4 w-4" />
                    Skip break
                  </Button>
                )}

                <Button
                  variant="danger"
                  onClick={() => setEndDialogOpen(true)}
                >
                  <Square className="h-4 w-4" />
                  End session
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Column: Habit Insights + Preferences */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Lightbulb className="h-5 w-5 text-saffron" />
                Study-Habit Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!insights.ready ? (
                <p className="text-sm text-muted leading-relaxed">
                  Complete{" "}
                  <strong className="text-ink">
                    {insights.neededSessions} more focus{" "}
                    {insights.neededSessions === 1 ? "session" : "sessions"}
                  </strong>{" "}
                  over 14 days to unlock personalised interval and break
                  suggestions.
                </p>
              ) : insights.insights.length === 0 ? (
                <p className="text-sm text-muted">
                  Your focus rhythm looks balanced—keep using intervals that feel
                  sustainable for you.
                </p>
              ) : (
                <div className="space-y-3">
                  {insights.insights.map((ins) => (
                    <div
                      key={ins.id}
                      className="rounded-xl border border-border bg-paper/60 p-3.5 space-y-1"
                    >
                      <div className="text-sm font-semibold text-ink">
                        {ins.title}
                      </div>
                      <p className="text-xs text-ink-soft leading-relaxed">
                        {ins.suggestion}
                      </p>
                      <p className="text-[11px] text-muted pt-0.5">
                        Based on your data: {ins.evidence}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-xl bg-paper-warm p-3 text-xs text-muted space-y-1.5">
                <p className="font-medium text-ink">
                  Quick distraction-management tips
                </p>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Keep a scratchpad next to you to park unrelated tasks.</li>
                  <li>Silence non-urgent notifications before starting a block.</li>
                  <li>Stand up and look 20 feet away during every short break.</li>
                </ul>
              </div>

              <div className="flex items-start gap-2 text-[11px] text-muted border-t border-border pt-3">
                <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-teal" />
                <span>{insights.disclaimer}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Timer Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between">
                <Label htmlFor="sw-auto">Auto-start breaks</Label>
                <Switch
                  id="sw-auto"
                  checked={settings.autoStartBreaks}
                  onCheckedChange={(v) =>
                    setSettings((s) => ({ ...s, autoStartBreaks: v }))
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="sw-sound">Gentle chime when interval ends</Label>
                <Switch
                  id="sw-sound"
                  checked={settings.sound}
                  onCheckedChange={(v) =>
                    setSettings((s) => ({ ...s, sound: v }))
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="sw-notif">Browser notification reminders</Label>
                <Switch
                  id="sw-notif"
                  checked={settings.notifications}
                  onCheckedChange={(v) =>
                    setSettings((s) => ({ ...s, notifications: v }))
                  }
                />
              </div>
              <Button
                size="sm"
                variant="secondary"
                loading={savingSettings}
                onClick={handleSaveSettings}
              >
                Save defaults
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Session History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Timer className="h-5 w-5 text-teal" />
            Recent Study Sessions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sessions.length === 0 ? (
            <p className="text-sm text-muted">
              No focus sessions recorded yet. Start your first timer above!
            </p>
          ) : (
            <div className="space-y-2.5">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3.5 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="font-semibold text-sm text-ink">
                      {s.goal ||
                        s.lessonTitle ||
                        `${s.focusMinutes}m ${
                          s.kind === "POMODORO" ? "Pomodoro" : "Custom"
                        } Session`}
                    </div>
                    <div className="text-muted">
                      {new Date(s.startedAt).toLocaleString()} ·{" "}
                      {formatMinutes(s.focusSeconds / 60)} focused ·{" "}
                      {s.pauseCount} {s.pauseCount === 1 ? "pause" : "pauses"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {s.focusRating && (
                      <Badge variant="teal">Focus {s.focusRating}/5</Badge>
                    )}
                    <Badge
                      variant={
                        s.status === "COMPLETED"
                          ? "success"
                          : s.status === "ACTIVE"
                          ? "teal"
                          : "muted"
                      }
                    >
                      {s.status.toLowerCase()}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* End Session Rating Dialog */}
      <Dialog open={endDialogOpen} onOpenChange={setEndDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Wrap up focus session</DialogTitle>
            <DialogDescription>
              Optional self-check: how well were you able to concentrate during
              this session?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5 pt-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <Label>Concentration level</Label>
                <span className="font-semibold text-teal">{rating} / 5</span>
              </div>
              <Slider
                min={1}
                max={5}
                step={1}
                value={[rating]}
                onValueChange={(vals) => setRating(vals[0] ?? 4)}
              />
              <div className="flex justify-between text-[11px] text-muted">
                <span>1 · Distracted</span>
                <span>3 · Steady</span>
                <span>5 · Deep focus</span>
              </div>
            </div>

            {timer.goal && (
              <div className="flex items-center justify-between rounded-xl border border-border p-3">
                <Label htmlFor="sw-goal-done" className="text-xs">
                  Completed goal: &ldquo;{timer.goal}&rdquo;?
                </Label>
                <Switch
                  id="sw-goal-done"
                  checked={goalAchieved}
                  onCheckedChange={setGoalAchieved}
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setEndDialogOpen(false)}
              >
                Keep studying
              </Button>
              <Button loading={endingSession} onClick={handleConfirmEnd}>
                Save &amp; finish session
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
