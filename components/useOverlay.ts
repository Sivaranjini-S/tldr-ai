import { useEffect, useEffectEvent, type RefObject } from "react";

interface OverlayOptions {
  onClose: () => void;
  /** Close when something else on the page is pressed. */
  closeOutside?: boolean;
}

/**
 * Shared manners for panels, drawers and dialogs: take focus on open, close on
 * Escape, and give focus back afterwards. Mark the button that opens a
 * `closeOutside` panel with `data-toggle` so that it can also close it.
 */
export function useOverlay(
  ref: RefObject<HTMLElement | null>,
  { onClose, closeOutside = false }: OverlayOptions
) {
  const close = useEffectEvent(onClose);

  useEffect(() => {
    const before = document.activeElement;
    const panel = ref.current;
    const first = panel?.querySelector<HTMLElement>("[data-autofocus]") ?? panel;
    first?.focus({ preventScroll: true });

    const listeners = new AbortController();
    const { signal } = listeners;
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape") close();
      },
      { signal }
    );
    if (closeOutside) {
      window.addEventListener(
        "pointerdown",
        (e) => {
          const target = e.target instanceof Element ? e.target : null;
          if (panel?.contains(target) || target?.closest("[data-toggle]")) return;
          close();
        },
        { signal }
      );
    }
    return () => {
      listeners.abort();
      if (before instanceof HTMLElement && before.isConnected) {
        before.focus({ preventScroll: true });
      }
    };
  }, [ref, closeOutside]);
}
