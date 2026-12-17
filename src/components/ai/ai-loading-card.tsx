"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const STUDY_TIPS = [
  "Active recall beats passive re-reading: pause after each section and summarise it in one sentence.",
  "Highlighting any confusing sentence lets you click 'Explain this' without losing your place.",
  "Switch between Exam Mode and Explore Mode anytime in the top bar.",
  "Every generated study material can be downloaded as a clean A4 PDF.",
];

export function AILoadingCard({ label = "Composing tailored study material" }: { label?: string }) {
  const reduced = useReducedMotion();
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setTipIndex((i) => (i + 1) % STUDY_TIPS.length);
    }, 5500);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-5"
    >
      <div className="flex items-center gap-3.5">
        <motion.div
          animate={
            reduced
              ? undefined
              : { scale: [1, 1.08, 1], opacity: [0.85, 1, 0.85] }
          }
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-soft text-teal"
        >
          <Sparkles className="h-5 w-5" />
        </motion.div>
        <div>
          <div className="font-serif text-base font-semibold text-ink">
            {label}
          </div>
          <div className="text-xs text-muted">
            Generating… usually 15–60 seconds depending on your AI provider
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-20 w-full mt-2" />
      </div>

      <p className="text-xs text-muted border-t border-border pt-3">
        <strong className="text-ink">Study tip:</strong> {STUDY_TIPS[tipIndex]}
      </p>
    </div>
  );
}
