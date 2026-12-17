"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api-client";

export type TimerPhase = "idle" | "focus" | "short_break" | "long_break";

interface PersistedFocusState {
  sessionId: string;
  phase: Exclude<TimerPhase, "idle">;
  endsAtMs: number | null; // null when paused
  remainingSecWhenPaused: number;
  currentCycle: number;
  plannedCycles: number;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesBeforeLong: number;
  autoStartBreaks: boolean;
  sound: boolean;
  goal: string | null;
  unflushedFocusSec: number;
}

interface FocusContextValue {
  phase: TimerPhase;
  sessionId: string | null;
  remainingSec: number;
  totalPhaseSec: number;
  isPaused: boolean;
  currentCycle: number;
  plannedCycles: number;
  goal: string | null;
  startTimerSession: (params: {
    sessionId: string;
    focusMinutes: number;
    shortBreakMinutes: number;
    longBreakMinutes: number;
    plannedCycles: number;
    cyclesBeforeLong?: number;
    autoStartBreaks?: boolean;
    sound?: boolean;
    goal?: string | null;
    alreadyElapsedSec?: number;
  }) => void;
  pauseTimer: () => Promise<void>;
  resumeTimer: () => Promise<void>;
  startNextPhase: () => void;
  finishSession: (opts?: {
    focusRating?: number | null;
    goalAchieved?: boolean | null;
  }) => Promise<void>;
}

const STORAGE_KEY = "lumora_focus_timer_v1";

const FocusContext = createContext<FocusContextValue | null>(null);

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.16); // E5
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.52);
  } catch {
    // ignore audio restrictions
  }
}

export function FocusProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedFocusState | null>(null);
  const [remainingSec, setRemainingSec] = useState(0);
  const [awaitingPhaseAdvance, setAwaitingPhaseAdvance] = useState(false);
  const unflushedFocusRef = useRef(0);

  // Restore from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as PersistedFocusState;
      if (parsed?.sessionId) {
        setState(parsed);
        unflushedFocusRef.current = parsed.unflushedFocusSec || 0;
        if (parsed.endsAtMs) {
          setRemainingSec(
            Math.max(0, Math.ceil((parsed.endsAtMs - Date.now()) / 1000))
          );
        } else {
          setRemainingSec(parsed.remainingSecWhenPaused);
        }
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  // Persist changes
  useEffect(() => {
    try {
      if (state) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [state]);

  // Track tab switches during active unpaused focus
  useEffect(() => {
    if (!state || state.phase !== "focus" || !state.endsAtMs) return;
    const sid = state.sessionId;
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        apiFetch(`/api/focus/sessions/${sid}`, {
          method: "PATCH",
          json: { action: "tab_leave" },
        }).catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [state]);

  const advancePhaseInternal = useCallback((curr: PersistedFocusState) => {
    if (curr.sound) playGentleChime();

    if (curr.phase === "focus") {
      const flushed = unflushedFocusRef.current;
      unflushedFocusRef.current = 0;
      apiFetch(`/api/focus/sessions/${curr.sessionId}`, {
        method: "PATCH",
        json: { action: "cycle_complete", focusSecondsDelta: flushed },
      }).catch(() => {});

      if (curr.currentCycle >= curr.plannedCycles) {
        toast.success(
          "All planned focus cycles complete! Rate your session to wrap up."
        );
        setState({
          ...curr,
          endsAtMs: null,
          remainingSecWhenPaused: 0,
          unflushedFocusSec: 0,
        });
        setRemainingSec(0);
        setAwaitingPhaseAdvance(true);
        return;
      }

      const isLong = curr.currentCycle % curr.cyclesBeforeLong === 0;
      const nextBreakPhase: "short_break" | "long_break" = isLong
        ? "long_break"
        : "short_break";
      const breakSec =
        (isLong ? curr.longBreakMinutes : curr.shortBreakMinutes) * 60;

      toast.info(
        isLong
          ? "Focus cycle complete! Time for a restorative long break."
          : "Focus cycle complete! Stretch, hydrate, or visit the Break Zone."
      );

      setState({
        ...curr,
        phase: nextBreakPhase,
        endsAtMs: curr.autoStartBreaks ? Date.now() + breakSec * 1000 : null,
        remainingSecWhenPaused: breakSec,
        unflushedFocusSec: 0,
      });
      setRemainingSec(breakSec);
      setAwaitingPhaseAdvance(false);
    } else {
      // Break finished -> next focus cycle
      const nextCycle = curr.currentCycle + 1;
      const focusSec = curr.focusMinutes * 60;
      toast.info(`Break over — ready for focus cycle ${nextCycle}?`);
      setState({
        ...curr,
        phase: "focus",
        currentCycle: nextCycle,
        endsAtMs: Date.now() + focusSec * 1000,
        remainingSecWhenPaused: focusSec,
      });
      setRemainingSec(focusSec);
      setAwaitingPhaseAdvance(false);
    }
  }, []);

  // 1s ticker
  useEffect(() => {
    if (!state || !state.endsAtMs || awaitingPhaseAdvance) return;

    const id = setInterval(() => {
      const left = Math.max(
        0,
        Math.ceil(((state.endsAtMs ?? Date.now()) - Date.now()) / 1000)
      );
      setRemainingSec(left);

      if (state.phase === "focus") {
        unflushedFocusRef.current += 1;
      }

      if (left <= 0) {
        clearInterval(id);
        advancePhaseInternal(state);
      }
    }, 1000);

    return () => clearInterval(id);
  }, [state, awaitingPhaseAdvance, advancePhaseInternal]);

  const startTimerSession = useCallback(
    (params: {
      sessionId: string;
      focusMinutes: number;
      shortBreakMinutes: number;
      longBreakMinutes: number;
      plannedCycles: number;
      cyclesBeforeLong?: number;
      autoStartBreaks?: boolean;
      sound?: boolean;
      goal?: string | null;
      alreadyElapsedSec?: number;
    }) => {
      const totalSec = Math.max(
        10,
        params.focusMinutes * 60 - (params.alreadyElapsedSec ?? 0)
      );
      unflushedFocusRef.current = 0;
      setAwaitingPhaseAdvance(false);
      setRemainingSec(totalSec);
      setState({
        sessionId: params.sessionId,
        phase: "focus",
        endsAtMs: Date.now() + totalSec * 1000,
        remainingSecWhenPaused: totalSec,
        currentCycle: 1,
        plannedCycles: params.plannedCycles,
        focusMinutes: params.focusMinutes,
        shortBreakMinutes: params.shortBreakMinutes,
        longBreakMinutes: params.longBreakMinutes,
        cyclesBeforeLong: params.cyclesBeforeLong ?? 4,
        autoStartBreaks: params.autoStartBreaks ?? false,
        sound: params.sound ?? true,
        goal: params.goal ?? null,
        unflushedFocusSec: 0,
      });
    },
    []
  );

  const pauseTimer = useCallback(async () => {
    if (!state || !state.endsAtMs) return;
    const left = Math.max(
      0,
      Math.ceil((state.endsAtMs - Date.now()) / 1000)
    );
    const flushed = unflushedFocusRef.current;
    unflushedFocusRef.current = 0;

    setState({
      ...state,
      endsAtMs: null,
      remainingSecWhenPaused: left,
      unflushedFocusSec: 0,
    });
    setRemainingSec(left);

    await apiFetch(`/api/focus/sessions/${state.sessionId}`, {
      method: "PATCH",
      json: { action: "pause", focusSecondsDelta: flushed },
    }).catch(() => {});
  }, [state]);

  const resumeTimer = useCallback(async () => {
    if (!state || state.endsAtMs) return;
    const left = Math.max(1, state.remainingSecWhenPaused);
    setState({
      ...state,
      endsAtMs: Date.now() + left * 1000,
    });
    setRemainingSec(left);

    await apiFetch(`/api/focus/sessions/${state.sessionId}`, {
      method: "PATCH",
      json: { action: "resume" },
    }).catch(() => {});
  }, [state]);

  const startNextPhase = useCallback(() => {
    if (!state) return;
    advancePhaseInternal(state);
  }, [state, advancePhaseInternal]);

  const finishSession = useCallback(
    async (opts?: {
      focusRating?: number | null;
      goalAchieved?: boolean | null;
    }) => {
      if (!state) return;
      const flushed = unflushedFocusRef.current;
      unflushedFocusRef.current = 0;
      const sid = state.sessionId;

      setState(null);
      setRemainingSec(0);
      setAwaitingPhaseAdvance(false);

      await apiFetch(`/api/focus/sessions/${sid}`, {
        method: "PATCH",
        json: {
          action: "end",
          focusSecondsDelta: flushed,
          focusRating: opts?.focusRating ?? null,
          goalAchieved: opts?.goalAchieved ?? null,
        },
      });
    },
    [state]
  );

  const totalPhaseSec = !state
    ? 25 * 60
    : state.phase === "focus"
    ? state.focusMinutes * 60
    : state.phase === "long_break"
    ? state.longBreakMinutes * 60
    : state.shortBreakMinutes * 60;

  return (
    <FocusContext.Provider
      value={{
        phase: state ? state.phase : "idle",
        sessionId: state?.sessionId ?? null,
        remainingSec,
        totalPhaseSec,
        isPaused: Boolean(state && !state.endsAtMs),
        currentCycle: state?.currentCycle ?? 1,
        plannedCycles: state?.plannedCycles ?? 1,
        goal: state?.goal ?? null,
        startTimerSession,
        pauseTimer,
        resumeTimer,
        startNextPhase,
        finishSession,
      }}
    >
      {children}
    </FocusContext.Provider>
  );
}

export function useFocusTimer() {
  const ctx = useContext(FocusContext);
  if (!ctx) {
    throw new Error("useFocusTimer must be used within FocusProvider");
  }
  return ctx;
}
