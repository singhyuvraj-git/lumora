"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Backpack, GraduationCap, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export function HeroVisual() {
  const reduced = useReducedMotion();
  const formats = ["Notes", "Slides", "Flashcards", "Quiz", "A4 PDF"];

  return (
    <div className="relative mx-auto w-full max-w-lg">
      {/* Animated SVG Learning Path Backdrop */}
      <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-lift)] space-y-5">
        <div className="flex items-center justify-between">
          <Badge variant="teal">Adaptive Lesson Reader</Badge>
          <span className="text-xs font-mono text-muted">B.Tech · Year 2</span>
        </div>

        <svg
          viewBox="0 0 400 84"
          fill="none"
          aria-hidden="true"
          className="w-full h-18"
        >
          <motion.path
            d="M 16 62 C 95 62, 115 22, 195 22 C 275 22, 295 54, 384 20"
            stroke="var(--color-teal)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="6 6"
            initial={reduced ? undefined : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          />
          <circle cx="16" cy="62" r="6" fill="var(--color-teal)" />
          <circle cx="195" cy="22" r="6" fill="var(--color-teal)" />
          <circle cx="384" cy="20" r="7" fill="var(--color-saffron)" />
        </svg>

        <div className="rounded-2xl bg-paper p-4 border border-border text-sm text-ink-soft leading-relaxed space-y-2">
          <p className="text-xs font-semibold text-teal uppercase tracking-wider">
            Binary Search Trees · Deletion
          </p>
          <p>
            When deleting a node <code className="font-mono text-xs bg-paper-warm px-1 rounded">x</code>{" "}
            with two children,{" "}
            <mark className="rounded bg-saffron-soft px-1 text-ink font-medium">
              replace x with its inorder successor—the minimum key in its right subtree
            </mark>{" "}
            so the BST ordering invariant stays intact.
          </p>
        </div>

        {/* Floating "Explain this" Demo Card */}
        <motion.div
          initial={reduced ? undefined : { opacity: 1, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-2xl border border-teal/35 bg-teal-soft/80 p-4 space-y-1.5"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-teal">
            <Sparkles className="h-3.5 w-3.5" />
            Explain this line · Instant inline popup
          </div>
          <p className="text-xs text-ink leading-relaxed">
            <strong>In plain words:</strong> The smallest item in the right
            branch is guaranteed to be bigger than everything on the left and
            smaller than everything else on the right—so swapping it in keeps
            the tree sorted!
          </p>
        </motion.div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {formats.map((f) => (
            <span
              key={f}
              className="rounded-full border border-border bg-paper-warm px-2.5 py-1 text-[11px] font-medium text-ink-soft"
            >
              {f}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdaptationPreview() {
  const [tab, setTab] = useState<"SCHOOL" | "COLLEGE">("SCHOOL");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-border bg-surface p-1">
          <button
            type="button"
            onClick={() => setTab("SCHOOL")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
              tab === "SCHOOL"
                ? "bg-teal text-teal-fg"
                : "text-ink-soft hover:text-ink"
            )}
          >
            <Backpack className="h-4 w-4" />
            School Learner (Class 10 · Exam Mode)
          </button>
          <button
            type="button"
            onClick={() => setTab("COLLEGE")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
              tab === "COLLEGE"
                ? "bg-teal text-teal-fg"
                : "text-ink-soft hover:text-ink"
            )}
          >
            <GraduationCap className="h-4 w-4" />
            College Learner (Year 2 · Explore Mode)
          </button>
        </div>

        <span className="text-xs text-muted italic">
          Illustrative comparison of level-calibrated responses
        </span>
      </div>

      {tab === "SCHOOL" ? (
        <Card>
          <CardContent className="p-6 sm:p-8 grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Badge variant="teal">CBSE Class 10 · Exam &amp; Grade-Focused</Badge>
              <h3 className="font-serif text-xl font-bold text-ink">
                Stays strictly inside your board syllabus
              </h3>
              <p className="text-sm text-muted leading-relaxed">
                Uses NCERT-aligned notation, avoids confusing university-level
                detours, highlights formulas to memorise vs derivations to
                understand, and enforces a healthy 10-minute / 20-minute daily
                Break Zone cap.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-paper p-4 text-xs space-y-2 text-ink-soft">
              <div className="font-semibold text-ink">
                Sample Output · Quadratic Discriminant
              </div>
              <p>
                <strong>📌 Memorise:</strong>{" "}
                <code className="font-mono bg-paper-warm px-1 rounded">
                  D = b² − 4ac
                </code>
                . If <code className="font-mono bg-paper-warm px-1 rounded">D = 0</code>,
                the quadratic has two equal real roots{" "}
                <code className="font-mono bg-paper-warm px-1 rounded">
                  x = −b / (2a)
                </code>
                .
              </p>
              <p>
                <strong>💡 Understand:</strong> Because ±√D becomes ±0, both
                branches of the quadratic formula collapse to a single point
                where the parabola touches the x-axis.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-6 sm:p-8 grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Badge variant="saffron">
                B.Tech Year 2 · Exploration &amp; Conceptual
              </Badge>
              <h3 className="font-serif text-xl font-bold text-ink">
                Rigorous intuition, diagrams &amp; real-world systems
              </h3>
              <p className="text-sm text-muted leading-relaxed">
                Connects data structures and database theory to production
                storage engines, renders Mermaid state/tree diagrams where
                helpful, links NPTEL &amp; MIT OCW lectures, and suggests hands-on
                extensions.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-paper p-4 text-xs space-y-2 text-ink-soft">
              <div className="font-semibold text-ink">
                Sample Output · Database BCNF vs 3NF
              </div>
              <p>
                <strong>Invariant:</strong> Every relation in BCNF guarantees
                every non-trivial determinant{" "}
                <code className="font-mono bg-paper-warm px-1 rounded">X → A</code>{" "}
                has <code className="font-mono bg-paper-warm px-1 rounded">X</code>{" "}
                as a superkey, eliminating redundancy—though occasionally
                sacrificing dependency preservation.
              </p>
              <p>
                <strong>Going further:</strong> Compare in-memory BST skew (
                <code className="font-mono bg-paper-warm px-1 rounded">O(n)</code>
                ) against disk-paged B+ Trees used in PostgreSQL indexes.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export function FadeInSection({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      initial={{ opacity: 1, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
