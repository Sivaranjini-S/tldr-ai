"use client";

import type { ReactNode } from "react";

/** One large sheet of paper, lit on the end wall. The engine sets --near as the viewer walks up to it. */
function Sheet({ children }: { children: ReactNode }) {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-[44%] flex justify-center perspective-[1800px]"
      style={{ transform: "scale(var(--near, 1))", opacity: "var(--near-o, 1)", transformOrigin: "50% 0" }}
    >
      <div className="pointer-events-auto h-[40vh] min-h-[270px] w-[min(600px,86vw)] -translate-y-1/2">
        {children}
      </div>
    </div>
  );
}

interface RecallCardProps {
  question: string;
  answer: string;
  topic: string;
  back: string;
  flipped: boolean;
  onFlip: () => void;
}

const FACE =
  "absolute inset-0 flex flex-col justify-between gap-3 p-[clamp(22px,4vh,40px)] text-left shadow-[0_24px_60px_rgba(0,0,0,.4)]";

export function RecallCard({
  question,
  answer,
  topic,
  back,
  flipped,
  onFlip,
}: RecallCardProps) {
  return (
    <Sheet>
      <button
        type="button"
        onClick={onFlip}
        aria-label={flipped ? `Answer: ${answer}` : `Question: ${question}`}
        className="turn relative block h-full w-full"
        style={{ transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
      >
        <span className={`${FACE} bg-[var(--paper)] text-[var(--paper-ink)]`}>
          <span className="text-[14px] text-[var(--paper-mute)]">{topic}</span>
          <span
            className={`min-h-0 overflow-y-auto font-semibold tracking-[-0.03em] text-balance ${
              question.length > 110
                ? "text-[clamp(18px,2.7vh,25px)] leading-[1.22]"
                : "text-[clamp(23px,3.7vh,34px)] leading-[1.14]"
            }`}
          >
            {question}
          </span>
          <span className="text-[14px] text-[var(--paper-mute)]">Tap to flip</span>
        </span>
        <span
          className={`${FACE} text-white`}
          style={{ background: back, transform: "rotateY(180deg)" }}
        >
          <span className="text-[14px]">Answer</span>
          <span
            className={`min-h-0 overflow-y-auto font-medium tracking-[-0.02em] text-pretty ${
              answer.length > 160
                ? "text-[clamp(16px,2vh,21px)] leading-[1.35]"
                : "text-[clamp(19px,3vh,27px)] leading-[1.28]"
            }`}
          >
            {answer}
          </span>
          <span className="text-[14px]">Tap to flip back</span>
        </span>
      </button>
    </Sheet>
  );
}

interface JobSheetProps {
  text: string;
  onText: (text: string) => void;
  onSubmit: () => void;
  note: string;
  error: string;
  busy: boolean;
}

export function JobSheet({ text, onText, onSubmit, note, error, busy }: JobSheetProps) {
  return (
    <Sheet>
      <div className="flex h-full flex-col bg-[var(--paper)] p-[clamp(20px,3.4vh,34px)] text-[var(--paper-ink)] shadow-[0_24px_60px_rgba(0,0,0,.4)]">
        <label htmlFor="job-description" className="text-[17px] font-semibold tracking-[-0.015em]">
          Job description
        </label>
        <textarea
          id="job-description"
          value={text}
          readOnly={busy}
          onChange={(e) => onText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) onSubmit();
          }}
          placeholder="Paste the job description or key responsibilities here"
          className="mt-3 mb-2.5 min-h-0 flex-1 resize-none text-[18px] leading-[1.5] outline-offset-8 placeholder:text-[#5f6066]"
        />
        <p
          role={error ? "alert" : undefined}
          className={`text-[15px] leading-[1.35] ${error ? "text-[#a3261a]" : "text-[var(--paper-mute)]"}`}
        >
          {error || note}
        </p>
      </div>
    </Sheet>
  );
}
