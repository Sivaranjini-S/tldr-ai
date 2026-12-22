"use client";

import { useRef, useState, type FormEvent } from "react";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { PACE_META, type GoalItem, type UserProfile } from "@/lib/types";
import { ROLE_AUDIENCE } from "@/lib/labels";
import { todayKey } from "@/lib/url";
import { useOverlay } from "./useOverlay";

interface TodayPanelProps {
  streak: number;
  streakDates: string[];
  goals: GoalItem[];
  profile: UserProfile;
  onClose: () => void;
  onAddGoal: (text: string) => void;
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
  onOpenLens: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
}

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

export function TodayPanel({
  streak,
  streakDates,
  goals,
  profile,
  onClose,
  onAddGoal,
  onToggleGoal,
  onDeleteGoal,
  onOpenLens,
  onExport,
  onImport,
}: TodayPanelProps) {
  const panel = useRef<HTMLElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [monthOffset, setMonthOffset] = useState(0);
  const [goalText, setGoalText] = useState("");
  useOverlay(panel, { onClose, closeOutside: true });

  const now = new Date();
  const today = todayKey(now);
  const year = now.getFullYear();
  const month = new Date(year, now.getMonth() + monthOffset, 1);
  const dayCount = new Date(year, now.getMonth() + monthOffset + 1, 0).getDate();
  const learned = new Set(streakDates);
  const todaysGoals = goals.filter((g) => g.dateKey === today);

  function addGoal(e: FormEvent) {
    e.preventDefault();
    const text = goalText.trim();
    if (!text) return;
    onAddGoal(text);
    setGoalText("");
  }

  return (
    <section
      ref={panel}
      role="dialog"
      aria-label="Streak and goals"
      tabIndex={-1}
      className="rise absolute top-[74px] right-[clamp(12px,2.4vw,34px)] z-10 max-h-[calc(100%-92px)] w-[min(364px,calc(100%-24px))] overflow-y-auto rounded-[30px] bg-[var(--panel)] p-[26px] shadow-[0_30px_90px_rgba(0,0,0,.45)] outline-none"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-[26px] font-semibold tracking-[-0.035em]">
          {streak ? `${streak}-day streak` : "Start a streak"}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="round tone-quiet -my-2 -mr-2.5"
        >
          <X size={20} strokeWidth={1.7} />
        </button>
      </div>

      <div className="mt-3.5 mb-1 flex items-center justify-between">
        <span className="text-[15px] font-medium">
          {month.toLocaleString("en-US", { month: "long", year: "numeric" })}
        </span>
        <span className="-mr-2.5 flex">
          <button
            type="button"
            onClick={() => setMonthOffset((m) => m - 1)}
            aria-label="Previous month"
            className="round tone-quiet"
          >
            <ChevronLeft size={18} strokeWidth={1.9} />
          </button>
          <button
            type="button"
            onClick={() => setMonthOffset((m) => m + 1)}
            aria-label="Next month"
            className="round tone-quiet"
          >
            <ChevronRight size={18} strokeWidth={1.9} />
          </button>
        </span>
      </div>
      <div className="grid grid-cols-7 justify-items-center gap-[3px] text-[14px] tabular-nums">
        {WEEKDAYS.map((day, i) => (
          <span key={i} aria-hidden className="grid size-9 place-items-center text-[var(--mute)]">
            {day}
          </span>
        ))}
        {Array.from({ length: dayCount }, (_, i) => {
          const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
          const key = todayKey(date);
          const done = learned.has(key);
          const isToday = key === today;
          return (
            <span
              key={key}
              style={i === 0 ? { gridColumnStart: date.getDay() + 1 } : undefined}
              className={`grid size-9 place-items-center rounded-full ${
                done ? "bg-[var(--gold)] text-[var(--gold-ink)]" : ""
              } ${done || isToday ? "font-semibold" : ""} ${
                isToday
                  ? "shadow-[0_0_0_2px_var(--panel),0_0_0_4px_var(--gold)]"
                  : ""
              }`}
            >
              {i + 1}
              {done && <span className="sr-only">, learned</span>}
            </span>
          );
        })}
      </div>

      <hr className="my-5 border-[var(--line)]" />

      <div className="flex items-baseline justify-between">
        <h2 className="section-title">Goals for today</h2>
        {todaysGoals.length > 0 && (
          <span className="text-[15px] text-[var(--mute)]">
            {todaysGoals.filter((g) => g.done).length} of {todaysGoals.length}
          </span>
        )}
      </div>
      <div className="mt-2.5 mb-3">
        {todaysGoals.length === 0 && (
          <p className="py-1.5 text-[15px] text-[var(--mute)]">No goals yet. Start small.</p>
        )}
        {todaysGoals.map((goal) => (
          <div key={goal.id} className="flex items-center">
            <button
              type="button"
              onClick={() => onToggleGoal(goal.id)}
              aria-pressed={goal.done}
              className={`flex min-h-11 min-w-0 flex-1 items-center gap-3 py-1.5 text-left text-[16px] ${
                goal.done ? "text-[var(--mute)] line-through" : ""
              }`}
            >
              <span
                className={`grid size-5 flex-none place-items-center rounded-full border-[1.5px] ${
                  goal.done
                    ? "border-[var(--gold)] bg-[var(--gold)] text-[var(--gold-ink)]"
                    : "border-[var(--mute)]"
                }`}
              >
                {goal.done && <Check size={13} strokeWidth={3} />}
              </span>
              <span className="min-w-0 [overflow-wrap:anywhere]">{goal.text}</span>
            </button>
            <button
              type="button"
              onClick={() => onDeleteGoal(goal.id)}
              aria-label={`Remove ${goal.text}`}
              className="round tone-quiet -mr-3 text-[var(--mute)]"
            >
              <X size={16} strokeWidth={2} />
            </button>
          </div>
        ))}
      </div>
      <form onSubmit={addGoal} className="flex gap-2">
        <input
          aria-label="New goal"
          value={goalText}
          onChange={(e) => setGoalText(e.target.value)}
          placeholder="Add a tiny goal"
          className="field h-[46px] min-w-0 rounded-full!"
        />
        <button type="submit" className="pill tone-main h-[46px]! px-[18px]!">
          Add
        </button>
      </form>

      <div className="mt-5 -mb-3 text-[15px]">
        <button type="button" onClick={onOpenLens} className="row min-h-12!">
          <span>
            For {ROLE_AUDIENCE[profile.role]}, {PACE_META[profile.pace].label}
          </span>
          <span className="font-medium text-[var(--gold)]">Change</span>
        </button>
        <div className="flex items-center justify-between">
          <span>Backup</span>
          <span className="-mr-3 flex font-medium text-[var(--gold)]">
            <button type="button" onClick={onExport} className="pill tone-quiet px-3!">
              Export
            </button>
            <button
              type="button"
              onClick={() => file.current?.click()}
              className="pill tone-quiet px-3!"
            >
              Import
            </button>
          </span>
          <input
            ref={file}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const picked = e.target.files?.[0];
              if (picked) onImport(picked);
              e.target.value = "";
            }}
          />
        </div>
      </div>
    </section>
  );
}
