"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Atom, Binary, Clock, Layers, Sigma } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export interface CourseCardData {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  level: "SCHOOL" | "COLLEGE";
  levelLabel: string;
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  estimatedHours: number;
  coverHue: number;
  isSample: boolean;
  category: {
    name: string;
    slug: string;
    icon: string;
  };
  _count: {
    modules: number;
    topics: number;
  };
}

function CategoryIcon({ icon }: { icon: string }) {
  if (icon === "Sigma") return <Sigma className="h-6 w-6 text-white/90" />;
  if (icon === "Atom") return <Atom className="h-6 w-6 text-white/90" />;
  return <Binary className="h-6 w-6 text-white/90" />;
}

export function CourseCard({ course }: { course: CourseCardData }) {
  const reduced = useReducedMotion();

  const coverBg = `linear-gradient(135deg, hsl(${course.coverHue}, 62%, 28%), hsl(${
    (course.coverHue + 28) % 360
  }, 54%, 38%))`;

  return (
    <motion.div
      whileHover={reduced ? undefined : { y: -4 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="h-full"
    >
      <Link href={`/courses/${course.slug}`} className="block h-full group">
        <Card className="h-full overflow-hidden flex flex-col transition-shadow group-hover:shadow-[var(--shadow-lift)]">
          {/* Generated editorial cover */}
          <div
            style={{ background: coverBg }}
            className="relative h-28 px-5 py-4 flex flex-col justify-between text-white"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center rounded-full bg-white/15 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-medium">
                {course.levelLabel}
              </span>
              <CategoryIcon icon={course.category.icon} />
            </div>
            <div className="flex items-center gap-2 text-xs text-white/85">
              <span>{course.category.name}</span>
              {course.isSample && (
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px]">
                  Sample content
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 p-5 flex flex-col justify-between space-y-4">
            <div>
              <h3 className="font-serif text-lg font-semibold text-ink group-hover:text-teal transition-colors line-clamp-2">
                {course.title}
              </h3>
              <p className="mt-1.5 text-sm text-muted line-clamp-2 leading-relaxed">
                {course.subtitle}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border/70 text-xs text-muted">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <Layers className="h-3.5 w-3.5" />
                  {course._count.topics} topics
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {course.estimatedHours}h
                </span>
              </div>
              <Badge variant="default" className="capitalize text-[11px]">
                {course.difficulty.toLowerCase()}
              </Badge>
            </div>
          </div>
        </Card>
      </Link>
    </motion.div>
  );
}
