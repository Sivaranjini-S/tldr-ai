import type { DailyPace, LearnerRole, ResourceType } from "./types";

export const TYPE_LABEL: Record<ResourceType, string> = {
  youtube: "YouTube video",
  short: "Short",
  article: "Article",
  reel: "Reel",
  x: "X post",
};

/** Reads after "for", as in "Why it matters for builders". */
export const ROLE_AUDIENCE: Record<LearnerRole, string> = {
  builder: "builders",
  product: "product and ops",
  switcher: "career switchers",
  founder: "founders",
};

export const PACE_SHORT: Record<DailyPace, string> = {
  "2m": "2 min",
  "5m": "5 min",
  "10m": "10 min",
};
