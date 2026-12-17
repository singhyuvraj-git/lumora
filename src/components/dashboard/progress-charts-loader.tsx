"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

const ProgressCharts = dynamic(
  () =>
    import("./progress-charts").then((mod) => ({
      default: mod.ProgressCharts,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    ),
  }
);

export function ProgressChartsLoader({
  weeklyData,
  quizData,
}: {
  weeklyData: { date: string; lessonMinutes: number; focusMinutes: number }[];
  quizData: { attempt: string; label: string; percentage: number }[];
}) {
  return <ProgressCharts weeklyData={weeklyData} quizData={quizData} />;
}
