"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  Coffee,
  Grid,
  Lightbulb,
  Puzzle,
  Sparkles,
  Timer,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { formatMinutes } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedProgressBar } from "@/components/ui/animated-progress";

interface LeisureStatusPayload {
  category: "SCHOOL" | "COLLEGE";
  activities: {
    id: string;
    slug: string;
    name: string;
    description: string;
    kind: string;
  }[];
  settings: {
    sessionMinutes: number;
    dailyMinutes: number;
    maxSessionMinutes: number;
    maxDailyMinutes: number;
  };
  usedTodaySeconds: number;
  dailyLimitSeconds: number;
  dailyRemainingSeconds: number;
  focusActive: boolean;
  nextTask: {
    title: string;
    reason: string;
    actionUrl: string;
  } | null;
}

function GameIcon({ kind }: { kind: string }) {
  if (kind === "memory") return <Grid className="h-5 w-5 text-teal" />;
  if (kind === "word") return <Puzzle className="h-5 w-5 text-teal" />;
  if (kind === "pattern") return <Sparkles className="h-5 w-5 text-teal" />;
  if (kind === "logic") return <Lightbulb className="h-5 w-5 text-teal" />;
  return <Brain className="h-5 w-5 text-teal" />;
}

export function BreakHub({
  initialStatus,
}: {
  initialStatus: LeisureStatusPayload;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [sessionMinutes, setSessionMinutes] = useState(
    String(initialStatus.settings.sessionMinutes)
  );
  const [dailyMinutes, setDailyMinutes] = useState(
    String(initialStatus.settings.dailyMinutes)
  );
  const [saving, setSaving] = useState(false);

  const usedPct =
    status.dailyLimitSeconds > 0
      ? Math.min(
          100,
          Math.round((status.usedTodaySeconds / status.dailyLimitSeconds) * 100)
        )
      : 100;

  const limitReached = status.dailyRemainingSeconds <= 0;

  async function handleSaveLimits(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/leisure/settings", {
        method: "PUT",
        json: {
          sessionMinutes: Number(sessionMinutes),
          dailyMinutes: Number(dailyMinutes),
        },
      });
      const refreshed = await apiFetch<LeisureStatusPayload>(
        "/api/leisure/status"
      );
      setStatus(refreshed);
      setSessionMinutes(String(refreshed.settings.sessionMinutes));
      setDailyMinutes(String(refreshed.settings.dailyMinutes));
      toast.success("Break limits updated.");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not update break limits."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {status.focusActive && (
        <Card className="border-saffron/50 bg-saffron-soft">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2.5">
              <Timer className="h-5 w-5 text-saffron-text" />
              <span>
                You currently have an active Focus session running. Complete or
                pause your focus block before starting a game!
              </span>
            </div>
            <Button size="sm" variant="secondary" asChild>
              <Link href="/focus">Return to Focus Timer</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Daily Budget Meter */}
      <Card>
        <CardContent className="p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Coffee className="h-5 w-5 text-teal" />
              <span className="font-serif text-lg font-semibold text-ink">
                Today&apos;s Break Allowance
              </span>
            </div>
            <Badge variant={limitReached ? "saffron" : "teal"}>
              {formatMinutes(status.dailyRemainingSeconds / 60)} remaining today
            </Badge>
          </div>

          <AnimatedProgressBar
            value={usedPct}
            barClassName={limitReached ? "bg-saffron" : "bg-teal"}
            label="Break time used today"
          />

          <div className="flex flex-wrap justify-between text-xs text-muted">
            <span>
              Used {formatMinutes(status.usedTodaySeconds / 60)} of{" "}
              {status.settings.dailyMinutes}m daily limit
            </span>
            <span>
              Max {status.settings.sessionMinutes}m per break session
            </span>
          </div>

          {limitReached && (
            <div className="rounded-xl border border-saffron/40 bg-saffron-soft/60 p-3.5 text-xs space-y-2 mt-2">
              <div className="flex items-center gap-2 font-semibold text-ink">
                <AlertTriangle className="h-4 w-4 text-saffron-text" />
                <span>Daily break limit reached — ready to jump back in?</span>
              </div>
              {status.nextTask ? (
                <Link
                  href={status.nextTask.actionUrl}
                  className="inline-flex items-center gap-1 font-semibold text-teal hover:underline"
                >
                  Next up: {status.nextTask.title}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1 font-semibold text-teal hover:underline"
                >
                  Return to your dashboard
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Activities Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {status.activities.map((act) => (
          <Card key={act.id} className="flex flex-col justify-between">
            <CardContent className="p-5 space-y-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-soft">
                <GameIcon kind={act.kind} />
              </div>
              <div>
                <h2 className="font-serif text-lg font-semibold text-ink">
                  {act.name}
                </h2>
                <p className="text-xs text-muted mt-1 leading-relaxed">
                  {act.description}
                </p>
              </div>
              <div>
                {limitReached || status.focusActive ? (
                  <Button variant="secondary" size="sm" disabled className="w-full">
                    {status.focusActive ? "Focus session active" : "Daily limit reached"}
                  </Button>
                ) : (
                  <Button size="sm" asChild className="w-full">
                    <Link href={`/break/${act.slug}`}>
                      Start break activity
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Configurable Limits */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Configure Your Break Limits
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSaveLimits}
            className="flex flex-col sm:flex-row sm:items-end gap-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="ls-session" className="text-xs">
                Per-session limit (1–{status.settings.maxSessionMinutes} min)
              </Label>
              <Input
                id="ls-session"
                type="number"
                min={1}
                max={status.settings.maxSessionMinutes}
                value={sessionMinutes}
                onChange={(e) => setSessionMinutes(e.target.value)}
                className="w-40"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ls-daily" className="text-xs">
                Daily limit (1–{status.settings.maxDailyMinutes} min)
              </Label>
              <Input
                id="ls-daily"
                type="number"
                min={1}
                max={status.settings.maxDailyMinutes}
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(e.target.value)}
                className="w-40"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm" loading={saving}>
              Save limits
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
