"use client";

import { useEffect, useRef } from "react";
import { apiFetch } from "@/lib/api-client";

interface TrackerOptions {
  lessonId: string;
  initialScrollFraction: number;
  enabled: boolean;
}

export function useLessonTracker({
  lessonId,
  initialScrollFraction,
  enabled,
}: TrackerOptions) {
  const activeSecondsRef = useRef(0);
  const pausesRef = useRef(0);
  const lastActivityAtRef = useRef(Date.now());
  const restoredScrollRef = useRef(false);

  const getScrollFraction = () => {
    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    if (maxScroll <= 0) return 0;
    return Math.max(0, Math.min(1, window.scrollY / maxScroll));
  };

  useEffect(() => {
    if (!enabled) return;

    // Restore saved reading position once if meaningful (> 5%)
    if (!restoredScrollRef.current && initialScrollFraction > 0.05) {
      restoredScrollRef.current = true;
      requestAnimationFrame(() => {
        const maxScroll =
          document.documentElement.scrollHeight - window.innerHeight;
        if (maxScroll > 0) {
          window.scrollTo({
            top: Math.round(maxScroll * initialScrollFraction),
            behavior: "auto",
          });
        }
      });
    }

    // Record open event
    apiFetch(`/api/progress/lessons/${lessonId}`, {
      method: "POST",
      json: {
        action: "open",
        activeSecondsDelta: 0,
        pausesDelta: 0,
        scrollFraction: initialScrollFraction,
      },
    }).catch(() => {});

    const markInput = () => {
      lastActivityAtRef.current = Date.now();
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        pausesRef.current += 1;
      } else {
        lastActivityAtRef.current = Date.now();
      }
    };

    window.addEventListener("mousemove", markInput, { passive: true });
    window.addEventListener("keydown", markInput, { passive: true });
    window.addEventListener("scroll", markInput, { passive: true });
    window.addEventListener("touchstart", markInput, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    // 1-second active clock
    const tick = setInterval(() => {
      const visible = document.visibilityState === "visible";
      const recentInput = Date.now() - lastActivityAtRef.current < 60_000;
      if (visible && recentInput) {
        activeSecondsRef.current += 1;
      }
    }, 1000);

    const flush = (useBeacon = false) => {
      const activeSecondsDelta = activeSecondsRef.current;
      const pausesDelta = pausesRef.current;
      const scrollFraction = getScrollFraction();

      activeSecondsRef.current = 0;
      pausesRef.current = 0;

      const payload = {
        action: "heartbeat" as const,
        activeSecondsDelta,
        pausesDelta,
        scrollFraction,
      };

      if (useBeacon && typeof navigator.sendBeacon === "function") {
        const blob = new Blob([JSON.stringify(payload)], {
          type: "application/json",
        });
        navigator.sendBeacon(`/api/progress/lessons/${lessonId}`, blob);
        return;
      }

      if (activeSecondsDelta > 0 || pausesDelta > 0 || scrollFraction > 0) {
        apiFetch(`/api/progress/lessons/${lessonId}`, {
          method: "POST",
          json: payload,
        }).catch(() => {});
      }
    };

    const heartbeat = setInterval(() => flush(false), 30_000);
    const onPageHide = () => flush(true);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      clearInterval(tick);
      clearInterval(heartbeat);
      window.removeEventListener("mousemove", markInput);
      window.removeEventListener("keydown", markInput);
      window.removeEventListener("scroll", markInput);
      window.removeEventListener("touchstart", markInput);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [lessonId, initialScrollFraction, enabled]);

  async function markComplete() {
    const activeSecondsDelta = activeSecondsRef.current;
    const pausesDelta = pausesRef.current;
    activeSecondsRef.current = 0;
    pausesRef.current = 0;

    return apiFetch(`/api/progress/lessons/${lessonId}`, {
      method: "POST",
      json: {
        action: "complete",
        activeSecondsDelta,
        pausesDelta,
        scrollFraction: getScrollFraction(),
      },
    });
  }

  return { markComplete };
}
