import { paint, THUMB_H, THUMB_W } from "./paint";
import { FRAGMENT_SHADER, VERTEX_SHADER } from "./shader";
import type { ResourceType } from "@/lib/types";

/** One thing hanging on the wall: a painting, or a blank canvas with words on it. */
export interface Piece {
  key: string;
  aria: string;
  art?: { type: ResourceType; seed: string };
  blank?: string;
  /** Large type on a blank canvas, for scores. */
  big?: boolean;
  canvas?: string;
  plus?: boolean;
  foot?: string;
  /** Gold light instead of white. */
  gold?: boolean;
  /** Brightness of the light, 0 to 1. */
  glow?: number;
  label?: { title: string; sub: string; gold?: boolean };
}

export interface RoomScene {
  pieces: Piece[];
  /** Set when one large sheet of paper is lit instead of the pieces. */
  sheet: { color: string | null } | null;
  light: boolean;
  dim: number;
  /** A side drawer is open, so step closer and move left to make room. */
  drawer: boolean;
}

/** Pieces further than this from the centre are never in view. */
export const VISIBLE_RADIUS = 9;

const WALL = 1000;
const SETBACK = 420;
const FAR = WALL + SETBACK;
const HANG = 984;
const DRAWER = 560;
const DRAG = 6;

const COLS = 8;
const ROWS = 4;
const SLOTS = COLS * ROWS;
const LAMPS = 256;
const UNIFORMS = [
  "eye", "H", "f", "top", "bot", "sp", "pos", "N", "on", "lit", "T", "dim",
  "art", "pool", "ay", "mp", "tx",
];

interface Drag {
  id: number;
  x: number;
  last: number;
  from: number;
  speed: number;
}

/**
 * Draws the room and places the pieces in it. The pieces are real buttons,
 * positioned with CSS 3D using the same camera as the shader.
 */
export class RoomEngine {
  onFocus: (index: number) => void = () => {};
  onBackdropTap: () => void = () => {};

  private scene: RoomScene = {
    pieces: [],
    sheet: null,
    light: false,
    dim: 1,
    drawer: false,
  };
  private gl: WebGLRenderingContext | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private atlas = document.createElement("canvas");
  private slots: string[] = [];
  private artTexture: WebGLTexture | null = null;
  private lampTexture: WebGLTexture | null = null;
  private artChanged = true;
  private lampsChanged = true;

  private pos: number;
  private target: number;
  private focus: number;
  private zoom = 1;
  private shift = 0;
  private lamps = 0;
  private time = 3;
  private step = 1;
  private snap = true;

  private drag: Drag | null = null;
  private moved = 0;
  private frame = 0;
  private last = 0;
  private odd = false;
  private stopped = false;
  private wheelTimer = 0;

  /** Lowered on slow machines so the room stays smooth. */
  private quality = 1;
  private slowFrames = 0;

  private calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  private resize: ResizeObserver;
  private listeners = new AbortController();

  constructor(
    private stage: HTMLElement,
    private eye: HTMLElement,
    private canvas: HTMLCanvasElement,
    index: number
  ) {
    this.pos = this.target = this.focus = index;
    this.atlas.width = COLS * THUMB_W;
    this.atlas.height = ROWS * THUMB_H;
    this.initGL();

    const { signal } = this.listeners;
    this.resize = new ResizeObserver(() => this.redraw());
    this.resize.observe(stage);
    this.calm.addEventListener("change", () => this.kick(), { signal });
    stage.addEventListener("pointerdown", this.onDown, { signal });
    stage.addEventListener("pointermove", this.onMove, { signal });
    stage.addEventListener("pointerup", this.onUp, { signal });
    stage.addEventListener("pointercancel", this.onUp, { signal });
    stage.addEventListener("wheel", this.onWheel, { signal, passive: false });
    canvas.addEventListener(
      "webglcontextlost",
      (e) => {
        e.preventDefault();
        this.gl = null;
      },
      { signal }
    );
    canvas.addEventListener(
      "webglcontextrestored",
      () => {
        this.initGL();
        this.redraw();
      },
      { signal }
    );
    this.kick();
  }

  destroy() {
    this.stopped = true;
    cancelAnimationFrame(this.frame);
    window.clearTimeout(this.wheelTimer);
    this.resize.disconnect();
    this.listeners.abort();
  }

  setScene(scene: RoomScene) {
    this.scene = scene;
    const end = Math.max(0, scene.pieces.length - 1);
    this.target = Math.min(this.target, end);
    this.lampsChanged = true;
    this.redraw();
  }

  /** Walk to a piece. */
  go(index: number) {
    this.target = Math.max(0, Math.min(this.scene.pieces.length - 1, index));
    this.kick();
  }

  walk(by: number) {
    this.go(Math.round(this.target) + by);
  }

  /** Start in front of a piece and bring the lights up. */
  enter(index: number) {
    this.pos = this.target = index;
    this.lamps = 0;
    this.report(index);
    this.kick();
  }

  /** Aim at a piece that is about to be hung. */
  aim(index: number) {
    this.target = index;
    this.kick();
  }

  /** True when a click is really the end of a drag. */
  wasDragged(): boolean {
    return this.moved > DRAG;
  }

  private redraw() {
    this.place();
    this.odd = false;
    this.kick();
  }

  private kick() {
    if (this.stopped || this.frame) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  private report(index: number) {
    if (index === this.focus) return;
    this.focus = index;
    this.onFocus(index);
  }

  private get walkable(): boolean {
    const { sheet, drawer, pieces } = this.scene;
    return !sheet && !drawer && pieces.length > 1;
  }

  private onDown = (e: PointerEvent) => {
    this.moved = 0;
    if (!this.walkable || e.button !== 0) return;
    this.drag = { id: e.pointerId, x: e.clientX, last: e.clientX, from: this.pos, speed: 0 };
    this.kick();
  };

  private onMove = (e: PointerEvent) => {
    const drag = this.drag;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    this.moved = Math.max(this.moved, Math.abs(dx));
    if (this.moved > DRAG && !this.stage.hasPointerCapture(e.pointerId)) {
      this.stage.setPointerCapture(e.pointerId);
    }
    drag.speed = drag.speed * 0.6 + (e.clientX - drag.last) * 0.4;
    drag.last = e.clientX;
    this.pos = Math.max(
      -0.4,
      Math.min(this.scene.pieces.length - 0.6, drag.from - dx / this.step)
    );
  };

  private onUp = (e: PointerEvent) => {
    const drag = this.drag;
    this.drag = null;
    if (drag && this.moved > DRAG) {
      this.go(Math.round(this.pos - (drag.speed * 5) / this.step));
    } else if (
      e.type === "pointerup" &&
      e.target instanceof Element &&
      !e.target.closest("[data-piece]")
    ) {
      this.onBackdropTap();
    }
    this.kick();
  };

  private onWheel = (e: WheelEvent) => {
    if (!this.walkable || e.ctrlKey) return;
    const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (sideways) e.preventDefault(); // keep the browser from going back a page
    const unit = e.deltaMode === 1 ? 24 : 1;
    this.target = Math.max(
      0,
      Math.min(
        this.scene.pieces.length - 1,
        this.target + (sideways ? e.deltaX : e.deltaY) * unit * 0.0035
      )
    );
    window.clearTimeout(this.wheelTimer);
    this.wheelTimer = window.setTimeout(() => this.go(Math.round(this.target)), 160);
    this.kick();
  };

  private tick = (now: number) => {
    this.frame = 0;
    if (this.stopped) return;
    const width = this.stage.clientWidth;
    if (!width) return;

    const gap = this.last ? now - this.last : 16;
    const dt = Math.min(50, gap);
    const calm = this.calm.matches;
    const jump = calm || this.snap;
    this.snap = false;
    this.watchSpeed(gap);

    const ease = (from: number, to: number, rate: number) =>
      jump || Math.abs(to - from) < 0.0006
        ? to
        : from + (to - from) * (1 - Math.exp(-dt * rate));
    const closer = this.scene.drawer && width > 900;
    const zoom = closer ? 1.42 : 1;
    const shift = closer ? -DRAWER / 2 / width : 0;

    if (!this.drag) this.pos = ease(this.pos, this.target, 0.0058);
    this.zoom = ease(this.zoom, zoom, 0.0052);
    this.shift = ease(this.shift, shift, 0.0052);
    this.lamps = calm ? 1 : Math.min(1, this.lamps + dt / 1500);
    if (!calm) this.time += dt / 1000;

    const busy =
      this.drag !== null ||
      Math.abs(this.pos - this.target) > 0.0005 ||
      Math.abs(this.zoom - zoom) > 0.0005 ||
      Math.abs(this.shift - shift) > 0.0002 ||
      this.lamps < 1;

    // The floor only ripples when nothing else moves, so half the frames will do.
    this.odd = !this.odd;
    if (busy || this.odd || calm) {
      this.place();
      this.draw();
    }

    const end = Math.max(0, this.scene.pieces.length - 1);
    this.report(Math.max(0, Math.min(end, Math.round(this.pos))));

    if ((busy || !calm) && !this.frame) {
      this.last = now;
      this.frame = requestAnimationFrame(this.tick);
    }
  };

  private watchSpeed(gap: number) {
    this.slowFrames = gap > 40 && gap < 1000 ? this.slowFrames + 1 : 0;
    if (this.slowFrames < 24 || this.quality <= 0.4) return;
    this.slowFrames = 0;
    this.quality *= 0.7;
  }

  private camera() {
    const W = this.stage.clientWidth;
    const H = this.stage.clientHeight;
    const base = Math.max(0.72 * W, 0.9 * H);
    const scale = FAR / base;
    const pieceH = 0.285 * H * scale;
    const pieceW = pieceH * 0.75;
    return {
      W,
      H,
      scale,
      pieceH,
      pieceW,
      focal: base * this.zoom,
      x: W * (0.5 + this.shift),
      y: H * 0.44,
      spacing: (pieceW * 1.62) / WALL,
      lift: 0.045 * H * scale,
    };
  }

  private place() {
    const c = this.camera();
    if (!c.W || !c.H) return;
    this.step = (c.pieceW * 1.62) / c.scale;
    this.stage.style.perspective = `${c.focal}px`;
    this.stage.style.perspectiveOrigin = `${c.x}px ${c.y}px`;
    this.eye.style.left = `${c.x}px`;
    this.eye.style.top = `${c.y}px`;
    this.eye.style.transform = `translateZ(${c.focal}px)`;

    const w = c.pieceW / c.scale;
    const h = c.pieceH / c.scale;
    this.eye.style.setProperty("--piece-w", `${w}px`);
    this.eye.style.setProperty("--piece-h", `${h}px`);

    for (const el of this.eye.children) {
      if (!(el instanceof HTMLElement)) continue;
      const i = Number(el.dataset.piece);
      const angle = (i - this.pos) * c.spacing;
      const hidden = Math.abs(angle) > 1.35;
      el.style.visibility = hidden ? "hidden" : "visible";
      if (hidden) continue;
      const light = this.lamps * 2.4 - Math.abs(i - this.pos) * 0.28;
      el.style.opacity = String(Math.max(0, Math.min(1, light * 1.2)));
      el.style.transform =
        `translate3d(${HANG * Math.sin(angle)}px,${-c.lift}px,${-(HANG * Math.cos(angle) + SETBACK)}px) ` +
        `rotateY(${-angle}rad) scale(${c.scale})`;
    }
  }

  private initGL() {
    const g = this.canvas.getContext("webgl", { antialias: false });
    if (!g || g.isContextLost()) return;
    const compile = (type: number, source: string) => {
      const shader = g.createShader(type);
      if (!shader) return null;
      g.shaderSource(shader, source);
      g.compileShader(shader);
      return shader;
    };
    const program = g.createProgram();
    const vertex = compile(g.VERTEX_SHADER, VERTEX_SHADER);
    const fragment = compile(g.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!program || !vertex || !fragment) return;
    g.attachShader(program, vertex);
    g.attachShader(program, fragment);
    g.bindAttribLocation(program, 0, "a");
    g.linkProgram(program);
    if (!g.getProgramParameter(program, g.LINK_STATUS)) {
      console.warn("The gallery room could not start:", g.getShaderInfoLog(fragment));
      return;
    }
    g.useProgram(program);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0);
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);

    const texture = (unit: number, filter: number) => {
      const t = g.createTexture();
      g.activeTexture(unit);
      g.bindTexture(g.TEXTURE_2D, t);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, filter);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, filter);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      return t;
    };
    this.artTexture = texture(g.TEXTURE0, g.LINEAR);
    this.lampTexture = texture(g.TEXTURE1, g.NEAREST);

    this.uniforms = {};
    for (const name of UNIFORMS) this.uniforms[name] = g.getUniformLocation(program, name);
    g.uniform1i(this.uniforms.tx, 0);
    g.uniform1i(this.uniforms.mp, 1);
    this.gl = g;
    this.artChanged = this.lampsChanged = true;
  }

  /** Keep the reflections of the pieces near the camera in a small ring of slots. */
  private paintAtlas() {
    const x = this.atlas.getContext("2d");
    if (!x) return;
    const { pieces, sheet } = this.scene;
    const put = (slot: number, id: string, fill: (left: number, top: number) => void) => {
      if (this.slots[slot] === id) return;
      this.slots[slot] = id;
      fill((slot % COLS) * THUMB_W, Math.floor(slot / COLS) * THUMB_H);
      this.artChanged = true;
    };
    const flat = (color: string) => (left: number, top: number) => {
      x.fillStyle = color;
      x.fillRect(left, top, THUMB_W, THUMB_H);
    };
    if (sheet) {
      const color = sheet.color ?? "#000";
      put(0, color, flat(color));
      return;
    }
    const centre = Math.round(this.pos);
    const from = Math.max(0, centre - VISIBLE_RADIUS);
    const to = Math.min(pieces.length - 1, centre + VISIBLE_RADIUS);
    for (let i = from; i <= to; i++) {
      const { art, canvas = "#cfccc5" } = pieces[i];
      if (art) {
        put(i % SLOTS, `${art.type} ${art.seed}`, (left, top) =>
          x.drawImage(paint(art.type, art.seed).thumb, left, top)
        );
      } else {
        put(i % SLOTS, canvas, flat(canvas));
      }
    }
  }

  private lampData(): Uint8Array {
    const data = new Uint8Array(LAMPS * 4).fill(255);
    for (let i = 0; i < LAMPS; i++) {
      const piece = this.scene.sheet ? undefined : this.scene.pieces[i];
      data[i * 4] = Math.round((piece?.glow ?? 1) * 255);
      data[i * 4 + 1] = piece?.gold ? 255 : 0;
    }
    return data;
  }

  private draw() {
    const g = this.gl;
    const c = this.camera();
    if (!g || !c.W || !c.H) return;
    const { pieces, sheet, light, dim } = this.scene;

    const ratio = Math.min(window.devicePixelRatio || 1, 1.5) * this.quality;
    const w = Math.round(c.W * ratio);
    const h = Math.round(c.H * ratio);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      g.viewport(0, 0, w, h);
    }

    this.paintAtlas();
    if (this.artChanged) {
      this.artChanged = false;
      g.activeTexture(g.TEXTURE0);
      g.bindTexture(g.TEXTURE_2D, this.artTexture);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.atlas);
    }
    if (this.lampsChanged) {
      this.lampsChanged = false;
      g.activeTexture(g.TEXTURE1);
      g.bindTexture(g.TEXTURE_2D, this.lampTexture);
      g.texImage2D(
        g.TEXTURE_2D, 0, g.RGBA, LAMPS, 1, 0, g.RGBA, g.UNSIGNED_BYTE, this.lampData()
      );
    }

    const one = (name: string, value: number) => g.uniform1f(this.uniforms[name], value);
    const two = (name: string, a: number, b: number) =>
      g.uniform2f(this.uniforms[name], a, b);
    two("eye", c.x * ratio, c.y * ratio);
    one("H", h);
    one("f", c.focal * ratio);
    one("top", 0.325 * c.H * c.scale);
    one("bot", 0.275 * c.H * c.scale);
    one("on", this.lamps);
    one("lit", light ? 1 : 0);
    one("T", this.time);
    one("dim", dim);
    if (sheet) {
      const sheetW = Math.min(600, c.W * 0.86) * c.scale;
      const sheetH = Math.max(270, 0.4 * c.H) * c.scale;
      one("sp", 2);
      one("pos", 0);
      one("N", 1);
      one("ay", 0);
      two("art", sheet.color ? sheetW : 1, sheet.color ? sheetH : 1);
      two("pool", sheetW * 0.78, sheetH * 0.82);
    } else {
      one("sp", c.spacing);
      one("pos", this.pos);
      one("N", pieces.length);
      one("ay", c.lift);
      two("art", c.pieceW, c.pieceH);
      two("pool", c.pieceH * 0.6, c.pieceH * 0.84);
    }
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
