import type { ResourceType } from "./types";

export function detectResourceType(rawUrl: string): ResourceType {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    const path = url.pathname.toLowerCase();

    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtu.be") {
      if (path.startsWith("/shorts/")) return "short";
      return "youtube";
    }
    if (host === "x.com" || host === "twitter.com" || host === "mobile.twitter.com") {
      return "x";
    }
    if (host === "instagram.com" || host === "m.instagram.com") {
      return "reel";
    }
    return "article";
  } catch {
    return "article";
  }
}

export function extractDomain(rawUrl: string): string {
  try {
    const url = new URL(rawUrl.trim());
    return url.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "link";
  }
}

export function extractYouTubeId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "youtu.be") {
      return url.pathname.slice(1).split("/")[0] || null;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = url.searchParams.get("v");
      if (v) return v;
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") {
        return parts[1] || null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function getResourceLabel(type: ResourceType): string {
  switch (type) {
    case "youtube":
      return "YouTube";
    case "short":
      return "Short";
    case "x":
      return "X Post";
    case "reel":
      return "Reel";
    default:
      return "Article";
  }
}

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function computeCurrentStreak(streakDates: string[]): number {
  const set = new Set(streakDates);
  const cursor = new Date();
  // If today isn't logged yet, allow counting from yesterday so streak doesn't look broken mid-day
  if (!set.has(todayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let count = 0;
  while (set.has(todayKey(cursor))) {
    count += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}
