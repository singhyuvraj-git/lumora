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

export function ProgressCharts({
  weeklyData,
  quizData,
}: {
  weeklyData: { date: string; lessonMinutes: number; focusMinutes: number }[];
  quizData: { attempt: string; label: string; percentage: number }[];
}) {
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
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar
                    dataKey="lessonMinutes"
                    name="Lesson reading"
                    fill="#0E6E6E"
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
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D9" />
                  <XAxis dataKey="attempt" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="percentage"
                    name="Score %"
                    stroke="#0E6E6E"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#0E6E6E" }}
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
