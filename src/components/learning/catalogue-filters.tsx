"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CatalogueFiltersProps {
  categories: { slug: string; name: string }[];
  initial: {
    q?: string;
    level?: string;
    category?: string;
    difficulty?: string;
    duration?: string;
    sort?: string;
  };
}

export function CatalogueFilters({ categories, initial }: CatalogueFiltersProps) {
  const router = useRouter();
  const [q, setQ] = useState(initial.q ?? "");

  function pushParams(updates: Record<string, string | undefined>) {
    const params = new URLSearchParams();
    const merged: Record<string, string | undefined> = {
      q: q.trim() || undefined,
      level: initial.level,
      category: initial.category,
      difficulty: initial.difficulty,
      duration: initial.duration,
      sort: initial.sort,
      ...updates,
    };
    for (const [k, v] of Object.entries(merged)) {
      if (v && v !== "ALL") params.set(k, v);
    }
    const qs = params.toString();
    router.push(qs ? `/courses?${qs}` : "/courses");
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    pushParams({ q: q.trim() || undefined });
  }

  const hasFilters = Boolean(
    initial.q ||
      initial.level ||
      initial.category ||
      initial.difficulty ||
      initial.duration
  );

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)] space-y-3">
      <form onSubmit={handleSearchSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <Input
            aria-label="Search courses"
            placeholder="Search by topic, subject, or tag (e.g., Trees, Quadratics, DBMS)..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button type="submit">Search</Button>
      </form>

      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-muted mr-1">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filters:
        </span>

        <Select
          value={initial.level ?? "ALL"}
          onValueChange={(v) =>
            pushParams({ level: v === "ALL" ? undefined : v })
          }
        >
          <SelectTrigger className="w-[140px] h-9 text-xs" aria-label="Level">
            <SelectValue placeholder="All levels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All levels</SelectItem>
            <SelectItem value="SCHOOL">School</SelectItem>
            <SelectItem value="COLLEGE">College</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={initial.category ?? "ALL"}
          onValueChange={(v) =>
            pushParams({ category: v === "ALL" ? undefined : v })
          }
        >
          <SelectTrigger className="w-[165px] h-9 text-xs" aria-label="Subject category">
            <SelectValue placeholder="All subjects" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All subjects</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.slug} value={cat.slug}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={initial.difficulty ?? "ALL"}
          onValueChange={(v) =>
            pushParams({ difficulty: v === "ALL" ? undefined : v })
          }
        >
          <SelectTrigger className="w-[145px] h-9 text-xs" aria-label="Difficulty">
            <SelectValue placeholder="Difficulty" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Any difficulty</SelectItem>
            <SelectItem value="BEGINNER">Beginner</SelectItem>
            <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
            <SelectItem value="ADVANCED">Advanced</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={initial.duration ?? "ALL"}
          onValueChange={(v) =>
            pushParams({ duration: v === "ALL" ? undefined : v })
          }
        >
          <SelectTrigger className="w-[145px] h-9 text-xs" aria-label="Duration">
            <SelectValue placeholder="Duration" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Any duration</SelectItem>
            <SelectItem value="short">Under 7 hours</SelectItem>
            <SelectItem value="medium">7–9 hours</SelectItem>
            <SelectItem value="long">Over 9 hours</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={initial.sort ?? "recommended"}
          onValueChange={(v) => pushParams({ sort: v })}
        >
          <SelectTrigger className="w-[150px] h-9 text-xs ml-auto" aria-label="Sort courses">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recommended">Recommended</SelectItem>
            <SelectItem value="title">Title (A–Z)</SelectItem>
            <SelectItem value="duration">Shortest first</SelectItem>
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setQ("");
              router.push("/courses");
            }}
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}
