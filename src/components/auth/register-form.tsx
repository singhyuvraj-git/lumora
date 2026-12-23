"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Backpack,
  Check,
  GraduationCap,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import {
  COLLEGE_YEARS,
  MATERIAL_FORMAT_OPTIONS,
  OBJECTIVE_OPTIONS,
  SCHOOL_BOARDS,
  SCHOOL_GRADES,
  SUBJECT_SUGGESTIONS_COLLEGE,
  SUBJECT_SUGGESTIONS_SCHOOL,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label, FieldError } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";

interface RegisterFormProps {
  nextUrl: string;
  initialEmail?: string;
}

function getPasswordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Za-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (pw.length >= 12 || /[^A-Za-z0-9]/.test(pw)) score++;
  return score; // 0..4
}

export function RegisterForm({
  nextUrl,
  initialEmail = "",
}: RegisterFormProps) {
  const reduced = useReducedMotion();
  const [hydrated, setHydrated] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    setHydrated(true);
  }, []);

  // Step 1
  const [name, setName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");

  // Step 2
  const [category, setCategory] = useState<"SCHOOL" | "COLLEGE">("SCHOOL");
  const [schoolGrade, setSchoolGrade] = useState<string>("10");
  const [board, setBoard] = useState<string>("CBSE");
  const [collegeYear, setCollegeYear] = useState<string>("2");
  const [semester, setSemester] = useState<string>("");
  const [program, setProgram] = useState("");
  const [institution, setInstitution] = useState("");

  // Step 3
  const [subjects, setSubjects] = useState<string[]>(["Mathematics"]);
  const [customSubject, setCustomSubject] = useState("");
  const [objective, setObjective] = useState<
    "IMPROVE_GRADES" | "EXAM_PREP" | "COMPETITIVE_EXAM" | "EXPLORE" | "SKILL_BUILDING"
  >("IMPROVE_GRADES");
  const [preferredFormats, setPreferredFormats] = useState<string[]>([
    "DETAILED_NOTES",
    "QUIZ",
  ]);
  const [guardianConsent, setGuardianConsent] = useState(false);

  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<{
    code?: string;
    message: string;
    fieldErrors?: Record<string, string>;
  } | null>(null);
  const [localError, setLocalError] = useState<Record<string, string>>({});

  const strength = getPasswordStrength(password);
  const strengthLabels = ["Too short", "Weak", "Fair", "Good", "Strong"];

  const suggestedSubjects =
    category === "SCHOOL"
      ? SUBJECT_SUGGESTIONS_SCHOOL
      : SUBJECT_SUGGESTIONS_COLLEGE;

  function toggleSubject(sub: string) {
    setSubjects((prev) =>
      prev.includes(sub) ? prev.filter((s) => s !== sub) : [...prev, sub]
    );
  }

  function addCustomSubject() {
    const clean = customSubject.trim();
    if (!clean) return;
    if (!subjects.includes(clean)) {
      setSubjects((prev) => [...prev, clean]);
    }
    setCustomSubject("");
  }

  function toggleFormat(fmt: string) {
    setPreferredFormats((prev) =>
      prev.includes(fmt) ? prev.filter((f) => f !== fmt) : [...prev, fmt]
    );
  }

  function validateStep1() {
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Please enter at least 2 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Please enter a valid email address.";
    }
    if (password.length < 8) {
      errs.password = "Password must be at least 8 characters.";
    } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      errs.password = "Include at least one letter and one digit.";
    }
    setLocalError(errs);
    return Object.keys(errs).length === 0;
  }

  function validateStep2() {
    const errs: Record<string, string> = {};
    if (category === "SCHOOL") {
      if (!schoolGrade) errs.schoolGrade = "Please select your class / grade.";
      if (!board) errs.board = "Please select your school board.";
    } else {
      if (!collegeYear) errs.collegeYear = "Please select your college year.";
    }
    setLocalError(errs);
    return Object.keys(errs).length === 0;
  }

  function handleNextStep() {
    setServerError(null);
    if (step === 1 && validateStep1()) setStep(2);
    else if (step === 2 && validateStep2()) {
      // Set sensible default subjects when switching to college if still only default
      if (
        category === "COLLEGE" &&
        subjects.length === 1 &&
        subjects[0] === "Mathematics"
      ) {
        setSubjects(["Data Structures & Algorithms"]);
      }
      setStep(3);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    const errs: Record<string, string> = {};
    if (subjects.length === 0) {
      errs.subjects = "Please select or add at least one subject.";
    }
    if (category === "SCHOOL" && !guardianConsent) {
      errs.guardianConsent =
        "Please confirm a parent or guardian knows and agrees.";
    }
    setLocalError(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    try {
      await apiFetch("/api/auth/register", {
        method: "POST",
        json: {
          name: name.trim(),
          email: email.trim(),
          password,
          category,
          schoolGrade: category === "SCHOOL" ? Number(schoolGrade) : null,
          board: category === "SCHOOL" ? board : null,
          collegeYear: category === "COLLEGE" ? Number(collegeYear) : null,
          semester:
            category === "COLLEGE" && semester ? Number(semester) : null,
          program:
            category === "COLLEGE" && program.trim() ? program.trim() : null,
          institution: institution.trim() || null,
          subjects,
          objective,
          preferredFormats,
          guardianConsent: category === "SCHOOL" ? guardianConsent : undefined,
          timezone:
            Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
        },
      });
      window.location.assign(nextUrl);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError({
          code: err.code,
          message: err.message,
          fieldErrors: err.fieldErrors,
        });
        // Jump back to step 1 if email/password/name had a server error
        if (
          err.fieldErrors?.email ||
          err.fieldErrors?.password ||
          err.fieldErrors?.name ||
          err.code === "EMAIL_EXISTS"
        ) {
          setStep(1);
        }
      } else {
        setServerError({
          message: "Unable to create your account right now. Please try again.",
        });
      }
      setLoading(false);
    }
  }

  const fieldErrors = { ...localError, ...(serverError?.fieldErrors ?? {}) };
  const loginHref = `/login?next=${encodeURIComponent(nextUrl)}${
    email.trim() ? `&email=${encodeURIComponent(email.trim())}` : ""
  }`;

  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-teal">
            Step {step} of 3
          </span>
          <div className="flex gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={cn(
                  "h-1.5 w-7 rounded-full transition-colors",
                  step >= n ? "bg-teal" : "bg-border"
                )}
              />
            ))}
          </div>
        </div>
        <h1 className="font-serif text-2xl font-semibold leading-snug tracking-tight text-ink pt-1">
          {step === 1 && "Create your free Lumora account"}
          {step === 2 && "Tell us where you are studying"}
          {step === 3 && "Personalise your learning"}
        </h1>
        <CardDescription>
          {step === 1 &&
            "Everything on Lumora is free for school and college students."}
          {step === 2 &&
            "Your AI tutor uses your grade or college year to match explanations to your syllabus."}
          {step === 3 &&
            "Choose your interests and goals. You can adjust everything anytime."}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-3 text-sm text-ink space-y-1.5"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-danger shrink-0 mt-0.5" />
              <p className="font-medium">{serverError.message}</p>
            </div>
            {serverError.code === "EMAIL_EXISTS" && (
              <p className="pl-6 text-xs">
                <Link
                  href={loginHref}
                  className="font-semibold text-teal hover:underline"
                >
                  Log in with this email instead →
                </Link>
              </p>
            )}
          </div>
        )}

        <form
          method="post"
          data-hydrated={hydrated ? "true" : "false"}
          onSubmit={handleSubmit}
          noValidate
        >
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={reduced ? undefined : { opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? undefined : { opacity: 0, x: -10 }}
                transition={{ duration: 0.16 }}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="reg-name">
                    First name or nickname{" "}
                    <span className="text-xs font-normal text-muted">
                      (school students don&apos;t need a full surname)
                    </span>
                  </Label>
                  <Input
                    id="reg-name"
                    name="name"
                    autoComplete="name"
                    placeholder="e.g., Aarav"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    error={Boolean(fieldErrors.name)}
                  />
                  <FieldError message={fieldErrors.name} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-email">Email</Label>
                  <Input
                    id="reg-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={Boolean(fieldErrors.email)}
                  />
                  <FieldError message={fieldErrors.email} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-password">Password</Label>
                  <Input
                    id="reg-password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters with a letter & number"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={Boolean(fieldErrors.password)}
                  />
                  <div className="flex items-center gap-2 pt-1">
                    <div className="flex flex-1 gap-1">
                      {[1, 2, 3, 4].map((bar) => (
                        <div
                          key={bar}
                          className={cn(
                            "h-1.5 flex-1 rounded-full transition-colors",
                            strength >= bar
                              ? strength >= 3
                                ? "bg-success"
                                : "bg-saffron"
                              : "bg-border"
                          )}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-medium text-muted">
                      {password ? strengthLabels[strength] : "Strength"}
                    </span>
                  </div>
                  <FieldError message={fieldErrors.password} />
                </div>

                <Button
                  type="button"
                  className="w-full"
                  onClick={handleNextStep}
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={reduced ? undefined : { opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? undefined : { opacity: 0, x: -10 }}
                transition={{ duration: 0.16 }}
                className="space-y-5"
              >
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCategory("SCHOOL")}
                    className={cn(
                      "flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all cursor-pointer",
                      category === "SCHOOL"
                        ? "border-teal bg-teal-soft/70 ring-1 ring-teal"
                        : "border-border bg-surface hover:bg-paper-warm"
                    )}
                  >
                    <Backpack
                      className={cn(
                        "h-6 w-6",
                        category === "SCHOOL" ? "text-teal" : "text-muted"
                      )}
                    />
                    <div>
                      <div className="font-semibold text-sm text-ink">
                        School Student
                      </div>
                      <div className="text-xs text-muted">Classes 6 to 12</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCategory("COLLEGE")}
                    className={cn(
                      "flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all cursor-pointer",
                      category === "COLLEGE"
                        ? "border-teal bg-teal-soft/70 ring-1 ring-teal"
                        : "border-border bg-surface hover:bg-paper-warm"
                    )}
                  >
                    <GraduationCap
                      className={cn(
                        "h-6 w-6",
                        category === "COLLEGE" ? "text-teal" : "text-muted"
                      )}
                    />
                    <div>
                      <div className="font-semibold text-sm text-ink">
                        College Student
                      </div>
                      <div className="text-xs text-muted">
                        UG / Diploma / PG
                      </div>
                    </div>
                  </button>
                </div>

                {category === "SCHOOL" ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-grade">Class / Grade</Label>
                      <Select value={schoolGrade} onValueChange={setSchoolGrade}>
                        <SelectTrigger id="reg-grade">
                          <SelectValue placeholder="Select class" />
                        </SelectTrigger>
                        <SelectContent>
                          {SCHOOL_GRADES.map((g) => (
                            <SelectItem key={g} value={String(g)}>
                              Class {g}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FieldError message={fieldErrors.schoolGrade} />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="reg-board">Board</Label>
                      <Select value={board} onValueChange={setBoard}>
                        <SelectTrigger id="reg-board">
                          <SelectValue placeholder="Select board" />
                        </SelectTrigger>
                        <SelectContent>
                          {SCHOOL_BOARDS.map((b) => (
                            <SelectItem key={b} value={b}>
                              {b}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FieldError message={fieldErrors.board} />
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-year">Year</Label>
                      <Select value={collegeYear} onValueChange={setCollegeYear}>
                        <SelectTrigger id="reg-year">
                          <SelectValue placeholder="Select year" />
                        </SelectTrigger>
                        <SelectContent>
                          {COLLEGE_YEARS.map((y) => (
                            <SelectItem key={y} value={String(y)}>
                              Year {y}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FieldError message={fieldErrors.collegeYear} />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="reg-sem">Semester (optional)</Label>
                      <Select value={semester} onValueChange={setSemester}>
                        <SelectTrigger id="reg-sem">
                          <SelectValue placeholder="Any semester" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 10 }, (_, i) => i + 1).map((s) => (
                            <SelectItem key={s} value={String(s)}>
                              Semester {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="reg-program">Degree / Program (optional)</Label>
                      <Input
                        id="reg-program"
                        placeholder="e.g., B.Tech Computer Science, B.Sc Physics"
                        value={program}
                        onChange={(e) => setProgram(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="reg-institution">
                    School / University (optional, kept private)
                  </Label>
                  <Input
                    id="reg-institution"
                    placeholder="Optional"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                  />
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setStep(1)}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button
                    type="button"
                    className="flex-1"
                    onClick={handleNextStep}
                  >
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={reduced ? undefined : { opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? undefined : { opacity: 0, x: -10 }}
                transition={{ duration: 0.16 }}
                className="space-y-5"
              >
                <div className="space-y-2">
                  <Label>Subjects of interest</Label>
                  <div className="flex flex-wrap gap-2">
                    {suggestedSubjects.map((sub) => {
                      const active = subjects.includes(sub);
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => toggleSubject(sub)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer",
                            active
                              ? "border-teal bg-teal text-teal-fg"
                              : "border-border bg-surface text-ink hover:bg-paper-warm"
                          )}
                        >
                          {active && <Check className="h-3 w-3" />}
                          {sub}
                        </button>
                      );
                    })}
                    {subjects
                      .filter((s) => !(suggestedSubjects as readonly string[]).includes(s))
                      .map((sub) => (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => toggleSubject(sub)}
                          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium border border-teal bg-teal text-teal-fg cursor-pointer"
                        >
                          <Check className="h-3 w-3" />
                          {sub}
                        </button>
                      ))}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Input
                      placeholder="Add another subject..."
                      value={customSubject}
                      onChange={(e) => setCustomSubject(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addCustomSubject();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={addCustomSubject}
                    >
                      <Plus className="h-4 w-4" />
                      Add
                    </Button>
                  </div>
                  <FieldError message={fieldErrors.subjects} />
                </div>

                <div className="space-y-2">
                  <Label>Primary learning goal</Label>
                  <div className="grid gap-2">
                    {OBJECTIVE_OPTIONS.map((opt) => (
                      <label
                        key={opt.value}
                        className={cn(
                          "flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors",
                          objective === opt.value
                            ? "border-teal bg-teal-soft/50"
                            : "border-border bg-surface hover:bg-paper-warm"
                        )}
                      >
                        <input
                          type="radio"
                          name="objective"
                          value={opt.value}
                          checked={objective === opt.value}
                          onChange={() => setObjective(opt.value)}
                          className="mt-1 accent-teal"
                        />
                        <div>
                          <div className="text-sm font-medium text-ink">
                            {opt.label}
                          </div>
                          <div className="text-xs text-muted">
                            {opt.description}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Preferred study formats (optional)</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {MATERIAL_FORMAT_OPTIONS.slice(0, 8).map((fmt) => {
                      const active = preferredFormats.includes(fmt.value);
                      return (
                        <button
                          key={fmt.value}
                          type="button"
                          onClick={() => toggleFormat(fmt.value)}
                          className={cn(
                            "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                            active
                              ? "border-teal bg-teal-soft text-teal"
                              : "border-border bg-surface text-muted hover:text-ink"
                          )}
                        >
                          {fmt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {category === "SCHOOL" && (
                  <div className="rounded-xl border border-teal/30 bg-teal-soft/50 p-3.5 space-y-2">
                    <div className="flex items-start gap-2.5">
                      <Checkbox
                        id="reg-guardian"
                        checked={guardianConsent}
                        onCheckedChange={(v) => setGuardianConsent(v === true)}
                        className="mt-0.5"
                      />
                      <label
                        htmlFor="reg-guardian"
                        className="text-xs text-ink leading-relaxed cursor-pointer"
                      >
                        <strong>A parent or guardian knows I&apos;m using Lumora and agrees.</strong>{" "}
                        <span className="text-muted">
                          (Required for school learners. See our{" "}
                          <Link href="/privacy" className="text-teal underline">
                            Privacy Notice
                          </Link>
                          .)
                        </span>
                      </label>
                    </div>
                    <FieldError message={fieldErrors.guardianConsent} />
                  </div>
                )}

                <div className="flex items-center gap-2 text-xs text-muted">
                  <ShieldCheck className="h-4 w-4 text-teal shrink-0" />
                  <span>No ads, no paid tiers, no public profile.</span>
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setStep(2)}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button type="submit" className="flex-1" loading={loading}>
                    Create free account
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        <p className="text-center text-sm text-muted pt-1">
          Already have an account?{" "}
          <Link href={loginHref} className="font-semibold text-teal hover:underline">
            Log in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
