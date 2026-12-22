import type { AppData } from "./types";

const STORAGE_KEY = "tldr_ai_data_v1";

export const EMPTY_DATA: AppData = {
  items: [],
  goals: [],
  streakDates: [],
  theme: "system",
  profile: {
    role: "builder",
    pace: "5m",
    onboarded: false,
  },
  jdChecks: [],
};

export function loadAppData(): AppData {
  if (typeof window === "undefined") return EMPTY_DATA;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_DATA;
    const parsed = JSON.parse(raw) as Partial<AppData>;
    const rawProfile = parsed.profile;
    const role =
      rawProfile?.role === "builder" ||
      rawProfile?.role === "product" ||
      rawProfile?.role === "switcher" ||
      rawProfile?.role === "founder"
        ? rawProfile.role
        : "builder";
    const pace =
      rawProfile?.pace === "2m" ||
      rawProfile?.pace === "5m" ||
      rawProfile?.pace === "10m"
        ? rawProfile.pace
        : "5m";

    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      streakDates: Array.isArray(parsed.streakDates) ? parsed.streakDates : [],
      theme:
        parsed.theme === "light" || parsed.theme === "dark" || parsed.theme === "system"
          ? parsed.theme
          : "system",
      profile: {
        role,
        pace,
        onboarded: Boolean(rawProfile?.onboarded),
      },
      jdChecks: Array.isArray(parsed.jdChecks) ? parsed.jdChecks : [],
    };
  } catch {
    return EMPTY_DATA;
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
