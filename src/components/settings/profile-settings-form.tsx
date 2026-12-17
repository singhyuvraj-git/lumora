"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import {
  COLLEGE_YEARS,
  SCHOOL_BOARDS,
  SCHOOL_GRADES,
} from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ProfileInitial {
  name: string;
  category: "SCHOOL" | "COLLEGE";
  schoolGrade: number | null;
  board: string | null;
  collegeYear: number | null;
  semester: number | null;
  program: string;
  institution: string;
  subjects: string[];
  priorKnowledge: string;
}

export function ProfileSettingsForm({ initial }: { initial: ProfileInitial }) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [category, setCategory] = useState(initial.category);
  const [schoolGrade, setSchoolGrade] = useState(
    String(initial.schoolGrade ?? 10)
  );
  const [board, setBoard] = useState(initial.board ?? "CBSE");
  const [collegeYear, setCollegeYear] = useState(
    String(initial.collegeYear ?? 1)
  );
  const [semester, setSemester] = useState(
    initial.semester ? String(initial.semester) : ""
  );
  const [program, setProgram] = useState(initial.program);
  const [institution, setInstitution] = useState(initial.institution);
  const [subjects, setSubjects] = useState<string[]>(initial.subjects);
  const [newSubject, setNewSubject] = useState("");
  const [priorKnowledge, setPriorKnowledge] = useState(initial.priorKnowledge);
  const [saving, setSaving] = useState(false);

  function addSubject() {
    const clean = newSubject.trim();
    if (!clean || subjects.includes(clean)) return;
    setSubjects((prev) => [...prev, clean]);
    setNewSubject("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (subjects.length === 0) {
      toast.error("Please keep at least one subject.");
      return;
    }
    setSaving(true);
    try {
      await apiFetch("/api/profile", {
        method: "PATCH",
        json: {
          name: name.trim(),
          category,
          schoolGrade: category === "SCHOOL" ? Number(schoolGrade) : null,
          board: category === "SCHOOL" ? board : null,
          collegeYear: category === "COLLEGE" ? Number(collegeYear) : null,
          semester:
            category === "COLLEGE" && semester ? Number(semester) : null,
          program: category === "COLLEGE" ? program.trim() || null : null,
          institution: institution.trim() || null,
          subjects,
          priorKnowledge: priorKnowledge.trim() || null,
        },
      });
      toast.success("Academic profile updated.");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not save profile changes."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Academic Profile</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="sp-name">Name</Label>
              <Input
                id="sp-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sp-cat">Student category</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as "SCHOOL" | "COLLEGE")}
              >
                <SelectTrigger id="sp-cat">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SCHOOL">School</SelectItem>
                  <SelectItem value="COLLEGE">College</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {category === "SCHOOL" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="sp-grade">Class / Grade</Label>
                <Select value={schoolGrade} onValueChange={setSchoolGrade}>
                  <SelectTrigger id="sp-grade">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SCHOOL_GRADES.map((g) => (
                      <SelectItem key={g} value={String(g)}>
                        Class {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-board">Board</Label>
                <Select value={board} onValueChange={setBoard}>
                  <SelectTrigger id="sp-board">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SCHOOL_BOARDS.map((b) => (
                      <SelectItem key={b} value={b}>
                        {b}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="sp-year">Year</Label>
                <Select value={collegeYear} onValueChange={setCollegeYear}>
                  <SelectTrigger id="sp-year">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COLLEGE_YEARS.map((y) => (
                      <SelectItem key={y} value={String(y)}>
                        Year {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-sem">Semester</Label>
                <Input
                  id="sp-sem"
                  type="number"
                  min={1}
                  max={10}
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-prog">Program</Label>
                <Input
                  id="sp-prog"
                  value={program}
                  onChange={(e) => setProgram(e.target.value)}
                  placeholder="e.g., B.Tech CS"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="sp-inst">School / University (optional)</Label>
            <Input
              id="sp-inst"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Subjects</Label>
            <div className="flex flex-wrap gap-2">
              {subjects.map((sub) => (
                <span
                  key={sub}
                  className="inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-3 py-1 text-xs font-medium text-teal"
                >
                  {sub}
                  <button
                    type="button"
                    aria-label={`Remove ${sub}`}
                    onClick={() =>
                      setSubjects((prev) => prev.filter((s) => s !== sub))
                    }
                    className="hover:text-ink cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Add subject..."
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSubject();
                  }
                }}
              />
              <Button type="button" variant="secondary" onClick={addSubject}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sp-prior">Prior knowledge notes (optional)</Label>
            <Textarea
              id="sp-prior"
              placeholder="e.g., Comfortable with loops and arrays, new to recursion"
              value={priorKnowledge}
              onChange={(e) => setPriorKnowledge(e.target.value)}
            />
          </div>

          <Button type="submit" loading={saving}>
            Save profile
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
