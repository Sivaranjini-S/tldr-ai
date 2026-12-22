"use client";

import type { JdGapResult, LearningItem } from "@/lib/types";
import { DAILY_DROPS } from "@/lib/dailyDrops";
import { Drawer } from "./Drawer";

interface JdReportProps {
  check: JdGapResult;
  items: LearningItem[];
  /** Only the weekend project, or everything. */
  part: "all" | "project";
  onClose: () => void;
  onGoToGap: (index: number) => void;
  onGoToCovered: (index: number) => void;
  onOpenItem: (id: string) => void;
  onNewCheck: () => void;
  onDelete: () => void;
}

export function JdReport({
  check,
  items,
  part,
  onClose,
  onGoToGap,
  onGoToCovered,
  onOpenItem,
  onNewCheck,
  onDelete,
}: JdReportProps) {
  const { projectIdea: project } = check;
  const isSaved = (dropId?: string) => {
    const drop = DAILY_DROPS.find((d) => d.id === dropId);
    return Boolean(drop && items.some((i) => i.url === drop.url));
  };

  return (
    <Drawer
      label="JD check report"
      meta={part === "all" ? `JD Check, ${check.readinessScore}% ready` : check.roleTitle}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onNewCheck} className="pill pill-lg tone-main flex-1">
            New check
          </button>
          <button type="button" onClick={onDelete} className="pill pill-lg tone-fill">
            Delete
          </button>
        </>
      }
    >
      {part === "all" && (
        <>
          <h2 className="text-[38px] leading-[1.04] font-semibold tracking-[-0.045em] text-balance">
            {check.roleTitle}
          </h2>
          <p className="mt-3.5 text-[19px] leading-[1.45] text-pretty">{check.summary}</p>

          {check.gaps.length > 0 && (
            <section className="mt-[34px]">
              <h3 className="section-title mb-1.5">Learn next</h3>
              {check.gaps.map((gap, i) => {
                const saved = isSaved(gap.matchedDropId);
                const high = gap.priority === "high" && !saved;
                return (
                  <button key={i} type="button" onClick={() => onGoToGap(i)} className="row">
                    <span className="text-[17px] font-medium">{gap.skill}</span>
                    <span
                      className={`flex-none text-[15px] ${high ? "text-[var(--gold)]" : "text-[var(--mute)]"}`}
                    >
                      {saved ? "Now in library" : high ? "High priority" : "Medium"}
                    </span>
                  </button>
                );
              })}
            </section>
          )}

          <section className="mt-[30px]">
            <h3 className="section-title mb-1.5">Already in your library</h3>
            {check.covered.length === 0 && (
              <p className="text-[16px] leading-[1.5] text-[var(--mute)]">
                No matching digests yet. Break down a gap or two, then run this check again.
              </p>
            )}
            {check.covered.map((skill, i) => {
              // The wall shows one digest per skill, so list them here when there are more.
              const digests = items.filter((item) => skill.matchedItemIds.includes(item.id));
              return (
                <div key={i}>
                  <button type="button" onClick={() => onGoToCovered(i)} className="row">
                    <span className="text-[17px] font-medium">{skill.skill}</span>
                    <span className="flex-none text-[15px] text-[var(--mute)]">Covered</span>
                  </button>
                  {digests.length > 1 && (
                    <ul className="mb-2">
                      {digests.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => onOpenItem(item.id)}
                            className="min-h-11 text-left text-[15px] leading-snug text-[var(--mute)] underline underline-offset-4 hover:text-[var(--gold)]"
                          >
                            {item.title}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </section>
          <hr className="my-8 border-[var(--line)]" />
        </>
      )}

      <p className="mb-1.5 text-[15px] font-medium text-[var(--gold)]">Weekend proof project</p>
      <h2 className="text-[28px] leading-[1.1] font-semibold tracking-[-0.035em] text-balance">
        {project.title}
      </h2>
      <p className="mt-3 mb-3.5 text-[17px] leading-[1.5] text-pretty">{project.pitch}</p>
      <ol>
        {project.steps.map((step, i) => (
          <li
            key={i}
            className="flex gap-[18px] border-t border-[var(--line)] py-[15px] text-[17px] leading-[1.45]"
          >
            <span className="w-3.5 flex-none font-semibold text-[var(--gold)]">{i + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </Drawer>
  );
}
