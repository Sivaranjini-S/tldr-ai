"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Plus,
  Check,
  Trash2,
} from "lucide-react";
import type { GoalItem } from "@/lib/types";
import { computeCurrentStreak, todayKey } from "@/lib/url";

interface StreakSidebarProps {
  streakDates: string[];
  goals: GoalItem[];
  onAddGoal: (text: string) => void;
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
}

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

export function StreakSidebar({
  streakDates,
  goals,
  onAddGoal,
  onToggleGoal,
  onDeleteGoal,
}: StreakSidebarProps) {
  const [monthOffset, setMonthOffset] = useState(0);
  const [goalText, setGoalText] = useState("");
  const [nowDate, setNowDate] = useState<Date | null>(null);

  useEffect(() => {
    setNowDate(new Date());
  }, []);

  const today = nowDate ? todayKey(nowDate) : "";
  const streakCount = useMemo(
    () => (nowDate ? computeCurrentStreak(streakDates) : 0),
    [streakDates, nowDate]
  );
  const streakSet = useMemo(() => new Set(streakDates), [streakDates]);

  const calendar = useMemo(() => {
    if (!nowDate) return { label: "", cells: [] as Array<{ day: number; key: string } | null> };
    const base = new Date(nowDate.getTime());
    base.setDate(1);
    base.setMonth(base.getMonth() + monthOffset);
    const year = base.getFullYear();
    const month = base.getMonth();
    const firstDayOfWeek = base.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const label = base.toLocaleString("en-US", { month: "short", year: "numeric" });

    const cells: Array<{ day: number; key: string } | null> = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const m = String(month + 1).padStart(2, "0");
      const dayStr = String(d).padStart(2, "0");
      cells.push({ day: d, key: `${year}-${m}-${dayStr}` });
    }
    return { label, cells };
  }, [monthOffset, nowDate]);

  const todaysGoals = today ? goals.filter((g) => g.dateKey === today) : [];

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = goalText.trim();
    if (!trimmed) return;
    onAddGoal(trimmed);
    setGoalText("");
  }

  return (
    <aside className="flex w-full flex-col gap-4 lg:w-72 lg:shrink-0">
      {/* Streak Calendar */}
      <div className="apple-card rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame
              className={`h-4 w-4 ${
                streakCount > 0 ? "text-orange-500" : "text-[var(--text-secondary)]"
              }`}
              strokeWidth={2.2}
            />
            <span className="text-[14px] font-semibold tracking-tight text-[var(--text)]">
              Streak
            </span>
            {streakCount > 0 && (
              <span className="rounded-full bg-orange-500/10 px-2 py-0.5 text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                {streakCount}d
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMonthOffset((m) => m - 1)}
              aria-label="Previous month"
              className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setMonthOffset((m) => m + 1)}
              aria-label="Next month"
              className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <p className="mb-2.5 text-center text-[12px] font-medium text-[var(--accent)]">
          {calendar.label}
        </p>

        <div className="grid grid-cols-7 gap-y-1 text-center">
          {WEEKDAYS.map((w, i) => (
            <span
              key={`${w}-${i}`}
              className="pb-1 text-[10px] font-medium text-[var(--text-secondary)]"
            >
              {w}
            </span>
          ))}
          {calendar.cells.map((cell, idx) => {
            if (!cell) return <span key={`empty-${idx}`} />;
            const isToday = cell.key === today;
            const isDone = streakSet.has(cell.key);
            return (
              <div
                key={cell.key}
                className="flex items-center justify-center py-0.5"
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-medium transition-colors ${
                    isDone
                      ? "bg-[var(--accent)] text-white"
                      : isToday
                        ? "border border-[var(--accent)] text-[var(--accent)]"
                        : "text-[var(--text-secondary)]"
                  }`}
                >
                  {cell.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Goals for Today */}
      <div className="apple-card rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[14px] font-semibold tracking-tight text-[var(--text)]">
            Goals for today
          </span>
          {todaysGoals.length > 0 && (
            <span className="text-[11px] text-[var(--text-secondary)]">
              {todaysGoals.filter((g) => g.done).length}/{todaysGoals.length}
            </span>
          )}
        </div>

        <form onSubmit={handleAdd} className="mb-3 flex items-center gap-2">
          <input
            type="text"
            value={goalText}
            onChange={(e) => setGoalText(e.target.value)}
            placeholder="Add a tiny goal..."
            className="h-9 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-[13px] text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Add goal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-white transition-opacity hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </form>

        {todaysGoals.length === 0 ? (
          <p className="py-2 text-center text-[12px] text-[var(--text-secondary)]">
            No goals yet. Start small.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {todaysGoals.map((goal) => (
              <li
                key={goal.id}
                className="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-[var(--surface-muted)]"
              >
                <button
                  onClick={() => onToggleGoal(goal.id)}
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                    goal.done
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--border-strong)]"
                  }`}
                >
                  {goal.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                </button>
                <span
                  className={`flex-1 text-[13px] leading-snug ${
                    goal.done
                      ? "text-[var(--text-secondary)] line-through"
                      : "text-[var(--text)]"
                  }`}
                >
                  {goal.text}
                </span>
                <button
                  onClick={() => onDeleteGoal(goal.id)}
                  aria-label="Remove goal"
                  className="opacity-0 transition-opacity group-hover:opacity-100 text-[var(--text-secondary)] hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
