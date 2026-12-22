"use client";

import { Plus } from "lucide-react";
import { ROLE_META, type UserProfile } from "@/lib/types";
import { PACE_SHORT } from "@/lib/labels";

export type NavTab = "library" | "revise" | "jd" | "archive";

const TABS: Array<{ id: NavTab; label: string }> = [
  { id: "library", label: "Library" },
  { id: "revise", label: "Revise" },
  { id: "jd", label: "JD Check" },
  { id: "archive", label: "Archive" },
];

interface TopBarProps {
  tab: NavTab;
  onTab: (tab: NavTab) => void;
  reviewCount: number;
  profile: UserProfile;
  onOpenLens: () => void;
  streak: number;
  todayOpen: boolean;
  onToggleToday: () => void;
  dark: boolean;
  onToggleTheme: () => void;
  onAdd: () => void;
}

export function TopBar({
  tab,
  onTab,
  reviewCount,
  profile,
  onOpenLens,
  streak,
  todayOpen,
  onToggleToday,
  dark,
  onToggleTheme,
  onAdd,
}: TopBarProps) {
  const lens = `${ROLE_META[profile.role].shortLabel}, ${PACE_SHORT[profile.pace]}`;

  return (
    <header className="absolute inset-x-0 top-0 grid grid-cols-[1fr_auto_1fr] items-center gap-x-4 gap-y-2 px-[clamp(16px,2.4vw,34px)] py-[18px] max-[900px]:grid-cols-[auto_1fr]">
      <button
        type="button"
        onClick={() => onTab("library")}
        className="h-11 justify-self-start text-[20px] font-semibold tracking-[-0.035em]"
      >
        tldr.ai
      </button>

      <nav
        aria-label="Sections"
        className="flex gap-0.5 rounded-full bg-[var(--panel)] p-1 max-[900px]:col-span-full max-[900px]:row-start-2 max-[900px]:justify-self-center"
      >
        {TABS.map(({ id, label }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onTab(id)}
              aria-current={active ? "page" : undefined}
              className={`pill gap-1.5! px-[18px]! max-[900px]:px-[13px]! ${active ? "tone-main" : ""}`}
            >
              {label}
              {id === "revise" && reviewCount > 0 && (
                <span
                  aria-label={`${reviewCount} to review`}
                  className="text-[13px] tabular-nums opacity-70 max-[900px]:hidden"
                >
                  {reviewCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-2 justify-self-end">
        <button
          type="button"
          onClick={onOpenLens}
          aria-label={`Change how you learn: ${lens}`}
          className="pill tone-panel max-[1360px]:hidden"
        >
          {lens}
        </button>
        <button
          type="button"
          data-toggle
          onClick={onToggleToday}
          aria-expanded={todayOpen}
          aria-label={`${streak} day streak. Calendar and goals`}
          className="pill tone-panel"
        >
          <span
            className={`size-[9px] rounded-full ${streak ? "bg-[var(--gold)]" : "bg-[var(--mute)]"}`}
          />
          {streak}
          <span className="max-[1080px]:hidden">day streak</span>
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          className="round tone-panel"
        >
          <svg aria-hidden width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onAdd}
          aria-label="Add link"
          className="pill tone-main max-[900px]:w-12 max-[900px]:px-0!"
        >
          <Plus size={18} strokeWidth={2.2} />
          <span className="max-[900px]:hidden">Add link</span>
        </button>
      </div>
    </header>
  );
}
