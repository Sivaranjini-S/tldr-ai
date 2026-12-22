"use client";

import { useState } from "react";
import {
  X,
  ExternalLink,
  CheckCircle2,
  Circle,
  Archive,
  RotateCcw,
  Trash2,
  Lightbulb,
  Sparkles,
  Clock,
} from "lucide-react";
import { ROLE_META, type LearningItem } from "@/lib/types";
import { extractYouTubeId } from "@/lib/url";
import { ResourceBadge } from "./ResourceBadge";

interface FocusDrawerProps {
  item: LearningItem | null;
  onClose: () => void;
  onToggleComplete: (id: string) => void;
  onToggleArchive: (id: string) => void;
  onDelete: (id: string) => void;
}

export function FocusDrawer({
  item,
  onClose,
  onToggleComplete,
  onToggleArchive,
  onDelete,
}: FocusDrawerProps) {
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});

  if (!item) return null;

  const videoId =
    item.type === "youtube" || item.type === "short"
      ? extractYouTubeId(item.url)
      : null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div
        className="absolute inset-0 bg-black/35 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="animate-fade-up relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-6 py-4">
          <div className="flex items-center gap-2">
            <ResourceBadge type={item.type} />
            <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
              {item.topic}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
              <Clock className="h-3 w-3" />
              {item.estimatedTime}
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close reader"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <h1 className="text-[24px] font-semibold leading-snug tracking-tight text-[var(--text)]">
            {item.title}
          </h1>

          {/* Media / Source Preview */}
          <div className="mt-5">
            {videoId ? (
              <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-black aspect-video">
                <iframe
                  src={`https://www.youtube.com/embed/${videoId}`}
                  title={item.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : item.url ? (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3.5 transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                    Original Source
                  </p>
                  <p className="truncate text-[13px] font-medium text-[var(--text)]">
                    {item.domain}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--text)] shadow-sm">
                  Open Original
                  <ExternalLink className="h-3.5 w-3.5" />
                </span>
              </a>
            ) : null}
          </div>

          {/* TL;DR */}
          {item.tldr && (
            <section className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--accent-soft)] p-4">
              <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                <Sparkles className="h-3.5 w-3.5" />
                In One Line
              </p>
              <p className="text-[15px] font-medium leading-relaxed text-[var(--text)]">
                {item.tldr}
              </p>
            </section>
          )}

          {/* Key Takeaways */}
          {item.bullets.length > 0 && (
            <section className="mt-6">
              <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Key Takeaways
              </h2>
              <ul className="space-y-2.5">
                {item.bullets.map((b, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-[15px] leading-relaxed text-[var(--text)]"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Everyday Analogy */}
          {item.analogy && (
            <section className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
              <p className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-[var(--text)]">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                Everyday Analogy
              </p>
              <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
                {item.analogy}
              </p>
            </section>
          )}

          {/* Why It Matters */}
          {item.whyItMatters && (
            <section className="mt-6">
              <h2 className="mb-1.5 text-[13px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Why It Matters{item.tailoredFor ? ` · For ${ROLE_META[item.tailoredFor].shortLabel}` : " For AI Systems"}
              </h2>
              <p className="text-[14px] leading-relaxed text-[var(--text)]">
                {item.whyItMatters}
              </p>
            </section>
          )}

          {/* Flip-Cards Preview */}
          {item.flashcards.length > 0 && (
            <section className="mt-7">
              <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Quick Recall (Tap to Flip)
              </h2>
              <div className="space-y-2.5">
                {item.flashcards.map((card) => {
                  const flipped = Boolean(flippedIds[card.id]);
                  return (
                    <button
                      key={card.id}
                      onClick={() =>
                        setFlippedIds((prev) => ({
                          ...prev,
                          [card.id]: !prev[card.id],
                        }))
                      }
                      className="apple-card w-full rounded-2xl p-4 text-left transition-all hover:border-[var(--border-strong)] cursor-pointer"
                    >
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                        {flipped ? "Answer" : "Question"}
                      </p>
                      <p className="text-[14px] leading-relaxed text-[var(--text)]">
                        {flipped ? card.answer : card.question}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {videoId && item.url && (
            <div className="mt-6">
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)]"
              >
                Open on YouTube
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>

        {/* Sticky Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-6 py-4">
          <button
            onClick={() => onToggleComplete(item.id)}
            className={`flex h-10 items-center gap-2 rounded-full px-5 text-[13px] font-medium transition-all cursor-pointer ${
              item.completed
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "bg-[var(--text)] text-[var(--bg)] hover:opacity-90"
            }`}
          >
            {item.completed ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Learned
              </>
            ) : (
              <>
                <Circle className="h-4 w-4" />
                Mark as Learned
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onToggleArchive(item.id);
                onClose();
              }}
              className="flex h-10 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-4 text-[13px] font-medium text-[var(--text)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              {item.archived ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore
                </>
              ) : (
                <>
                  <Archive className="h-3.5 w-3.5" />
                  Archive
                </>
              )}
            </button>
            <button
              onClick={() => {
                onDelete(item.id);
                onClose();
              }}
              aria-label="Delete item"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] text-[var(--text-secondary)] hover:border-red-500/40 hover:text-red-500 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
