"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTheme } from "@/components/providers/theme-provider";

export function ProgressCharts({
  weeklyData,
  quizData,
}: {
  weeklyData: { date: string; lessonMinutes: number; focusMinutes: number }[];
  quizData: { attempt: string; label: string; percentage: number }[];
}) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const gridColor = isDark ? "#26313D" : "#E7E2D9";
  const tickColor = isDark ? "#93A0AE" : "#6B6F80";
  const tealColor = isDark ? "#2FB3B3" : "#0E6E6E";
  const tooltipStyle = {
    backgroundColor: isDark ? "#151C24" : "#FFFFFF",
    borderColor: gridColor,
    borderRadius: "12px",
    color: isDark ? "#EEF1F4" : "#1B1F3B",
  };
  const hasAnyTime = weeklyData.some(
    (d) => d.lessonMinutes > 0 || d.focusMinutes > 0
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Weekly Study &amp; Focus Time (minutes)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!hasAnyTime ? (
            <div className="h-52 flex items-center justify-center text-xs text-muted text-center px-4">
              No study or focus minutes recorded in the last 7 days yet. Read a
              lesson or start a Pomodoro timer to populate this chart.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: tickColor }} stroke={gridColor} />
                  <YAxis tick={{ fontSize: 11, fill: tickColor }} stroke={gridColor} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="lessonMinutes"
                    name="Lesson reading"
                    fill={tealColor}
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="focusMinutes"
                    name="Focus timer"
                    fill="#F2A541"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quiz Score Trend (%)</CardTitle>
        </CardHeader>
        <CardContent>
          {quizData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-muted text-center px-4">
              No quiz attempts yet. Complete any topic quiz to see your score
              progression.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={quizData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="attempt" tick={{ fontSize: 11, fill: tickColor }} stroke={gridColor} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: tickColor }} stroke={gridColor} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="percentage"
                    name="Score %"
                    stroke={tealColor}
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: tealColor }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
