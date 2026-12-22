"use client";

import { useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useOverlay } from "./useOverlay";

interface DrawerProps {
  label: string;
  meta: string;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
}

/** Slides in from the right while the room moves over to make space. */
export function Drawer({ label, meta, onClose, children, footer }: DrawerProps) {
  const panel = useRef<HTMLElement>(null);
  useOverlay(panel, { onClose });

  return (
    <aside
      ref={panel}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      className="slide fixed inset-y-0 right-0 z-20 flex w-[min(560px,100%)] flex-col bg-[var(--panel)] shadow-[-30px_0_90px_rgba(0,0,0,.35)] outline-none"
    >
      <div className="flex items-center justify-between gap-4 pt-[18px] pr-[18px] pb-2 pl-[clamp(22px,4vw,44px)]">
        <span className="truncate text-[15px] text-[var(--mute)]">{meta}</span>
        <button type="button" onClick={onClose} aria-label="Close" className="round tone-quiet">
          <X size={21} strokeWidth={1.7} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-[clamp(22px,4vw,44px)] pt-2 pb-9 [overflow-wrap:anywhere]">
        {children}
      </div>
      <div className="flex items-center gap-2 border-t border-[var(--line)] px-[clamp(22px,4vw,44px)] pt-4 pb-[22px]">
        {footer}
      </div>
    </aside>
  );
}
