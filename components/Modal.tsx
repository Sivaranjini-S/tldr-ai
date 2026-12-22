"use client";

import { useRef, type ReactNode } from "react";
import { useOverlay } from "./useOverlay";

interface ModalProps {
  label: string;
  onClose: () => void;
  /** Shown on the left, on wide screens only. */
  art: ReactNode;
  children: ReactNode;
}

export function Modal({ label, onClose, art, children }: ModalProps) {
  const panel = useRef<HTMLElement>(null);
  useOverlay(panel, { onClose });

  return (
    <div className="fixed inset-0 z-30 grid overflow-y-auto p-4 [place-items:safe_center]">
      <div aria-hidden onClick={onClose} className="fixed inset-0 bg-[rgba(5,6,9,.62)]" />
      <section
        ref={panel}
        role="dialog"
        aria-modal
        aria-label={label}
        tabIndex={-1}
        className="rise relative flex w-[min(880px,100%)] overflow-hidden rounded-[34px] bg-[var(--panel)] shadow-[0_40px_120px_rgba(0,0,0,.55)] outline-none"
      >
        <div className="relative w-[310px] flex-none bg-[#cfccc5] text-[#1b1c20] max-[900px]:hidden">
          {art}
        </div>
        <div className="min-w-0 flex-1 p-[clamp(22px,3vw,38px)]">{children}</div>
      </section>
    </div>
  );
}

export function ModalArt({ src }: { src: string }) {
  return (
    // A generated data URL, so there is nothing for next/image to optimize.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
  );
}
