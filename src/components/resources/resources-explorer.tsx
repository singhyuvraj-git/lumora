"use client";

import { useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { VideoResultsPanel } from "./video-results-panel";

interface OerLink {
  id: string;
  provider: string;
  description: string;
  url: string;
  linkNote: string;
}

type DifficultyOption = "ALL" | "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

const LANGUAGE_OPTIONS = [
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "ta", label: "Tamil" },
  { code: "te", label: "Telugu" },
  { code: "bn", label: "Bengali" },
  { code: "mr", label: "Marathi" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
] as const;

export function ResourcesExplorer({
  initialTopic,
  initialLevel,
  initialLinks,
}: {
  initialTopic: string;
  initialLevel: "SCHOOL" | "COLLEGE";
  initialLinks: OerLink[];
}) {
  // Draft form state — typing or tweaking selectors does NOT fire API calls
  // until the student explicitly clicks "Find resources" (or presses Enter).
  const [draftTopic, setDraftTopic] = useState(initialTopic);
  const [draftLevel, setDraftLevel] = useState<"SCHOOL" | "COLLEGE">(
    initialLevel
  );
  const [draftLanguage, setDraftLanguage] = useState<string>("en");
  const [draftDifficulty, setDraftDifficulty] =
    useState<DifficultyOption>("ALL");

  // Committed query state passed to VideoResultsPanel
  const [committed, setCommitted] = useState<{
    topic: string;
    level: "SCHOOL" | "COLLEGE";
    language: string;
    difficulty: DifficultyOption;
  }>({
    topic: initialTopic,
    level: initialLevel,
    language: "en",
    difficulty: "ALL",
  });

  const [links, setLinks] = useState<OerLink[]>(initialLinks);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanTopic = draftTopic.trim() || initialTopic;
    setCommitted({
      topic: cleanTopic,
      level: draftLevel,
      language: draftLanguage,
      difficulty: draftDifficulty,
    });

    try {
      const res = await apiFetch<{ links: OerLink[] }>(
        `/api/resources/links?topic=${encodeURIComponent(
          cleanTopic
        )}&level=${draftLevel}`
      );
      setLinks(res.links);
    } catch {
      // keep existing links on network error
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <Input
                  aria-label="Search topic for videos and textbooks"
                  placeholder="Enter a specific topic (e.g., Binary Search Trees, Photosynthesis)…"
                  value={draftTopic}
                  onChange={(e) => setDraftTopic(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Button type="submit" className="shrink-0">
                Find resources
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <Select
                value={draftLevel}
                onValueChange={(v) => setDraftLevel(v as "SCHOOL" | "COLLEGE")}
              >
                <SelectTrigger aria-label="Academic level">
                  <SelectValue placeholder="Academic level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SCHOOL">School (Classes 6–12)</SelectItem>
                  <SelectItem value="COLLEGE">College / University</SelectItem>
                </SelectContent>
              </Select>

              <Select value={draftLanguage} onValueChange={setDraftLanguage}>
                <SelectTrigger aria-label="Preferred video language">
                  <SelectValue placeholder="Preferred language" />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <SelectItem key={lang.code} value={lang.code}>
                      Language: {lang.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={draftDifficulty}
                onValueChange={(v) => setDraftDifficulty(v as DifficultyOption)}
              >
                <SelectTrigger aria-label="Learning difficulty">
                  <SelectValue placeholder="Difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Difficulty: Balanced</SelectItem>
                  <SelectItem value="BEGINNER">
                    Difficulty: Beginner (Basics)
                  </SelectItem>
                  <SelectItem value="INTERMEDIATE">
                    Difficulty: Intermediate
                  </SelectItem>
                  <SelectItem value="ADVANCED">
                    Difficulty: Advanced (In-depth)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </form>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="font-serif text-xl font-semibold text-ink">
          Educational Videos for &ldquo;{committed.topic}&rdquo;
        </h2>
        <VideoResultsPanel
          topic={committed.topic}
          level={committed.level}
          language={committed.language}
          difficulty={committed.difficulty}
        />
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-xl font-semibold text-ink">
          Trusted Open Educational Platforms
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {links.map((item) => (
            <Card key={item.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{item.provider}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted leading-relaxed">
                  {item.description}
                </p>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal hover:underline"
                >
                  {item.linkNote}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
