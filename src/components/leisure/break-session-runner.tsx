"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Coffee, Timer } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { formatSeconds } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  BrainTeasersGame,
  LightsOutGame,
  MemoryMatchGame,
  PatternRecallGame,
  WordScrambleGame,
} from "./games";

interface NextTaskInfo {
  title: string;
  reason: string;
  actionUrl: string;
}

export function BreakSessionRunner({
  activity,
}: {
  activity: { slug: string; name: string; description: string };
}) {
  const router = useRouter();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [allowedSec, setAllowedSec] = useState(0);
  const [remainingSec, setRemainingSec] = useState<number | null>(null);
  const [expired, setExpired] = useState(false);
  const [blockMessage, setBlockMessage] = useState<string | null>(null);
  const [nextTask, setNextTask] = useState<NextTaskInfo | null>(null);

  const initialUsedRef = useRef(0);
  const clientStartMsRef = useRef(0);
  const elapsedRef = useRef(0);
  const endedRef = useRef(false);

  // Start server-enforced session
  useEffect(() => {
    let cancelled = false;

    async function start() {
      try {
        const res = await apiFetch<{
          session: {
            id: string;
            allowedSeconds: number;
            secondsUsed: number;
            remainingSeconds: number;
          };
          nextTask: NextTaskInfo | null;
        }>("/api/leisure/sessions", {
          method: "POST",
          json: { activitySlug: activity.slug },
        });

        if (!cancelled) {
          initialUsedRef.current = res.session.secondsUsed;
          clientStartMsRef.current = Date.now();
          elapsedRef.current = res.session.secondsUsed;
          setAllowedSec(res.session.allowedSeconds);
          setRemainingSec(res.session.remainingSeconds);
          setNextTask(res.nextTask);
          setSessionId(res.session.id);
          if (res.session.remainingSeconds <= 0) {
            setExpired(true);
          }
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiClientError) {
            if (err.code === "LEISURE_LIMIT_REACHED") {
              setExpired(true);
            } else {
              setBlockMessage(err.message);
            }
          } else {
            setBlockMessage("Could not start break session.");
          }
        }
      }
    }

    start();
    return () => {
      cancelled = true;
    };
  }, [activity.slug]);

  // Timestamp-based countdown + 15s server heartbeat
  useEffect(() => {
    if (!sessionId || expired || allowedSec <= 0) return;

    const computeElapsed = () =>
      initialUsedRef.current +
      Math.max(0, Math.floor((Date.now() - clientStartMsRef.current) / 1000));

    const tick = setInterval(() => {
      const totalElapsed = computeElapsed();
      elapsedRef.current = totalElapsed;
      const nextLeft = Math.max(0, allowedSec - totalElapsed);
      setRemainingSec(nextLeft);

      if (nextLeft <= 0 && !endedRef.current) {
        endedRef.current = true;
        setExpired(true);
        apiFetch(`/api/leisure/sessions/${sessionId}`, {
          method: "PATCH",
          json: { action: "end", elapsedSeconds: allowedSec },
        }).catch(() => {});
      }
    }, 1000);

    const heartbeat = setInterval(async () => {
      if (endedRef.current) return;
      const totalElapsed = computeElapsed();
      elapsedRef.current = totalElapsed;
      try {
        const res = await apiFetch<{
          expired: boolean;
          remainingSeconds: number;
        }>(`/api/leisure/sessions/${sessionId}`, {
          method: "PATCH",
          json: {
            action: "heartbeat",
            elapsedSeconds: totalElapsed,
          },
        });
        if (res.expired) {
          endedRef.current = true;
          setRemainingSec(0);
          setExpired(true);
        }
      } catch {
        // ignore transient network error
      }
    }, 15_000);

    return () => {
      clearInterval(tick);
      clearInterval(heartbeat);
    };
  }, [sessionId, allowedSec, expired]);

  async function handleExitEarly() {
    if (sessionId && !endedRef.current) {
      endedRef.current = true;
      await apiFetch(`/api/leisure/sessions/${sessionId}`, {
        method: "PATCH",
        json: { action: "end", elapsedSeconds: elapsedRef.current },
      }).catch(() => {});
    }
    router.push("/break");
    router.refresh();
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleExitEarly}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-teal cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Exit to Break Zone
        </button>

        {remainingSec !== null && !expired && (
          <Badge variant="teal" className="font-mono text-xs px-3 py-1">
            <Timer className="h-3.5 w-3.5" />
            <span data-testid="leisure-countdown">
              {formatSeconds(remainingSec)}
            </span>{" "}
            remaining
          </Badge>
        )}
      </div>

      <header className="space-y-1">
        <h1 className="font-serif text-2xl font-bold text-ink">
          {activity.name}
        </h1>
        <p className="text-xs text-muted">{activity.description}</p>
      </header>

      {blockMessage && (
        <Card className="border-saffron/40 bg-saffron-soft">
          <CardContent className="p-6 space-y-4 text-sm">
            <p className="font-medium text-ink">{blockMessage}</p>
            <Button size="sm" asChild>
              <Link href="/focus">Go to Focus Timer</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Active Game Area — strictly unmounted as soon as expired === true */}
      {!expired && !blockMessage && sessionId && (
        <Card>
          <CardContent className="p-6 sm:p-8">
            {activity.slug === "memory-match" && <MemoryMatchGame />}
            {activity.slug === "word-scramble" && <WordScrambleGame />}
            {activity.slug === "pattern-recall" && <PatternRecallGame />}
            {activity.slug === "lights-out" && <LightsOutGame />}
            {activity.slug === "brain-teasers" && <BrainTeasersGame />}
          </CardContent>
        </Card>
      )}

      {/* Time-Limit Reached Modal / Reminder */}
      {expired && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="break-over-heading"
          data-testid="leisure-limit-modal"
          className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <Card className="w-full max-w-md shadow-2xl">
            <CardContent className="p-6 sm:p-8 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-soft text-teal">
                <Coffee className="h-6 w-6" />
              </div>
              <h2
                id="break-over-heading"
                className="font-serif text-2xl font-bold text-ink"
              >
                Nice break! Ready to get back?
              </h2>
              <p className="text-sm text-muted leading-relaxed">
                Your scheduled break time is up. Returning to your study session
                now keeps your momentum strong without screen fatigue.
              </p>

              {nextTask && (
                <div className="rounded-xl border border-border bg-paper-warm p-3.5 text-left space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-teal">
                    Suggested Next Task
                  </div>
                  <div className="text-sm font-semibold text-ink">
                    {nextTask.title}
                  </div>
                  <div className="text-xs text-muted">{nextTask.reason}</div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <Button asChild className="flex-1">
                  <Link href={nextTask?.actionUrl ?? "/dashboard"}>
                    {nextTask ? "Resume learning" : "Return to dashboard"}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="secondary" asChild>
                  <Link href="/break">Break summary</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
