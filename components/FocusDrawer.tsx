"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import type { LearningItem } from "@/lib/types";
import { extractYouTubeId } from "@/lib/url";
import { cardBack } from "@/lib/gallery/paint";
import { ROLE_AUDIENCE, TYPE_LABEL } from "@/lib/labels";
import { Drawer } from "./Drawer";

interface FocusDrawerProps {
  item: LearningItem;
  seed: string;
  onClose: () => void;
  onToggleComplete: () => void;
  onToggleArchive: () => void;
  onDelete: () => void;
}

export function FocusDrawer({
  item,
  seed,
  onClose,
  onToggleComplete,
  onToggleArchive,
  onDelete,
}: FocusDrawerProps) {
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const videoId =
    item.type === "youtube" || item.type === "short" ? extractYouTubeId(item.url) : null;
  const back = cardBack(seed);

  return (
    <Drawer
      label="Focus reader"
      meta={[TYPE_LABEL[item.type], item.estimatedTime, item.topic].filter(Boolean).join(", ")}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onToggleComplete}
            aria-pressed={item.completed}
            className={`pill pill-lg flex-1 ${item.completed ? "tone-gold" : "tone-main"}`}
          >
            {item.completed ? "Learned" : "Mark as learned"}
          </button>
          <button type="button" onClick={onToggleArchive} className="pill pill-lg tone-fill">
            {item.archived ? "Restore" : "Archive"}
          </button>
          <button type="button" onClick={onDelete} aria-label="Delete" className="round tone-quiet">
            <Trash2 size={19} strokeWidth={1.7} />
          </button>
        </>
      }
    >
      <h2
        className={`mb-[18px] font-semibold tracking-[-0.045em] text-balance ${
          item.title.length > 60 ? "text-[30px] leading-[1.1]" : "text-[38px] leading-[1.04]"
        }`}
      >
        {item.title}
      </h2>
      {item.tldr && (
        <p className="text-[21px] leading-[1.42] tracking-[-0.012em] text-pretty">{item.tldr}</p>
      )}
      {videoId && (
        <div
          className={`mt-6 overflow-hidden rounded-[20px] bg-black ${
            item.type === "short" ? "mx-auto aspect-[9/16] w-[min(280px,100%)]" : "aspect-video"
          }`}
        >
          <iframe
            src={`https://www.youtube.com/embed/${videoId}`}
            title={item.title}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}
      {item.url && (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex min-h-11 items-center text-[15px] underline underline-offset-4 hover:text-[var(--gold)]"
        >
          Open on {item.domain}
        </a>
      )}

      {item.bullets.length > 0 && (
        <section className="mt-7">
          <h3 className="section-title">Key takeaways</h3>
          <ul className="mt-1">
            {item.bullets.map((bullet, i) => (
              <li
                key={i}
                className="border-b border-[var(--line)] py-[15px] text-[17px] leading-[1.5] text-pretty"
              >
                {bullet}
              </li>
            ))}
          </ul>
        </section>
      )}

      {item.analogy && (
        <section className="mt-[30px] rounded-[24px] bg-[var(--fill)] px-[26px] py-6">
          <h3 className="mb-2 text-[15px] font-medium text-[var(--gold)]">Everyday analogy</h3>
          <p className="text-[18px] leading-[1.5] text-pretty">{item.analogy}</p>
        </section>
      )}

      {item.whyItMatters && (
        <section className="mt-[30px]">
          <h3 className="section-title">
            Why it matters{item.tailoredFor && ` for ${ROLE_AUDIENCE[item.tailoredFor]}`}
          </h3>
          <p className="mt-2 text-[17px] leading-[1.55] text-pretty">{item.whyItMatters}</p>
        </section>
      )}

      {item.flashcards.length > 0 && (
        <section className="mt-8">
          <h3 className="section-title">Quick recall</h3>
          <div className="mt-3 grid gap-3">
            {item.flashcards.map((card) => {
              const open = Boolean(flipped[card.id]);
              const face = "min-h-[118px] rounded-[20px] px-6 py-[22px] [grid-area:1/1]";
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setFlipped((f) => ({ ...f, [card.id]: !f[card.id] }))}
                  aria-label={open ? `Answer: ${card.answer}` : `Question: ${card.question}`}
                  className="text-left perspective-[1200px]"
                >
                  <span
                    className="turn grid"
                    style={{ transform: open ? "rotateY(180deg)" : "rotateY(0deg)" }}
                  >
                    <span
                      className={`${face} bg-[var(--paper)] text-[18px] leading-[1.35] font-semibold tracking-[-0.015em] text-[var(--paper-ink)]`}
                    >
                      {card.question}
                    </span>
                    <span
                      className={`${face} text-[17px] leading-[1.45] text-white`}
                      style={{ background: back, transform: "rotateY(180deg)" }}
                    >
                      {card.answer}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </Drawer>
  );
}
