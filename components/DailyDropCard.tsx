"use client";

import { useState } from "react";
import {
  Sparkles,
  ArrowRight,
  ExternalLink,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { DailyDrop } from "@/lib/dailyDrops";
import type { UserProfile } from "@/lib/types";
import { ROLE_META, PACE_META } from "@/lib/types";
import { ResourceBadge } from "./ResourceBadge";

interface DailyDropCardProps {
  drop: DailyDrop;
  alreadySaved: boolean;
  loading: boolean;
  error: string;
  profile: UserProfile;
  onBreakDown: (drop: DailyDrop) => void;
  onNextDrop: () => void;
  onOpenExisting: () => void;
}

export function DailyDropCard({
  drop,
  alreadySaved,
  loading,
  error,
  profile,
  onBreakDown,
  onNextDrop,
  onOpenExisting,
}: DailyDropCardProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <section
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="apple-card animate-fade-up mb-5 overflow-hidden rounded-3xl p-5 sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
            <Sparkles className="h-3 w-3" />
            Today’s 5-Min Drop
          </span>
          <ResourceBadge type={drop.type} />
          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
            {drop.source} · {drop.topic}
          </span>
        </div>

        <button
          type="button"
          onClick={onNextDrop}
          disabled={loading}
          className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text)] cursor-pointer disabled:opacity-50"
        >
          Next drop
          <ArrowRight
            className={`h-3.5 w-3.5 transition-transform ${
              hovered ? "translate-x-0.5" : ""
            }`}
          />
        </button>
      </div>

      <h2 className="text-[19px] font-semibold leading-snug tracking-tight text-[var(--text)] sm:text-[21px]">
        {drop.title}
      </h2>
      <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-[var(--text-secondary)]">
        {drop.hook}
      </p>

      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-[12px] text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {alreadySaved ? (
            <button
              type="button"
              onClick={onOpenExisting}
              className="flex h-9 items-center gap-1.5 rounded-full bg-emerald-500/15 px-4 text-[13px] font-medium text-emerald-700 dark:text-emerald-300 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              Open digest
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onBreakDown(drop)}
              disabled={loading}
              className="flex h-9 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-[13px] font-medium text-white transition-transform active:scale-[0.98] hover:opacity-90 cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Breaking it down...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Break it down
                </>
              )}
            </button>
          )}

          <a
            href={drop.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 text-[12.5px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text)]"
          >
            Open source
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <span className="text-[11px] text-[var(--text-secondary)]">
          Tailored for <strong className="font-medium text-[var(--text)]">{ROLE_META[profile.role].shortLabel}</strong> · {PACE_META[profile.pace].label}
        </span>
      </div>
    </section>
  );
}
