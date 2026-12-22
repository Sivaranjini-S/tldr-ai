import type { AppData } from "./types";

const STORAGE_KEY = "tldr_ai_data_v1";

/** Runs in the page head: the room is dark unless the reader chose otherwise. */
export const THEME_SCRIPT = `(function(){try{var t=(JSON.parse(localStorage.getItem("${STORAGE_KEY}"))||{}).theme;if(t==="light")document.documentElement.classList.remove("dark")}catch(e){}})()`;

export const EMPTY_DATA: AppData = {
  items: [],
  goals: [],
  streakDates: [],
  theme: "dark",
  profile: {
    role: "builder",
    pace: "5m",
    onboarded: false,
  },
  jdChecks: [],
};

/** Fills in anything missing from saved or imported data. */
function normalize(parsed: Partial<AppData>, fallback: AppData): AppData {
  const rawProfile = parsed.profile;
  const role =
    rawProfile?.role === "builder" ||
    rawProfile?.role === "product" ||
    rawProfile?.role === "switcher" ||
    rawProfile?.role === "founder"
      ? rawProfile.role
      : fallback.profile.role;
  const pace =
    rawProfile?.pace === "2m" ||
    rawProfile?.pace === "5m" ||
    rawProfile?.pace === "10m"
      ? rawProfile.pace
      : fallback.profile.pace;

  return {
    items: Array.isArray(parsed.items) ? parsed.items : [],
    goals: Array.isArray(parsed.goals) ? parsed.goals : [],
    streakDates: Array.isArray(parsed.streakDates) ? parsed.streakDates : [],
    // Older data may say "system", which was only ever a default. The room is dark by default.
    theme:
      parsed.theme === "light" || parsed.theme === "dark" ? parsed.theme : fallback.theme,
    profile: {
      role,
      pace,
      onboarded: Boolean(rawProfile?.onboarded ?? fallback.profile.onboarded),
    },
    jdChecks: Array.isArray(parsed.jdChecks) ? parsed.jdChecks : fallback.jdChecks,
  };
}

export function loadAppData(): AppData {
  if (typeof window === "undefined") return EMPTY_DATA;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_DATA;
    return normalize(JSON.parse(raw) as Partial<AppData>, EMPTY_DATA);
  } catch {
    return EMPTY_DATA;
  }
}

/** Reads a backup file. Returns null when it isn't a tldr.ai backup. */
export function parseBackup(text: string, current: AppData): AppData | null {
  try {
    const parsed = JSON.parse(text) as Partial<AppData> | null;
    return parsed && Array.isArray(parsed.items) ? normalize(parsed, current) : null;
  } catch {
    return null;
  }
}

export function saveAppData(data: AppData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function exportAppData(data: AppData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tldr-ai-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
