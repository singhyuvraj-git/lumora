"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AlertCircle, CheckCircle2, ExternalLink, Play, Video } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { formatSeconds } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface VideoItem {
  videoId: string;
  title: string;
  description: string;
  channelTitle: string;
  thumbnailUrl: string;
  videoUrl: string;
  embedUrl?: string;
  embeddable?: boolean;
  durationSec: number;
  viewCount: number;
  publishedAt: string;
}

interface VideoSearchApiResponse {
  status:
    | "ok"
    | "stale_cache"
    | "not_configured"
    | "quota_exceeded"
    | "api_error";
  query: string;
  fallbackSearchUrl: string;
  videos: VideoItem[];
  cached: boolean;
  fallback: boolean;
  message?: string;
}

export function VideoResultsPanel({
  topic,
  lessonId,
  level,
  language,
  difficulty,
  compact = false,
}: {
  topic: string;
  lessonId?: string;
  level?: "SCHOOL" | "COLLEGE";
  language?: string;
  difficulty?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "ALL";
  compact?: boolean;
}) {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [fallbackUrl, setFallbackUrl] = useState<string>(
    `https://www.youtube.com/results?search_query=${encodeURIComponent(
      `${topic} explained lecture`
    )}`
  );
  const [isCached, setIsCached] = useState(false);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setNoticeMsg(null);
      try {
        const qs = new URLSearchParams();
        if (topic) qs.set("topic", topic);
        if (lessonId) qs.set("lessonId", lessonId);
        if (level) qs.set("level", level);
        if (language) qs.set("language", language);
        if (difficulty && difficulty !== "ALL") qs.set("difficulty", difficulty);

        const res = await apiFetch<VideoSearchApiResponse>(
          `/api/resources/videos?${qs.toString()}`
        );
        if (!cancelled) {
          setVideos(res.videos ?? []);
          setIsCached(Boolean(res.cached));
          if (res.fallbackSearchUrl) {
            setFallbackUrl(res.fallbackSearchUrl);
          }
          setNoticeMsg(res.message ?? null);
        }
      } catch (err) {
        if (!cancelled) {
          setVideos([]);
          setNoticeMsg(
            err instanceof ApiClientError
              ? err.message
              : "Could not search educational videos right now. Open your level-tailored search directly on YouTube below."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [topic, lessonId, level, language, difficulty]);

  function recordVideoOpen(v: VideoItem) {
    apiFetch("/api/resources/videos", {
      method: "POST",
      json: { videoId: v.videoId, topic, lessonId },
    }).catch(() => {});
  }

  function handleVideoSelect(v: VideoItem) {
    recordVideoOpen(v);
    if (v.embeddable === false) {
      const targetUrl =
        v.videoUrl ||
        `https://www.youtube.com/watch?v=${encodeURIComponent(v.videoId)}`;
      window.open(targetUrl, "_blank", "noopener,noreferrer");
      return;
    }
    setActiveVideo(v);
  }

  if (loading) {
    return (
      <div
        className={
          compact
            ? "space-y-2.5"
            : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        }
      >
        <Skeleton className="h-36" />
        <Skeleton className="h-36" />
        {!compact && <Skeleton className="h-36" />}
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-paper-warm p-4 space-y-3 text-xs">
        <div className="flex items-start gap-2 text-ink">
          <AlertCircle className="h-4 w-4 text-saffron shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {noticeMsg ||
              `No embedded videos matched "${topic}". You can open a tailored search directly on YouTube below.`}
          </p>
        </div>
        <Button variant="secondary" size="sm" asChild>
          <a href={fallbackUrl} target="_blank" rel="noopener noreferrer">
            Search &ldquo;{topic}&rdquo; directly on YouTube
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {noticeMsg && (
        <div className="rounded-xl border border-saffron/40 bg-saffron-soft/60 px-3.5 py-2.5 text-xs text-ink flex flex-wrap items-center justify-between gap-2">
          <span>{noticeMsg}</span>
          <a
            href={fallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-teal hover:underline"
          >
            Search directly on YouTube
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      <div
        className={
          compact
            ? "space-y-2.5"
            : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        }
      >
        {videos.slice(0, compact ? 3 : 6).map((v) => {
          const watchUrl =
            v.videoUrl ||
            `https://www.youtube.com/watch?v=${encodeURIComponent(v.videoId)}`;
          const canEmbed = v.embeddable !== false;

          return (
            <div
              key={v.videoId}
              className="rounded-xl border border-border bg-surface hover:border-teal/40 transition-colors overflow-hidden flex flex-col group shadow-xs"
            >
              <button
                type="button"
                onClick={() => handleVideoSelect(v)}
                className="relative aspect-video w-full bg-ink/10 overflow-hidden cursor-pointer text-left"
              >
                <Image
                  src={v.thumbnailUrl}
                  alt={v.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 360px"
                  className="object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
                <div className="absolute inset-0 bg-ink/20 group-hover:bg-ink/35 transition-colors flex items-center justify-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface/95 text-teal shadow-sm">
                    {canEmbed ? (
                      <Play className="h-4 w-4 fill-current ml-0.5" />
                    ) : (
                      <ExternalLink className="h-4 w-4" />
                    )}
                  </span>
                </div>
                {v.durationSec > 0 && (
                  <span className="absolute bottom-2 right-2 rounded-md bg-ink/85 px-1.5 py-0.5 text-[10px] font-mono text-white">
                    {formatSeconds(v.durationSec)}
                  </span>
                )}
              </button>

              <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2.5">
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => handleVideoSelect(v)}
                    className="text-left text-xs font-semibold text-ink hover:text-teal line-clamp-2 leading-snug cursor-pointer"
                  >
                    {v.title}
                  </button>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
                    <span className="font-medium text-ink-soft truncate">
                      {v.channelTitle}
                    </span>
                    {v.viewCount > 0 && (
                      <span className="shrink-0">
                        {Intl.NumberFormat("en", {
                          notation: "compact",
                        }).format(v.viewCount)}{" "}
                        views
                      </span>
                    )}
                  </div>

                  {!compact && v.description && (
                    <p className="text-[11px] text-muted line-clamp-2 leading-relaxed">
                      {v.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1.5 border-t border-border/60 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleVideoSelect(v)}
                    className="inline-flex items-center gap-1 font-semibold text-teal hover:underline cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    {canEmbed ? "Watch embedded" : "Play on YouTube"}
                  </button>
                  <a
                    href={watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => recordVideoOpen(v)}
                    className="inline-flex items-center gap-1 text-muted hover:text-ink"
                  >
                    YouTube
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted">
          <div className="inline-flex items-center gap-1.5">
            {isCached && (
              <Badge variant="default" className="text-[10px] gap-1">
                <CheckCircle2 className="h-3 w-3 text-teal" />
                Cached (0 quota used)
              </Badge>
            )}
          </div>
          <a
            href={fallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-teal hover:underline"
          >
            Explore more results for &ldquo;{topic}&rdquo; directly on YouTube
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      <Dialog
        open={Boolean(activeVideo)}
        onOpenChange={(open) => {
          if (!open) setActiveVideo(null);
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base pr-6">
              <Video className="h-4 w-4 text-teal shrink-0" />
              <span className="line-clamp-1">{activeVideo?.title}</span>
            </DialogTitle>
          </DialogHeader>
          {activeVideo && (
            <div className="space-y-3 mt-2">
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-border bg-ink">
                <iframe
                  title={activeVideo.title}
                  src={
                    activeVideo.embedUrl ||
                    `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
                      activeVideo.videoId
                    )}?rel=0`
                  }
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span className="font-medium text-ink">
                  Channel: {activeVideo.channelTitle}
                </span>
                <a
                  href={
                    activeVideo.videoUrl ||
                    `https://www.youtube.com/watch?v=${encodeURIComponent(
                      activeVideo.videoId
                    )}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-teal hover:underline"
                >
                  Open on YouTube
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              {activeVideo.description && (
                <p className="text-xs text-muted leading-relaxed line-clamp-4 bg-paper-warm rounded-lg p-3 border border-border/60">
                  {activeVideo.description}
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
