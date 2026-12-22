"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import {
  MATERIAL_FORMAT_OPTIONS,
  MATERIAL_TYPE_LABELS,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AILoadingCard } from "./ai-loading-card";
import { MarkdownContent } from "@/components/learning/markdown-content";

interface ClarifyingQuestion {
  field: string;
  question: string;
  options?: string[];
}

interface UnderstoodModel {
  subject: string;
  topic: string;
  subtopics: string[];
  academicLevel: string;
  syllabusContext: string;
  assumedPriorKnowledge: string;
}

interface GenerationJob {
  type: string;
  status: "queued" | "generating" | "ready" | "failed";
  materialId?: string;
  title?: string;
  error?: string;
}

interface ChatMessage {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
}

export function StudyStudioClient({
  initialTopic,
  initialTab,
  initialMode,
  preferredFormats,
  studentCategory,
  tutorConversations,
}: {
  initialTopic: string;
  initialTab: "generate" | "tutor";
  initialMode: "EXAM" | "EXPLORATION";
  preferredFormats: string[];
  studentCategory: "SCHOOL" | "COLLEGE";
  tutorConversations: { id: string; title: string; updatedAt: string }[];
}) {
  // Tab 1: Intake & Material Generator
  const [query, setQuery] = useState(initialTopic);
  const [analyzing, setAnalyzing] = useState(false);
  const [intakeError, setIntakeError] = useState<string | null>(null);

  const [studyRequestId, setStudyRequestId] = useState<string | null>(null);
  const [understood, setUnderstood] = useState<UnderstoodModel | null>(null);
  const [subtopicsInput, setSubtopicsInput] = useState("");
  const [questions, setQuestions] = useState<ClarifyingQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [scopeNotes, setScopeNotes] = useState("");
  const [prerequisites, setPrerequisites] = useState<string[]>([]);
  const [submittingAnswers, setSubmittingAnswers] = useState(false);

  const [mode, setMode] = useState<"EXAM" | "EXPLORATION">(initialMode);
  const [selectedFormats, setSelectedFormats] =
    useState<string[]>(preferredFormats);
  const [jobs, setJobs] = useState<GenerationJob[]>([]);
  const [isGeneratingBatch, setIsGeneratingBatch] = useState(false);

  // Tab 2: Tutor Chat
  const [activeTutorId, setActiveTutorId] = useState<string | null>(null);
  const [tutorMessages, setTutorMessages] = useState<ChatMessage[]>([]);
  const [tutorInput, setTutorInput] = useState("");
  const [tutorLoading, setTutorLoading] = useState(false);
  const [historyList, setHistoryList] = useState(tutorConversations);

  const examplePrompts =
    studentCategory === "SCHOOL"
      ? [
          "I am in Class 10 CBSE and want to revise Quadratic Equations and the discriminant.",
          "Explain Photosynthesis and stomatal gas exchange for my Class 10 Science exam.",
          "Help me understand Resistors in Series and Parallel with solved numericals.",
        ]
      : [
          "I am studying Data Structures and Algorithms in my second year and want to understand Trees.",
          "Explain BCNF vs 3NF Normalisation in DBMS with functional dependency examples.",
          "Help me revise Conflict Serialisability and Two-Phase Locking for semester exams.",
        ];

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setIntakeError(null);
    setAnalyzing(true);
    setJobs([]);

    try {
      const res = await apiFetch<{
        studyRequest: { id: string };
        fullAnalysis: {
          understood: UnderstoodModel;
          missingInformation: ClarifyingQuestion[];
          prerequisites: string[];
          scopeNotes: string;
          suggestedFormats: string[];
        };
      }>("/api/ai/intake", {
        method: "POST",
        json: { query: query.trim() },
      });

      setStudyRequestId(res.studyRequest.id);
      setUnderstood(res.fullAnalysis.understood);
      setSubtopicsInput(res.fullAnalysis.understood.subtopics.join(", "));
      setQuestions(res.fullAnalysis.missingInformation ?? []);
      setAnswers({});
      setPrerequisites(res.fullAnalysis.prerequisites ?? []);
      setScopeNotes(res.fullAnalysis.scopeNotes ?? "");
      if (res.fullAnalysis.suggestedFormats?.length > 0) {
        setSelectedFormats(res.fullAnalysis.suggestedFormats);
      }
    } catch (err) {
      setIntakeError(
        err instanceof ApiClientError
          ? err.message
          : "Could not analyse your study topic right now."
      );
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleAnswerClarifications(e: React.FormEvent) {
    e.preventDefault();
    if (!studyRequestId) return;
    setSubmittingAnswers(true);
    setIntakeError(null);
    try {
      const res = await apiFetch<{
        fullAnalysis: {
          understood: UnderstoodModel;
          prerequisites: string[];
          scopeNotes: string;
          suggestedFormats: string[];
        } | null;
      }>(`/api/ai/intake/${studyRequestId}/answers`, {
        method: "POST",
        json: { answers },
      });

      if (res.fullAnalysis) {
        setUnderstood(res.fullAnalysis.understood);
        setSubtopicsInput(res.fullAnalysis.understood.subtopics.join(", "));
        setPrerequisites(res.fullAnalysis.prerequisites ?? []);
        setScopeNotes(res.fullAnalysis.scopeNotes ?? "");
      }
      setQuestions([]);
      toast.success("Scope refined! Choose your formats below.");
    } catch (err) {
      setIntakeError(
        err instanceof ApiClientError
          ? err.message
          : "Could not submit your answers."
      );
    } finally {
      setSubmittingAnswers(false);
    }
  }

  function toggleFormat(fmt: string) {
    setSelectedFormats((prev) =>
      prev.includes(fmt) ? prev.filter((f) => f !== fmt) : [...prev, fmt]
    );
  }

  async function runSingleFormatJob(type: string, currentUnderstood: UnderstoodModel) {
    setJobs((prev) =>
      prev.map((j) =>
        j.type === type ? { ...j, status: "generating", error: undefined } : j
      )
    );

    try {
      const res = await apiFetch<{
        material: { id: string; title: string };
      }>("/api/materials", {
        method: "POST",
        json: {
          type,
          studyRequestId,
          mode,
          understoodOverride: {
            subject: currentUnderstood.subject,
            topic: currentUnderstood.topic,
            subtopics: subtopicsInput
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            syllabusContext: currentUnderstood.syllabusContext,
          },
        },
      });

      setJobs((prev) =>
        prev.map((j) =>
          j.type === type
            ? {
                ...j,
                status: "ready",
                materialId: res.material.id,
                title: res.material.title,
              }
            : j
        )
      );
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Failed to generate this format.";
      setJobs((prev) =>
        prev.map((j) =>
          j.type === type ? { ...j, status: "failed", error: msg } : j
        )
      );
    }
  }

  async function handleGenerateBatch() {
    if (!studyRequestId || !understood) return;
    if (selectedFormats.length === 0) {
      toast.error("Select at least one study format to generate.");
      return;
    }

    const initialJobs: GenerationJob[] = selectedFormats.map((type) => ({
      type,
      status: "queued",
    }));
    setJobs(initialJobs);
    setIsGeneratingBatch(true);

    for (const fmt of selectedFormats) {
      await runSingleFormatJob(fmt, understood);
    }

    setIsGeneratingBatch(false);
    toast.success("Finished generating your study materials!");
  }

  async function loadTutorConversation(id: string) {
    setTutorLoading(true);
    try {
      const res = await apiFetch<{
        conversation: { id: string; messages: ChatMessage[] };
      }>(`/api/ai/conversations/${id}`);
      setActiveTutorId(res.conversation.id);
      setTutorMessages(res.conversation.messages);
    } catch {
      toast.error("Could not load conversation.");
    } finally {
      setTutorLoading(false);
    }
  }

  async function handleSendTutorMessage(e: React.FormEvent) {
    e.preventDefault();
    const msg = tutorInput.trim();
    if (!msg || tutorLoading) return;
    setTutorInput("");
    setTutorLoading(true);

    const optimistic: ChatMessage = {
      id: `local-${Date.now()}`,
      role: "USER",
      content: msg,
    };
    setTutorMessages((prev) => [...prev, optimistic]);

    try {
      if (!activeTutorId) {
        const res = await apiFetch<{
          conversation: {
            id: string;
            title: string;
            updatedAt: string;
            messages: ChatMessage[];
          };
        }>("/api/ai/tutor", {
          method: "POST",
          json: { message: msg },
        });
        setActiveTutorId(res.conversation.id);
        setTutorMessages(res.conversation.messages);
        setHistoryList((prev) => [
          {
            id: res.conversation.id,
            title: res.conversation.title,
            updatedAt: res.conversation.updatedAt,
          },
          ...prev,
        ]);
      } else {
        const res = await apiFetch<{ assistantMessage: ChatMessage }>(
          `/api/ai/conversations/${activeTutorId}/messages`,
          {
            method: "POST",
            json: { message: msg },
          }
        );
        setTutorMessages((prev) => [...prev, res.assistantMessage]);
      }
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Tutor could not respond right now."
      );
    } finally {
      setTutorLoading(false);
    }
  }

  return (
    <Tabs defaultValue={initialTab}>
      <TabsList>
        <TabsTrigger value="generate">
          <Sparkles className="h-4 w-4 mr-1.5 text-teal" />
          Learn a topic
        </TabsTrigger>
        <TabsTrigger value="tutor">
          <MessageSquare className="h-4 w-4 mr-1.5 text-teal" />
          Ask the tutor
        </TabsTrigger>
      </TabsList>

      {/* TAB 1: LEARN A TOPIC */}
      <TabsContent value="generate" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>What would you like to learn today?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAnalyze} className="space-y-3">
              <Textarea
                aria-label="Describe the topic you want to learn"
                placeholder="e.g., I am studying Data Structures and Algorithms in my second year and want to understand Trees."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                rows={3}
              />
              <div className="flex flex-wrap gap-2">
                {examplePrompts.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setQuery(p)}
                    className="rounded-full border border-border bg-paper-warm/70 px-3 py-1 text-xs text-ink-soft hover:border-teal hover:text-teal transition-colors cursor-pointer text-left"
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div className="pt-1">
                <Button
                  type="submit"
                  loading={analyzing}
                  disabled={query.trim().length < 3}
                >
                  <Sparkles className="h-4 w-4" />
                  Analyse &amp; plan study material
                </Button>
              </div>
            </form>

            {intakeError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-soft p-3.5 text-sm text-ink"
              >
                <AlertCircle className="h-4 w-4 text-danger shrink-0 mt-0.5" />
                <span>{intakeError}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {analyzing && (
          <AILoadingCard label="Understanding your academic level and topic scope…" />
        )}

        {/* Clarifying Questions Step */}
        {understood && questions.length > 0 && (
          <Card className="border-teal/40">
            <CardHeader>
              <Badge variant="teal" className="w-fit">
                Quick clarification
              </Badge>
              <CardTitle className="pt-1">
                Help us tailor this accurately
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAnswerClarifications} className="space-y-4">
                {questions.map((q) => (
                  <div key={q.field} className="space-y-2">
                    <Label>{q.question}</Label>
                    {q.options && q.options.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {q.options.map((opt) => {
                          const active = answers[q.field] === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.field]: opt,
                                }))
                              }
                              className={cn(
                                "rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                                active
                                  ? "border-teal bg-teal text-teal-fg"
                                  : "border-border bg-surface hover:bg-paper-warm"
                              )}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <Input
                        placeholder="Your answer…"
                        value={answers[q.field] ?? ""}
                        onChange={(e) =>
                          setAnswers((prev) => ({
                            ...prev,
                            [q.field]: e.target.value,
                          }))
                        }
                      />
                    )}
                  </div>
                ))}

                <div className="flex gap-3 pt-2">
                  <Button type="submit" loading={submittingAnswers}>
                    Confirm answers
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setQuestions([])}
                  >
                    Skip &amp; proceed
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Editable "Here's what I understood" + Format Picker */}
        {understood && questions.length === 0 && (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Here&apos;s what I understood</CardTitle>
                <div className="inline-flex rounded-xl border border-border p-0.5 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setMode("EXAM")}
                    className={cn(
                      "rounded-lg px-2.5 py-1 cursor-pointer",
                      mode === "EXAM"
                        ? "bg-teal text-teal-fg"
                        : "text-muted hover:text-ink"
                    )}
                  >
                    Exam Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("EXPLORATION")}
                    className={cn(
                      "rounded-lg px-2.5 py-1 cursor-pointer",
                      mode === "EXPLORATION"
                        ? "bg-saffron text-[#1B1F3B] font-semibold"
                        : "text-muted hover:text-ink"
                    )}
                  >
                    Explore Mode
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="u-subject">Subject</Label>
                  <Input
                    id="u-subject"
                    value={understood.subject}
                    onChange={(e) =>
                      setUnderstood({ ...understood, subject: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="u-topic">Topic</Label>
                  <Input
                    id="u-topic"
                    value={understood.topic}
                    onChange={(e) =>
                      setUnderstood({ ...understood, topic: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="u-subtopics">
                    Subtopics to cover (comma-separated)
                  </Label>
                  <Input
                    id="u-subtopics"
                    value={subtopicsInput}
                    onChange={(e) => setSubtopicsInput(e.target.value)}
                  />
                </div>
              </div>

              {(scopeNotes || prerequisites.length > 0) && (
                <div className="rounded-xl bg-paper-warm p-3.5 text-xs space-y-1.5 text-ink-soft">
                  {scopeNotes && (
                    <p>
                      <strong>Scope:</strong> {scopeNotes}
                    </p>
                  )}
                  {prerequisites.length > 0 && (
                    <p>
                      <strong>Helpful prerequisites:</strong>{" "}
                      {prerequisites.join(", ")}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <Label>Select study formats to generate</Label>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {MATERIAL_FORMAT_OPTIONS.map((fmt) => {
                    const active = selectedFormats.includes(fmt.value);
                    return (
                      <button
                        key={fmt.value}
                        type="button"
                        onClick={() => toggleFormat(fmt.value)}
                        className={cn(
                          "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors cursor-pointer",
                          active
                            ? "border-teal bg-teal-soft/60 ring-1 ring-teal"
                            : "border-border bg-surface hover:bg-paper-warm"
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                            active
                              ? "border-teal bg-teal text-teal-fg"
                              : "border-border"
                          )}
                        >
                          {active && <Check className="h-3 w-3" />}
                        </span>
                        <div>
                          <div className="text-xs font-semibold text-ink">
                            {fmt.label}
                          </div>
                          <div className="text-[11px] text-muted">
                            {fmt.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button
                type="button"
                size="lg"
                loading={isGeneratingBatch}
                onClick={handleGenerateBatch}
              >
                <Sparkles className="h-4 w-4" />
                Generate {selectedFormats.length}{" "}
                {selectedFormats.length === 1 ? "material" : "materials"}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Per-Format Generation Status List */}
        {jobs.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Generated Materials</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {jobs.some((j) => j.status === "generating") && (
                <AILoadingCard label="Generating your selected study formats…" />
              )}

              <div className="space-y-2.5">
                {jobs.map((job) => (
                  <div
                    key={job.type}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3.5"
                  >
                    <div className="space-y-0.5">
                      <div className="text-sm font-semibold text-ink">
                        {job.title ??
                          MATERIAL_TYPE_LABELS[job.type] ??
                          job.type}
                      </div>
                      {job.error && (
                        <div className="text-xs text-danger">{job.error}</div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {job.status === "queued" && (
                        <Badge variant="muted">Queued</Badge>
                      )}
                      {job.status === "generating" && (
                        <Badge variant="teal">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Generating…
                        </Badge>
                      )}
                      {job.status === "ready" && job.materialId && (
                        <>
                          <Badge variant="success">
                            <CheckCircle2 className="h-3 w-3" />
                            Saved
                          </Badge>
                          <Button size="sm" asChild>
                            <Link href={`/library/${job.materialId}`}>
                              Open material
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        </>
                      )}
                      {job.status === "failed" && understood && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => runSingleFormatJob(job.type, understood)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Retry
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </TabsContent>

      {/* TAB 2: ASK THE TUTOR */}
      <TabsContent value="tutor">
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <Card className="h-fit">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Recent chats</CardTitle>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setActiveTutorId(null);
                    setTutorMessages([]);
                  }}
                >
                  New
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {historyList.length === 0 ? (
                <p className="text-xs text-muted">
                  No tutor chats yet. Ask any academic question on the right.
                </p>
              ) : (
                historyList.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => loadTutorConversation(c.id)}
                    className={cn(
                      "w-full rounded-xl px-3 py-2 text-left text-xs transition-colors truncate cursor-pointer",
                      activeTutorId === c.id
                        ? "bg-teal-soft text-teal font-semibold"
                        : "text-ink-soft hover:bg-paper-warm"
                    )}
                  >
                    {c.title}
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="flex flex-col min-h-[480px]">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="text-lg">Personal AI Tutor</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between p-4 sm:p-6 gap-4">
              <div className="space-y-4 overflow-y-auto max-h-[52vh] pr-1">
                {tutorMessages.length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <Sparkles className="h-7 w-7 text-teal mx-auto" />
                    <p className="font-serif text-base font-semibold text-ink">
                      Ask anything from your syllabus—or beyond it
                    </p>
                    <p className="text-xs text-muted max-w-md mx-auto">
                      Your tutor already knows your academic level and learning
                      mode, so explanations stay calibrated to you.
                    </p>
                  </div>
                ) : (
                  tutorMessages.map((m) => (
                    <div
                      key={m.id}
                      className={
                        m.role === "USER"
                          ? "ml-auto max-w-[85%] rounded-2xl bg-teal text-teal-fg px-4 py-2.5 text-sm"
                          : "max-w-[92%] rounded-2xl border border-border bg-paper/70 px-4 py-3 text-sm"
                      }
                    >
                      {m.role === "USER" ? (
                        m.content
                      ) : (
                        <MarkdownContent markdown={m.content} />
                      )}
                    </div>
                  ))
                )}

                {tutorLoading && (
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <Loader2 className="h-4 w-4 animate-spin text-teal" />
                    <span>Tutor is writing…</span>
                  </div>
                )}
              </div>

              <form onSubmit={handleSendTutorMessage} className="flex gap-2 pt-2 border-t border-border">
                <Input
                  placeholder="Ask your tutor a question…"
                  value={tutorInput}
                  onChange={(e) => setTutorInput(e.target.value)}
                />
                <Button
                  type="submit"
                  disabled={!tutorInput.trim() || tutorLoading}
                >
                  <Send className="h-4 w-4" />
                  Send
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </TabsContent>
    </Tabs>
  );
}
