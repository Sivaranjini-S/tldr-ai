import type { ResourceType } from "@/lib/types";

/** Background, two accents, near-black, near-white. */
const PALETTES = [
  ["#0f6b4f", "#d8322a", "#f2b632", "#12100e", "#f3e3c7"],
  ["#e9a92c", "#0e5a43", "#c5301f", "#15110e", "#fbe9c4"],
  ["#e6cda6", "#1f3fa8", "#c8321f", "#14120f", "#fff4dd"],
  ["#1d3b8f", "#ee6a2b", "#f3d9ae", "#0f1020", "#8fb8e8"],
  ["#b5301e", "#f1b43a", "#123c33", "#160d0b", "#f6dcc0"],
  ["#117a86", "#f2c84b", "#e5512d", "#0b1719", "#f4e6cd"],
];

/** Dark enough for white text; used for the back of flip-cards. */
const CARD_BACKS = ["#0d5a43", "#0e5a43", "#1f3fa8", "#1d3b8f", "#a12a1a", "#0d626c"];

export interface Painting {
  src: string;
  /** Small copy for the floor reflection. */
  thumb: HTMLCanvasElement;
}

export const THUMB_W = 256;
export const THUMB_H = 352;

const cache = new Map<string, Painting>();

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

function seededRandom(seed: string): () => number {
  let h = hash(seed);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function paletteIndex(seed: string): number {
  return Math.floor(seededRandom(`palette ${seed}`)() * PALETTES.length);
}

export function cardBack(seed: string): string {
  return CARD_BACKS[paletteIndex(seed)];
}

/** Every link gets its own painting. The same type and seed always give the same one. */
export function paint(type: ResourceType, seed: string): Painting {
  const id = `${type} ${seed}`;
  const cached = cache.get(id);
  if (cached) return cached;

  const w = 540;
  const h = 720;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d");
  const thumb = document.createElement("canvas");
  thumb.width = THUMB_W;
  thumb.height = THUMB_H;
  if (!g) return { src: "", thumb };

  const r = seededRandom(seed);
  const [bg, a, b, k, l] = PALETTES[paletteIndex(seed)];
  const F = (color: string, path: () => void) => {
    g.fillStyle = color;
    g.beginPath();
    path();
    g.fill();
  };
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  if (type === "youtube") {
    // Split concentric rings around a play mark
    const y = h * (0.4 + r() * 0.12);
    const x = w * (0.36 + r() * 0.28);
    const upper: Array<[number, string]> = [[330, b], [262, a], [196, l], [132, k]];
    const lower: Array<[number, string]> = [[330, a], [262, k], [196, b], [132, l]];
    upper.forEach(([q, color], i) =>
      F(color, () => g.arc(x, y, q, Math.PI * (i % 2), Math.PI * ((i % 2) + 1)))
    );
    lower.forEach(([q, color], i) =>
      F(color, () =>
        g.arc(x, y + 10, q, Math.PI * ((i + 1) % 2), Math.PI * (((i + 1) % 2) + 1))
      )
    );
    F(bg, () => {
      g.moveTo(x - 38, y - 58);
      g.lineTo(x + 66, y + 5);
      g.lineTo(x - 38, y + 68);
    });
  } else if (type === "short") {
    // Tall capsules
    const colors = [a, k, b, l, a];
    for (let i = 0; i < 5; i++) {
      const x = 24 + i * 101;
      const top = 60 + r() * 250;
      const end = h - 50 - r() * 210;
      F(colors[i], () => g.roundRect(x, top, 88, end - top, 44));
      F(colors[(i + 2) % 5], () =>
        g.arc(x + 44, top + 44 + r() * (end - top - 100), 30, 0, 7)
      );
    }
  } else if (type === "article") {
    // Slanted lines of text around an eye
    for (let i = 0; i < 9; i++) {
      const y = 40 + i * 74;
      const n = 110 + r() * 330;
      const x = i % 2 ? 40 : w - 40 - n;
      F([a, k, b, l][(i + Math.floor(r() * 2)) % 4], () => {
        g.moveTo(x, y);
        g.lineTo(x + n, y - 18);
        g.lineTo(x + n, y + 46);
        g.lineTo(x, y + 64);
      });
    }
    F(k, () => g.arc(w / 2, h / 2, 74, 0, 7));
    F(b, () => g.arc(w / 2, h / 2, 40, 0, 7));
  } else if (type === "reel") {
    // A ribbon of film
    const q = r() * 80;
    const bands: Array<[string, number]> = [[k, 0], [a, 62], [b, 124], [l, 186]];
    g.lineWidth = 60;
    bands.forEach(([color, o]) => {
      g.strokeStyle = color;
      g.beginPath();
      g.moveTo(-60 + o, h + 60);
      g.bezierCurveTo(20 + o, 250 - q, 560 - o * 0.5, 620 + q - o, 360 + o * 0.55, 300 - o * 0.3);
      g.bezierCurveTo(300 + o * 0.4, 130 - o * 0.2, 90 + o, 120 + o * 0.3, 30 + o * 0.8, -60);
      g.stroke();
    });
    F(l, () => g.arc(420, 130, 58, 0, 7));
  } else {
    // Two crossed beams
    const t = 60 + r() * 60;
    F(k, () => {
      g.moveTo(-20, t);
      g.lineTo(150, -20);
      g.lineTo(w + 20, h - t);
      g.lineTo(w - 130, h + 20);
    });
    F(a, () => {
      g.moveTo(w + 20, t + 20);
      g.lineTo(w - 160, -20);
      g.lineTo(-20, h - t - 40);
      g.lineTo(140, h + 20);
    });
    F(b, () => g.arc(w / 2, h * 0.49, 96, 0, 7));
    F(l, () => g.arc(w / 2, h * 0.49, 50, 0, 7));
    F(l, () => g.arc(70, 360, 30, 0, 7));
    F(l, () => g.arc(w - 70, 360, 30, 0, 7));
  }

  // Brush texture
  for (let i = 0; i < 2600; i++) {
    g.strokeStyle = i % 2 ? "rgba(255,255,255,.055)" : "rgba(0,0,0,.06)";
    g.lineWidth = 0.6 + r() * 1.6;
    const x = r() * w;
    const y = r() * h;
    const n = 14 + r() * 60;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + n * 0.55, y + n);
    g.stroke();
  }

  thumb.getContext("2d")?.drawImage(canvas, 0, 0, THUMB_W, THUMB_H);
  const painting = { src: canvas.toDataURL("image/jpeg", 0.9), thumb };
  cache.set(id, painting);
  return painting;
}
