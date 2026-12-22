"use client";

import { Play, Zap, FileText, AtSign, Film } from "lucide-react";
import type { ResourceType } from "@/lib/types";
import { getResourceLabel } from "@/lib/url";

export function ResourceBadge({ type }: { type: ResourceType }) {
  const Icon =
    type === "youtube"
      ? Play
      : type === "short"
        ? Zap
        : type === "x"
          ? AtSign
          : type === "reel"
            ? Film
            : FileText;

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-0.5 text-[11px] font-medium tracking-tight text-[var(--text-secondary)]">
      <Icon className="h-3 w-3" strokeWidth={2} />
      {getResourceLabel(type)}
    </span>
  );
}
