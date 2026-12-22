"use client";

import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type Ref,
} from "react";
import { Plus } from "lucide-react";
import { RoomEngine, VISIBLE_RADIUS, type RoomScene } from "@/lib/gallery/engine";
import { paint } from "@/lib/gallery/paint";

export type RoomHandle = Pick<RoomEngine, "go" | "walk" | "enter" | "aim">;

interface GalleryRoomProps {
  ref: Ref<RoomHandle>;
  scene: RoomScene;
  focus: number;
  onFocus: (index: number) => void;
  onOpen: (index: number) => void;
  onBackdropTap: () => void;
}

export function GalleryRoom({
  ref,
  scene,
  focus,
  onFocus,
  onOpen,
  onBackdropTap,
}: GalleryRoomProps) {
  const stage = useRef<HTMLDivElement>(null);
  const eye = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<RoomEngine | null>(null);
  const firstFocus = useRef(focus);

  useLayoutEffect(() => {
    if (!stage.current || !eye.current || !canvas.current) return;
    const room = new RoomEngine(
      stage.current,
      eye.current,
      canvas.current,
      firstFocus.current
    );
    engine.current = room;
    return () => room.destroy();
  }, []);

  // `focus` decides which pieces are mounted, so place them again when it moves.
  useLayoutEffect(() => {
    engine.current?.setScene(scene);
  }, [scene, focus]);

  useEffect(() => {
    if (!engine.current) return;
    engine.current.onFocus = onFocus;
    engine.current.onBackdropTap = onBackdropTap;
  }, [onFocus, onBackdropTap]);

  useImperativeHandle(
    ref,
    () => ({
      go: (i) => engine.current?.go(i),
      walk: (by) => engine.current?.walk(by),
      enter: (i) => engine.current?.enter(i),
      aim: (i) => engine.current?.aim(i),
    }),
    []
  );

  const start = Math.max(0, focus - VISIBLE_RADIUS);
  const nearby = scene.pieces.slice(start, focus + VISIBLE_RADIUS + 1);
  const walkable = !scene.sheet && scene.pieces.length > 1;

  return (
    <div
      ref={stage}
      className={`absolute inset-0 touch-pan-y overflow-hidden select-none ${
        walkable ? "cursor-grab active:cursor-grabbing" : ""
      }`}
    >
      <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
      <div ref={eye} className="absolute h-0 w-0 transform-3d">
        {nearby.map((piece, k) => {
          const i = start + k;
          return (
            <button
              key={piece.key}
              type="button"
              data-piece={i}
              aria-label={piece.aria}
              className="piece"
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible")) engine.current?.go(i);
              }}
              onClick={(e) => {
                // A click with no pointer behind it comes from the keyboard.
                if (e.detail > 0 && engine.current?.wasDragged()) return;
                onOpen(i);
              }}
            >
              {piece.art ? (
                // A generated data URL, so there is nothing for next/image to optimize.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={paint(piece.art.type, piece.art.seed).src}
                  alt=""
                  draggable={false}
                  className="piece-face object-cover"
                />
              ) : (
                <span
                  className="piece-face flex flex-col justify-between overflow-hidden p-[1.3em] text-[#1b1c20]"
                  style={{ background: piece.canvas ?? "#cfccc5" }}
                >
                  <span
                    className="leading-[1.02] font-semibold tracking-[-0.035em] [overflow-wrap:anywhere]"
                    style={{ fontSize: blankSize(piece.blank ?? "", piece.big) }}
                  >
                    {piece.blank}
                  </span>
                  {piece.plus && <Plus className="size-[2em]" strokeWidth={1.5} />}
                  {piece.foot && (
                    <span className="text-[1.1em] font-semibold">{piece.foot}</span>
                  )}
                </span>
              )}
              {piece.label && (
                <span
                  className="block max-w-full px-[.75em] pt-[.55em] pb-[.6em] text-[#1b1c20] shadow-[0_.1em_.4em_rgba(0,0,0,.3)]"
                  style={{ background: piece.label.gold ? "#f4b860" : "#f3f1ec" }}
                >
                  <span className="piece-title leading-[1.2] font-semibold tracking-[-0.01em] text-balance">
                    {piece.label.title}
                  </span>
                  <span
                    className={`mt-[.2em] block truncate leading-[1.2] ${
                      piece.label.gold ? "text-[#3d2a08]" : "text-[#55565c]"
                    }`}
                  >
                    {piece.label.sub}
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Sized from the canvas width, so the longest word always fits. */
function blankSize(text: string, big?: boolean): string {
  if (big) return "calc(var(--piece-w) * 0.28)";
  const longest = Math.max(...text.split(/[\s/-]+/).map((word) => word.length));
  return `calc(var(--piece-w) * ${Math.min(0.123, 1.25 / Math.max(longest, 1))})`;
}
