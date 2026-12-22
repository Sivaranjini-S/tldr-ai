"use client";

import { useMemo, useState } from "react";
import { RotateCw, Check, RefreshCcw, Layers } from "lucide-react";
import type { LearningItem } from "@/lib/types";

interface ReviseViewProps {
  items: LearningItem[];
  onRateCard: (itemId: string, cardId: string, status: "review" | "mastered") => void;
}

export function ReviseView({ items, onRateCard }: ReviseViewProps) {
  const [filter, setFilter] = useState<"all" | "review" | "mastered">("all");
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const cards = useMemo(() => {
    const flat = items.flatMap((item) =>
      item.flashcards.map((card) => ({
        ...card,
        itemId: item.id,
        itemTitle: item.title,
        topic: item.topic,
      }))
    );
    if (filter === "all") return flat;
    if (filter === "review") return flat.filter((c) => c.status !== "mastered");
    return flat.filter((c) => c.status === "mastered");
  }, [items, filter]);

  const safeIndex = cards.length > 0 ? index % cards.length : 0;
  const activeCard = cards[safeIndex];

  function handleRate(status: "review" | "mastered") {
    if (!activeCard) return;
    onRateCard(activeCard.itemId, activeCard.id, status);
    setFlipped(false);
    setIndex((i) => i + 1);
  }

  return (
    <div className="mx-auto max-w-xl py-4">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--text)]">
            Revise
          </h1>
          <p className="text-[13px] text-[var(--text-secondary)]">
            Quick flip-cards generated automatically from the links you add.
          </p>
        </div>

        <div className="flex items-center rounded-full border border-[var(--border)] bg-[var(--surface-muted)] p-1">
          {(["all", "review", "mastered"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setFilter(tab);
                setIndex(0);
                setFlipped(false);
              }}
              className={`rounded-full px-3 py-1 text-[12px] font-medium capitalize transition-all cursor-pointer ${
                filter === tab
                  ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text)]"
              }`}
            >
              {tab === "review" ? "To Review" : tab}
            </button>
          ))}
        </div>
      </div>

      {!activeCard ? (
        <div className="apple-card flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Layers className="h-6 w-6" />
          </div>
          <h2 className="text-[17px] font-semibold text-[var(--text)]">
            {filter === "all"
              ? "No flip-cards yet"
              : filter === "review"
                ? "All caught up!"
                : "Nothing mastered yet"}
          </h2>
          <p className="mt-1.5 max-w-xs text-[13px] text-[var(--text-secondary)]">
            {filter === "all"
              ? "Add your first link and tldr.ai will automatically create plain-English flip-cards here."
              : filter === "review"
                ? "You’ve reviewed every card in your deck."
                : "Tap ‘Got it’ on a card to mark it mastered."}
          </p>
        </div>
      ) : (
        <div>
          <p className="mb-3 text-center text-[12px] font-medium text-[var(--text-secondary)]">
            Card {safeIndex + 1} of {cards.length} · {activeCard.topic}
          </p>

          <button
            onClick={() => setFlipped((f) => !f)}
            className="apple-card flex min-h-[260px] w-full flex-col justify-between rounded-3xl p-7 text-left transition-all hover:border-[var(--border-strong)] cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                {flipped ? "Answer" : "Question"}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                <RotateCw className="h-3 w-3" />
                Tap to flip
              </span>
            </div>

            <p className="my-6 text-[20px] font-medium leading-snug tracking-tight text-[var(--text)]">
              {flipped ? activeCard.answer : activeCard.question}
            </p>

            <p className="truncate text-[12px] text-[var(--text-secondary)]">
              From: {activeCard.itemTitle}
            </p>
          </button>

          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              onClick={() => handleRate("review")}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[13px] font-medium text-[var(--text)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <RefreshCcw className="h-4 w-4 text-amber-500" />
              Still shaky
            </button>
            <button
              onClick={() => handleRate("mastered")}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[var(--text)] text-[13px] font-medium text-[var(--bg)] hover:opacity-90 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
