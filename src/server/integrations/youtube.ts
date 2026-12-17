import "server-only";
import type { Difficulty, Prisma, StudentCategory } from "@prisma/client";
import { prisma } from "@/server/db";

export type VideoLanguageCode =
  | "en"
  | "hi"
  | "ta"
  | "te"
  | "bn"
  | "mr"
  | "es"
  | "fr";

export const VIDEO_LANGUAGE_LABELS: Record<VideoLanguageCode, string> = {
  en: "English",
  hi: "Hindi",
  ta: "Tamil",
  te: "Telugu",
  bn: "Bengali",
  mr: "Marathi",
  es: "Spanish",
  fr: "French",
};

const LANGUAGE_QUERY_SUFFIX: Record<VideoLanguageCode, string> = {
  en: "",
  hi: "in Hindi",
  ta: "in Tamil",
  te: "in Telugu",
  bn: "in Bengali",
  mr: "in Marathi",
  es: "en español",
  fr: "en français",
};

const DIFFICULTY_QUERY_MODIFIER: Record<Difficulty, string> = {
  BEGINNER: "basics step by step",
  INTERMEDIATE: "explained with examples",
  ADVANCED: "advanced in depth",
};

export interface RawYouTubeCandidate {
  videoId: string;
  title: string;
  description: string;
  channelTitle: string;
  thumbnailUrl: string;
  publishedAt: string;
  durationSec: number;
  viewCount: number;
  videoUrl?: string;
  embedUrl?: string;
  embeddable?: boolean;
}

export interface RankedYouTubeVideo extends RawYouTubeCandidate {
  videoUrl: string;
  embedUrl: string;
  embeddable: boolean;
  score: number;
}

export interface VideoQueryParams {
  topic: string;
  subject?: string;
  category: StudentCategory;
  schoolGrade?: number | null;
  collegeYear?: number | null;
  language?: string | null;
  difficulty?: Difficulty | null;
}

export interface YouTubeSearchResult {
  status:
    | "ok"
    | "stale_cache"
    | "not_configured"
    | "quota_exceeded"
    | "api_error";
  query: string;
  fallbackSearchUrl: string;
  videos: RankedYouTubeVideo[];
  cached: boolean;
  fallback: boolean;
  message?: string;
}

export const DEFAULT_TRUSTED_CHANNELS = [
  "Khan Academy",
  "NPTEL",
  "NPTEL-NOC IITM",
  "MIT OpenCourseWare",
  "CrashCourse",
  "3Blue1Brown",
  "Abdul Bari",
  "Neso Academy",
  "Gate Smashers",
  "Magnet Brains",
  "freeCodeCamp.org",
  "The Organic Chemistry Tutor",
];

const BROAD_PENALTY_TERMS = [
  "full course",
  "complete course",
  "playlist",
  "one shot",
  "#shorts",
];

export function normalizeVideoLanguage(
  lang?: string | null
): VideoLanguageCode {
  const clean = (lang ?? "en").trim().toLowerCase();
  if (clean in VIDEO_LANGUAGE_LABELS) {
    return clean as VideoLanguageCode;
  }
  return "en";
}

export function parseIsoDurationSeconds(iso: string): number {
  const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!m) return 0;
  const h = Number(m[1] || 0);
  const mins = Number(m[2] || 0);
  const secs = Number(m[3] || 0);
  return h * 3600 + mins * 60 + secs;
}

export function tokenizeTopic(topic: string): string[] {
  const stopWords = new Set([
    "the",
    "and",
    "for",
    "with",
    "into",
    "from",
    "class",
    "year",
  ]);
  return Array.from(
    new Set(
      topic
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((t) => t.length >= 2 && !stopWords.has(t))
    )
  );
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export function rankVideos(
  candidates: RawYouTubeCandidate[],
  topic: string,
  trustedChannels: string[] = DEFAULT_TRUSTED_CHANNELS
): RankedYouTubeVideo[] {
  const tokens = tokenizeTopic(topic);
  const trustedLower = new Set(trustedChannels.map((c) => c.toLowerCase()));

  const scored = candidates.map((v) => {
    let score = 0;
    const cleanTitle = decodeHtmlEntities(v.title);
    const cleanDesc = decodeHtmlEntities(v.description);
    const titleLower = cleanTitle.toLowerCase();
    const descLower = cleanDesc.toLowerCase();

    for (const tok of tokens) {
      if (titleLower.includes(tok)) score += 3;
      if (descLower.includes(tok)) score += 1;
    }

    const combined = `${titleLower} ${descLower}`;
    if (BROAD_PENALTY_TERMS.some((term) => combined.includes(term))) {
      score -= 4;
    }

    if (v.durationSec < 180) {
      score -= 3;
    } else if (v.durationSec >= 240 && v.durationSec <= 2100) {
      score += 2;
    } else if (v.durationSec > 5400) {
      score -= 2;
    }

    score += 0.5 * Math.log10(Math.max(1, v.viewCount));

    if (trustedLower.has(v.channelTitle.trim().toLowerCase())) {
      score += 2;
    }

    const encodedId = encodeURIComponent(v.videoId);
    return {
      ...v,
      title: cleanTitle,
      description: cleanDesc,
      videoUrl:
        v.videoUrl ?? `https://www.youtube.com/watch?v=${encodedId}`,
      embedUrl:
        v.embedUrl ??
        `https://www.youtube-nocookie.com/embed/${encodedId}?rel=0`,
      embeddable: v.embeddable ?? true,
      score: Number(score.toFixed(3)),
    };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, 6);
}

export function buildEducationalVideoQuery(params: VideoQueryParams): string {
  const cleanTopic = params.topic.trim();
  const cleanSub = params.subject?.trim() || "";
  const includeSub =
    cleanSub && !cleanTopic.toLowerCase().includes(cleanSub.toLowerCase())
      ? cleanSub
      : "";

  const levelPart =
    params.category === "SCHOOL"
      ? params.schoolGrade
        ? `class ${params.schoolGrade}`
        : "school"
      : "university lecture";

  const diffPart = params.difficulty
    ? DIFFICULTY_QUERY_MODIFIER[params.difficulty]
    : "explained";

  const langCode = normalizeVideoLanguage(params.language);
  const langPart = LANGUAGE_QUERY_SUFFIX[langCode];

  return [cleanTopic, levelPart, includeSub, diffPart, langPart]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildDirectYouTubeSearchUrl(params: VideoQueryParams): string {
  const query = buildEducationalVideoQuery(params);
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(
    query
  )}`;
}

function getCacheTtlMs(): number {
  const hours = Number(process.env.YOUTUBE_CACHE_TTL_HOURS || "24");
  const safeHours = Number.isFinite(hours) && hours > 0 ? hours : 24;
  return safeHours * 60 * 60 * 1000;
}

export async function searchEducationalVideos(
  params: VideoQueryParams
): Promise<YouTubeSearchResult> {
  const lang = normalizeVideoLanguage(params.language);
  const query = buildEducationalVideoQuery(params);
  const fallbackSearchUrl = buildDirectYouTubeSearchUrl(params);
  const cacheKey = `yt:v2:${lang}:${query.toLowerCase()}`;

  // 1. Free-first cache check before touching YouTube Data API quota
  const cachedRow = await prisma.resourceCache.findUnique({
    where: { key: cacheKey },
  });
  const staleVideos = cachedRow
    ? (cachedRow.payload as unknown as RankedYouTubeVideo[])
    : null;

  if (cachedRow && cachedRow.expiresAt.getTime() > Date.now() && staleVideos) {
    return {
      status: "ok",
      query,
      fallbackSearchUrl,
      videos: staleVideos,
      cached: true,
      fallback: false,
    };
  }

  // 2. Graceful fallback when API key is missing
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) {
    if (staleVideos && staleVideos.length > 0) {
      return {
        status: "stale_cache",
        query,
        fallbackSearchUrl,
        videos: staleVideos,
        cached: true,
        fallback: true,
        message:
          "YouTube video integration is not configured yet (YOUTUBE_API_KEY is unset). Showing previously cached videos.",
      };
    }
    return {
      status: "not_configured",
      query,
      fallbackSearchUrl,
      videos: [],
      cached: false,
      fallback: true,
      message:
        "YouTube video integration is not configured yet (YOUTUBE_API_KEY is unset). Use the tailored link below to search directly on YouTube.",
    };
  }

  // 3. Official YouTube Data API v3 search.list
  const searchUrl = new URL("https://www.googleapis.com/youtube/v3/search");
  searchUrl.searchParams.set("part", "snippet");
  searchUrl.searchParams.set("type", "video");
  searchUrl.searchParams.set("videoEmbeddable", "true");
  searchUrl.searchParams.set("safeSearch", "strict");
  searchUrl.searchParams.set("maxResults", "15");
  searchUrl.searchParams.set("relevanceLanguage", lang);
  searchUrl.searchParams.set("q", query);
  searchUrl.searchParams.set("key", apiKey);

  let searchRes: Response;
  try {
    searchRes = await fetch(searchUrl.toString(), {
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    if (staleVideos && staleVideos.length > 0) {
      return {
        status: "stale_cache",
        query,
        fallbackSearchUrl,
        videos: staleVideos,
        cached: true,
        fallback: true,
        message:
          "YouTube Data API is temporarily unreachable; showing cached educational videos.",
      };
    }
    return {
      status: "api_error",
      query,
      fallbackSearchUrl,
      videos: [],
      cached: false,
      fallback: true,
      message:
        "Could not connect to YouTube Data API right now. Open your level-tailored search directly on YouTube below.",
    };
  }

  if (!searchRes.ok) {
    const bodyText = await searchRes.text().catch(() => "");
    const lowerBody = bodyText.toLowerCase();
    const isQuota =
      searchRes.status === 429 ||
      (searchRes.status === 403 &&
        (lowerBody.includes("quota") || lowerBody.includes("ratelimit")));

    if (staleVideos && staleVideos.length > 0) {
      return {
        status: "stale_cache",
        query,
        fallbackSearchUrl,
        videos: staleVideos,
        cached: true,
        fallback: true,
        message: isQuota
          ? "YouTube API daily quota was reached; showing cached video recommendations."
          : "YouTube API is temporarily unavailable; showing cached video recommendations.",
      };
    }

    return {
      status: isQuota ? "quota_exceeded" : "api_error",
      query,
      fallbackSearchUrl,
      videos: [],
      cached: false,
      fallback: true,
      message: isQuota
        ? "YouTube API free daily quota has been reached. Use the tailored link below to open your academic-level results directly on YouTube."
        : `YouTube Data API is temporarily unavailable (HTTP ${searchRes.status}). Open your tailored search directly on YouTube below.`,
    };
  }

  const searchJson = (await searchRes.json()) as {
    items?: {
      id?: { videoId?: string };
      snippet?: {
        title?: string;
        description?: string;
        channelTitle?: string;
        publishedAt?: string;
        thumbnails?: {
          high?: { url?: string };
          medium?: { url?: string };
          default?: { url?: string };
        };
      };
    }[];
  };

  const items = (searchJson.items ?? []).filter((i) => i.id?.videoId);
  if (items.length === 0) {
    return {
      status: "ok",
      query,
      fallbackSearchUrl,
      videos: [],
      cached: false,
      fallback: false,
    };
  }

  // 4. Enrich duration, view count, and embeddable status via videos.list
  const ids = items.map((i) => i.id!.videoId!).join(",");
  const detailsUrl = new URL("https://www.googleapis.com/youtube/v3/videos");
  detailsUrl.searchParams.set("part", "contentDetails,statistics,status");
  detailsUrl.searchParams.set("id", ids);
  detailsUrl.searchParams.set("key", apiKey);

  const detailsMap = new Map<
    string,
    { durationSec: number; viewCount: number; embeddable: boolean }
  >();

  try {
    const detailsRes = await fetch(detailsUrl.toString(), {
      signal: AbortSignal.timeout(15_000),
    });
    if (detailsRes.ok) {
      const detailsJson = (await detailsRes.json()) as {
        items?: {
          id: string;
          contentDetails?: { duration?: string };
          statistics?: { viewCount?: string };
          status?: { embeddable?: boolean };
        }[];
      };
      for (const d of detailsJson.items ?? []) {
        detailsMap.set(d.id, {
          durationSec: parseIsoDurationSeconds(
            d.contentDetails?.duration ?? ""
          ),
          viewCount: Number(d.statistics?.viewCount ?? 0),
          embeddable: d.status?.embeddable !== false,
        });
      }
    }
  } catch {
    // Non-fatal: proceed with search snippet metadata if enrichment times out
  }

  const candidates: RawYouTubeCandidate[] = items.map((item) => {
    const vid = item.id!.videoId!;
    const meta = detailsMap.get(vid) ?? {
      durationSec: 600,
      viewCount: 1000,
      embeddable: true,
    };
    const encodedId = encodeURIComponent(vid);
    return {
      videoId: vid,
      title: item.snippet?.title ?? "Educational Video",
      description: item.snippet?.description ?? "",
      channelTitle: item.snippet?.channelTitle ?? "Educational Channel",
      thumbnailUrl:
        item.snippet?.thumbnails?.medium?.url ??
        item.snippet?.thumbnails?.high?.url ??
        item.snippet?.thumbnails?.default?.url ??
        `https://i.ytimg.com/vi/${encodedId}/mqdefault.jpg`,
      publishedAt: item.snippet?.publishedAt ?? "",
      durationSec: meta.durationSec,
      viewCount: meta.viewCount,
      videoUrl: `https://www.youtube.com/watch?v=${encodedId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${encodedId}?rel=0`,
      embeddable: meta.embeddable,
    };
  });

  const ranked = rankVideos(candidates, params.topic);
  const ttlMs = getCacheTtlMs();

  await prisma.resourceCache.upsert({
    where: { key: cacheKey },
    update: {
      payload: ranked as unknown as Prisma.InputJsonValue,
      expiresAt: new Date(Date.now() + ttlMs),
    },
    create: {
      key: cacheKey,
      payload: ranked as unknown as Prisma.InputJsonValue,
      expiresAt: new Date(Date.now() + ttlMs),
    },
  });

  return {
    status: "ok",
    query,
    fallbackSearchUrl,
    videos: ranked,
    cached: false,
    fallback: false,
  };
}
