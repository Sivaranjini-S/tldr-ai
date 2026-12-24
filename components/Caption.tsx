"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCw } from "lucide-react";
import { useOverlay } from "./useOverlay";

export interface CaptionAction {
  label: string;
  /** Shown as a refresh icon, with the label hidden on phones. */
  cycle?: boolean;
  primary?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  href?: string;
}

export interface CaptionText {
  eyebrow?: string;
  /** Extra eyebrow words that drop off on phones. */
  eyebrowMore?: string;
  gold?: boolean;
  heading: string;
  /** Small for Revise, medium for pieces with a sentence below the title. */
  size?: "small" | "medium" | "large";
  hook?: string;
  error?: string;
  actions: CaptionAction[];
}

export interface FilterGroup {
  label: string;
  options: Array<{ key: string; label: string; on: boolean; pick: () => void }>;
}

interface CaptionProps {
  text: CaptionText;
  filter?: { label: string; groups: FilterGroup[] };
  counter?: string;
  walk?: { atStart: boolean; onward?: string; by: (step: number) => void };
}

const SIZES = {
  small: "text-[26px]",
  medium: "text-[36px]",
  large: "text-[44px]",
};

export function Caption({ text, filter, counter, walk }: CaptionProps) {
  const { eyebrow, eyebrowMore, gold, heading, hook, error, actions } = text;
  const long = heading.length > 52;
  const size = long ? "text-[30px]" : SIZES[text.size ?? "large"];

  return (
    <div className="late pointer-events-none absolute inset-x-0 bottom-0 grid grid-cols-[1fr_minmax(0,auto)_1fr] items-end gap-x-5 gap-y-3 px-[clamp(16px,2.4vw,34px)] pb-[26px] max-[900px]:grid-cols-2">
      <div className="pointer-events-auto justify-self-start">
        {filter && <Filter {...filter} />}
      </div>

      <div className="pointer-events-auto flex max-w-[720px] flex-col items-center justify-self-center text-center max-[900px]:col-span-full max-[900px]:row-start-1">
        {eyebrow && (
          <p
            className={`mb-1.5 text-[15px] ${gold ? "text-[var(--gold)]" : ""} ${error ? "caption-extra" : ""}`}
          >
            {eyebrow}
            {eyebrowMore && <span className="max-[900px]:hidden">{eyebrowMore}</span>}
          </p>
        )}
        <h1
          className={`line-clamp-3 leading-[1.06] font-semibold tracking-[-0.04em] text-balance max-[900px]:text-[27px] ${size} ${error ? "caption-heading-error" : ""}`}
        >
          {heading}
        </h1>
        {error ? (
          <p
            role="alert"
            className="mt-2.5 line-clamp-4 max-w-[560px] text-[16px] leading-[1.4] text-balance text-[var(--gold)] [overflow-wrap:anywhere]"
          >
            {error}
          </p>
        ) : (
          hook && (
            <p className="caption-extra mt-2.5 line-clamp-3 max-w-[560px] text-[16px] leading-[1.4] text-balance">
              {hook}
            </p>
          )
        )}
        <div className="mt-[18px] flex min-h-12 justify-center gap-2.5">
          {actions.map((a) => {
            const className = `pill pill-lg max-[900px]:px-[18px]! ${a.primary ? "tone-main" : "tone-panel"}`;
            return a.href ? (
              <a
                key={a.label}
                href={a.href}
                target="_blank"
                rel="noopener noreferrer"
                className={className}
              >
                {a.label}
              </a>
            ) : (
              <button
                key={a.label}
                type="button"
                onClick={a.onClick}
                disabled={a.disabled}
                aria-label={a.cycle ? a.label : undefined}
                className={className}
              >
                {a.cycle && <RotateCw size={17} strokeWidth={1.8} />}
                <span className={a.cycle ? "max-[900px]:hidden" : ""}>{a.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pointer-events-auto flex items-center gap-1.5 justify-self-end">
        {counter && <span className="mr-2 text-[15px] tabular-nums">{counter}</span>}
        {walk && (
          <>
            <button
              type="button"
              onClick={() => walk.by(-1)}
              disabled={walk.atStart}
              aria-label="Walk back"
              className="round tone-panel"
            >
              <ChevronLeft size={20} strokeWidth={1.9} />
            </button>
            <button
              type="button"
              onClick={() => walk.by(1)}
              aria-label={walk.onward ? `Walk into ${walk.onward}` : "Walk on"}
              className="round tone-panel"
            >
              <ChevronRight size={20} strokeWidth={1.9} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Filter({ label, groups }: { label: string; groups: FilterGroup[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        data-toggle
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="pill tone-panel max-w-[46vw] px-[18px]!"
      >
        <span className="truncate">{label}</span>
      </button>
      {open && <FilterPanel groups={groups} onClose={() => setOpen(false)} />}
    </div>
  );
}

function FilterPanel({
  groups,
  onClose,
}: {
  groups: FilterGroup[];
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useOverlay(panel, { onClose, closeOutside: true });

  return (
    <div
      ref={panel}
      tabIndex={-1}
      className="rise absolute bottom-[54px] left-0 flex max-h-[60vh] w-[300px] flex-col gap-3.5 overflow-y-auto rounded-[24px] bg-[var(--panel)] p-[18px] shadow-[0_20px_60px_rgba(0,0,0,.35)] outline-none"
    >
      {groups.map((group) => (
        <div key={group.label}>
          <p className="mb-2 text-[14px] text-[var(--mute)]">{group.label}</p>
          <div className="flex flex-wrap gap-1.5">
            {group.options.map((o) => (
              <button
                key={o.key}
                type="button"
                aria-pressed={o.on}
                onClick={o.pick}
                className={`min-h-11 rounded-[22px] px-3.5 py-1.5 text-left text-[14px] leading-tight transition-colors ${
                  o.on ? "tone-main" : "tone-fill"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
