"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface AnimatedProgressBarProps {
  value: number; // 0..100
  className?: string;
  barClassName?: string;
  label?: string;
}

export function AnimatedProgressBar({
  value,
  className,
  barClassName,
  label,
}: AnimatedProgressBarProps) {
  const reduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, value));

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? "Progress"}
      className={cn(
        "h-2.5 w-full overflow-hidden rounded-full bg-paper-warm border border-border",
        className
      )}
    >
      <motion.div
        className={cn("h-full rounded-full bg-teal", barClassName)}
        initial={reduced ? { width: `${clamped}%` } : { width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={reduced ? { duration: 0 } : { duration: 0.6, ease: "easeOut" }}
      />
    </div>
  );
}

interface AnimatedProgressRingProps {
  value: number; // 0..100
  size?: number;
  strokeWidth?: number;
  colorClassName?: string;
  children?: React.ReactNode;
}

export function AnimatedProgressRing({
  value,
  size = 112,
  strokeWidth = 9,
  colorClassName = "text-teal",
  children,
}: AnimatedProgressRingProps) {
  const reduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-border"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          className={colorClassName}
          initial={
            reduced
              ? { strokeDashoffset: offset }
              : { strokeDashoffset: circumference }
          }
          animate={{ strokeDashoffset: offset }}
          transition={
            reduced ? { duration: 0 } : { duration: 0.75, ease: "easeOut" }
          }
        />
      </svg>
      {children && (
        <div className="absolute inset-0 flex items-center justify-center">
          {children}
        </div>
      )}
    </div>
  );
}
