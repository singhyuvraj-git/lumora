"use client";

import { useState } from "react";
import { toast } from "sonner";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AdminCourseRow {
  id: string;
  title: string;
  levelLabel: string;
  categoryName: string;
  published: boolean;
  enrollments: number;
  topics: number;
}

export function AdminPanelClient({
  initialCourses,
  initialLeisure,
}: {
  initialCourses: AdminCourseRow[];
  initialLeisure: {
    schoolSessionMin: number;
    schoolDailyMin: number;
    collegeSessionMin: number;
    collegeDailyMin: number;
  };
}) {
  const [courses, setCourses] = useState(initialCourses);
  const [leisure, setLeisure] = useState(initialLeisure);
  const [savingLeisure, setSavingLeisure] = useState(false);

  async function togglePublished(courseId: string, nextVal: boolean) {
    setCourses((prev) =>
      prev.map((c) => (c.id === courseId ? { ...c, published: nextVal } : c))
    );
    try {
      await apiFetch(`/api/admin/courses/${courseId}`, {
        method: "PATCH",
        json: { published: nextVal },
      });
      toast.success(nextVal ? "Course published." : "Course unpublished.");
    } catch {
      toast.error("Could not update course publish state.");
    }
  }

  async function handleSaveLeisure(e: React.FormEvent) {
    e.preventDefault();
    setSavingLeisure(true);
    try {
      await apiFetch("/api/admin/settings/leisure", {
        method: "PUT",
        json: leisure,
      });
      toast.success("Default Break Zone limits updated.");
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not save Break Zone defaults."
      );
    } finally {
      setSavingLeisure(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Course Catalogue Visibility</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {courses.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3.5"
            >
              <div>
                <div className="font-semibold text-sm text-ink">{c.title}</div>
                <div className="text-xs text-muted">
                  {c.levelLabel} · {c.categoryName} · {c.topics} topics ·{" "}
                  {c.enrollments} enrolled
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={c.published ? "success" : "muted"}>
                  {c.published ? "Published" : "Hidden"}
                </Badge>
                <Switch
                  aria-label={`Publish ${c.title}`}
                  checked={c.published}
                  onCheckedChange={(v) => togglePublished(c.id, v)}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Default Break Zone Limits (New Accounts)</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveLeisure} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <Label className="text-xs">School session (min)</Label>
                <Input
                  type="number"
                  min={1}
                  max={15}
                  value={leisure.schoolSessionMin}
                  onChange={(e) =>
                    setLeisure({
                      ...leisure,
                      schoolSessionMin: Number(e.target.value),
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">School daily (min)</Label>
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={leisure.schoolDailyMin}
                  onChange={(e) =>
                    setLeisure({
                      ...leisure,
                      schoolDailyMin: Number(e.target.value),
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">College session (min)</Label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={leisure.collegeSessionMin}
                  onChange={(e) =>
                    setLeisure({
                      ...leisure,
                      collegeSessionMin: Number(e.target.value),
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">College daily (min)</Label>
                <Input
                  type="number"
                  min={1}
                  max={45}
                  value={leisure.collegeDailyMin}
                  onChange={(e) =>
                    setLeisure({
                      ...leisure,
                      collegeDailyMin: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>
            <Button type="submit" size="sm" loading={savingLeisure}>
              Save default limits
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
