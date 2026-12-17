"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Plus,
  Sparkles,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedProgressBar } from "@/components/ui/animated-progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface RecItem {
  id: string;
  type: string;
  title: string;
  reason: string;
  actionUrl: string;
}

export function RecommendationsWidget({
  initialRecommendations,
}: {
  initialRecommendations: RecItem[];
}) {
  const [recs, setRecs] = useState(initialRecommendations);

  async function handleDismiss(id: string) {
    setRecs((prev) => prev.filter((r) => r.id !== id));
    try {
      await apiFetch(`/api/recommendations/${id}`, {
        method: "PATCH",
        json: { status: "DISMISSED" },
      });
    } catch {
      toast.error("Could not dismiss recommendation.");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-4.5 w-4.5 text-teal" />
          Recommended Next Steps
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {recs.length === 0 ? (
          <div className="text-sm text-muted space-y-2">
            <p>
              You&apos;re all caught up! Complete a lesson or quiz to receive new
              adaptive suggestions.
            </p>
            <Button variant="secondary" size="sm" asChild>
              <Link href="/courses">
                <Compass className="h-3.5 w-3.5" />
                Explore courses
              </Link>
            </Button>
          </div>
        ) : (
          recs.slice(0, 5).map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-border bg-paper/60 p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold text-sm text-ink">{r.title}</div>
                <button
                  type="button"
                  aria-label="Dismiss recommendation"
                  onClick={() => handleDismiss(r.id)}
                  className="text-muted hover:text-ink p-0.5 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="text-xs text-muted leading-relaxed">{r.reason}</p>
              <Link
                href={r.actionUrl}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
              >
                Open
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

interface GoalItem {
  id: string;
  title: string;
  type: string;
  targetValue: number;
  currentValue: number;
  progressPct: number;
  completedAt: string | null;
}

export function GoalsWidget({ initialGoals }: { initialGoals: GoalItem[] }) {
  const router = useRouter();
  const [goals, setGoals] = useState(initialGoals);
  const [adding, setAdding] = useState(false);
  const [type, setType] = useState<
    "LESSONS_PER_WEEK" | "FOCUS_MINUTES_PER_WEEK" | "CUSTOM"
  >("LESSONS_PER_WEEK");
  const [title, setTitle] = useState("Complete 4 lessons this week");
  const [targetValue, setTargetValue] = useState("4");
  const [saving, setSaving] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/goals", {
        method: "POST",
        json: {
          type,
          title,
          targetValue: Number(targetValue) || 1,
        },
      });
      toast.success("Learning goal added!");
      setAdding(false);
      const refreshed = await apiFetch<{ goals: GoalItem[] }>("/api/goals");
      setGoals(refreshed.goals);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Could not add goal."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleCustom(g: GoalItem) {
    try {
      await apiFetch(`/api/goals/${g.id}`, {
        method: "PATCH",
        json: { completed: !g.completedAt },
      });
      const refreshed = await apiFetch<{ goals: GoalItem[] }>("/api/goals");
      setGoals(refreshed.goals);
    } catch {
      toast.error("Could not update goal.");
    }
  }

  async function handleDelete(id: string) {
    setGoals((prev) => prev.filter((g) => g.id !== id));
    try {
      await apiFetch(`/api/goals/${id}`, { method: "DELETE" });
    } catch {
      toast.error("Could not delete goal.");
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-base">
          <Target className="h-4 w-4 text-teal" />
          Goals &amp; Milestones
        </CardTitle>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setAdding((v) => !v)}
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {adding && (
          <form
            onSubmit={handleCreate}
            className="rounded-xl border border-border bg-paper-warm/70 p-3 space-y-2.5"
          >
            <div className="space-y-1">
              <Label className="text-xs">Goal metric</Label>
              <Select
                value={type}
                onValueChange={(v) => {
                  const next = v as typeof type;
                  setType(next);
                  if (next === "LESSONS_PER_WEEK") {
                    setTitle("Complete 4 lessons this week");
                    setTargetValue("4");
                  } else if (next === "FOCUS_MINUTES_PER_WEEK") {
                    setTitle("Focus for 120 minutes this week");
                    setTargetValue("120");
                  } else {
                    setTitle("Finish revision notes");
                    setTargetValue("1");
                  }
                }}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LESSONS_PER_WEEK">
                    Lessons per week
                  </SelectItem>
                  <SelectItem value="FOCUS_MINUTES_PER_WEEK">
                    Focus minutes per week
                  </SelectItem>
                  <SelectItem value="CUSTOM">Custom milestone</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-8 text-xs"
                required
              />
            </div>
            {type !== "CUSTOM" && (
              <div className="space-y-1">
                <Label className="text-xs">Target</Label>
                <Input
                  type="number"
                  min={1}
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  className="h-8 text-xs"
                  required
                />
              </div>
            )}
            <Button type="submit" size="sm" loading={saving} className="w-full">
              Save goal
            </Button>
          </form>
        )}

        {goals.length === 0 ? (
          <p className="text-xs text-muted leading-relaxed">
            Set a weekly lesson or focus target above to track your milestones.
          </p>
        ) : (
          goals.map((g) => (
            <div
              key={g.id}
              className="rounded-xl border border-border p-3 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-ink">{g.title}</span>
                <div className="flex items-center gap-1">
                  {g.type === "CUSTOM" && (
                    <button
                      type="button"
                      aria-label="Toggle goal complete"
                      onClick={() => handleToggleCustom(g)}
                      className="text-teal hover:text-ink cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Delete goal"
                    onClick={() => handleDelete(g.id)}
                    className="text-muted hover:text-danger cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted">
                <span>
                  {g.currentValue} / {g.targetValue}
                </span>
                <span>{g.progressPct}%</span>
              </div>
              <AnimatedProgressBar value={g.progressPct} className="h-2" />
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
