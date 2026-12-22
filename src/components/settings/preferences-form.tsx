"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Monitor, Moon, Sun } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { MATERIAL_FORMAT_OPTIONS, OBJECTIVE_OPTIONS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import {
  useTheme,
  type ThemePreference,
} from "@/components/providers/theme-provider";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function PreferencesForm({
  initial,
}: {
  initial: {
    learningMode: "EXAM" | "EXPLORATION";
    objective: string;
    preferredFormats: string[];
  };
}) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [learningMode, setLearningMode] = useState(initial.learningMode);
  const [objective, setObjective] = useState(initial.objective);
  const [preferredFormats, setPreferredFormats] = useState<string[]>(
    initial.preferredFormats
  );
  const [saving, setSaving] = useState(false);

  function toggleFormat(v: string) {
    setPreferredFormats((prev) =>
      prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/profile", {
        method: "PATCH",
        json: { learningMode, objective, preferredFormats },
      });
      toast.success("Study preferences saved.");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Could not save preferences."
      );
    } finally {
      setSaving(false);
    }
  }

  const THEME_OPTIONS: {
    value: ThemePreference;
    label: string;
    description: string;
    icon: typeof Sun;
  }[] = [
    {
      value: "light",
      label: "Light",
      description: "Warm paper editorial theme",
      icon: Sun,
    },
    {
      value: "dark",
      label: "Dark",
      description: "Low-glare slate theme for night study",
      icon: Moon,
    },
    {
      value: "system",
      label: "System",
      description: "Follow your device preference",
      icon: Monitor,
    },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3">
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme(opt.value)}
                  className={cn(
                    "rounded-xl border p-4 text-left transition-all cursor-pointer",
                    active
                      ? "border-teal bg-teal-soft/60 ring-1 ring-teal"
                      : "border-border hover:bg-paper-warm"
                  )}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-ink">
                    <Icon className="h-4 w-4 text-teal" />
                    {opt.label}
                  </div>
                  <p className="text-xs text-muted mt-1 leading-relaxed">
                    {opt.description}
                  </p>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted mt-3">
            Saved immediately on this browser.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Learning Mode &amp; Formats</CardTitle>
        </CardHeader>
        <CardContent>
        <form onSubmit={handleSave} className="space-y-6">
          <div className="space-y-2">
            <Label>Learning mode</Label>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setLearningMode("EXAM")}
                className={cn(
                  "rounded-xl border p-4 text-left transition-all cursor-pointer",
                  learningMode === "EXAM"
                    ? "border-teal bg-teal-soft/60 ring-1 ring-teal"
                    : "border-border hover:bg-paper-warm"
                )}
              >
                <div className="font-semibold text-sm text-ink">
                  Exam &amp; Grade-Focused Mode
                </div>
                <p className="text-xs text-muted mt-1 leading-relaxed">
                  Follows your syllabus strictly, marks what to memorise vs
                  understand, and stays exam-relevant.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setLearningMode("EXPLORATION")}
                className={cn(
                  "rounded-xl border p-4 text-left transition-all cursor-pointer",
                  learningMode === "EXPLORATION"
                    ? "border-saffron bg-saffron-soft/70 ring-1 ring-saffron"
                    : "border-border hover:bg-paper-warm"
                )}
              >
                <div className="font-semibold text-sm text-ink">
                  Exploration &amp; Conceptual Mode
                </div>
                <p className="text-xs text-muted mt-1 leading-relaxed">
                  Goes deeper into intuition, real-world connections, and
                  progressive advanced topics.
                </p>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Primary learning objective</Label>
            <div className="grid gap-2">
              {OBJECTIVE_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3 cursor-pointer",
                    objective === opt.value
                      ? "border-teal bg-teal-soft/40"
                      : "border-border hover:bg-paper-warm"
                  )}
                >
                  <input
                    type="radio"
                    name="pref-obj"
                    checked={objective === opt.value}
                    onChange={() => setObjective(opt.value)}
                    className="mt-1 accent-teal"
                  />
                  <div>
                    <div className="text-sm font-medium">{opt.label}</div>
                    <div className="text-xs text-muted">{opt.description}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Preferred study formats</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {MATERIAL_FORMAT_OPTIONS.map((fmt) => {
                const active = preferredFormats.includes(fmt.value);
                return (
                  <button
                    key={fmt.value}
                    type="button"
                    onClick={() => toggleFormat(fmt.value)}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-colors cursor-pointer",
                      active
                        ? "border-teal bg-teal-soft/50"
                        : "border-border hover:bg-paper-warm"
                    )}
                  >
                    <div className="text-sm font-medium text-ink">{fmt.label}</div>
                    <div className="text-xs text-muted">{fmt.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <Button type="submit" loading={saving}>
            Save preferences
          </Button>
        </form>
      </CardContent>
    </Card>
    </div>
  );
}
