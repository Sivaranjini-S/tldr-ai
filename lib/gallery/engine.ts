import { paint, THUMB_H, THUMB_W } from "./paint";
import { ROOMS, type RoomId } from "./rooms";
import {
  EYE_HEIGHT,
  FRAGMENT_SHADER,
  HALF_WIDTH,
  HANG_HEIGHT,
  VERTEX_SHADER,
  WALL_THICKNESS,
} from "./shader";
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
  room: RoomId;
  pieces: Piece[];
  /** Set when one large sheet of paper hangs on the end wall instead of the pieces. */
  sheet: { color: string | null } | null;
  light: boolean;
  dim: number;
  /** A side drawer is open, so step up to the picture and leave room beside it. */
  drawer: boolean;
}

/** Pieces further than this from the viewer are drawn by the shader alone. */
export const VISIBLE_RADIUS = 7;

/** How the hall is laid out, in metres. */
const FIRST = 4.6;
const GAP = 2.1;
const PAST_LAST = 7.6;
const ART_H = 1.5;
const ART_W = 1.125;
const SHEET_ROOM = 9.5;
const SHEET_VIEW = 4.2;
const FOYER = -8.4;
const THRESHOLD = -3.6;
/** CSS pixels per metre. */
const SCALE = 100;

const DRAWER = 560;
const DRAG = 6;
/** Pixels of dragging per piece. */
const STRIDE = 240;
const LEAVE_MS = 380;

const COLS = 8;
const ROWS = 4;
const SLOTS = COLS * ROWS;
const LAMPS = 256;
const UNIFORMS = [
  "eye", "f", "cam", "yaw", "endZ", "solid", "count", "firstZ", "gap", "at", "reach",
  "dim", "lit", "veil", "art", "sheet", "here", "next", "tx", "mp",
];

interface Drag {
  id: number;
  x: number;
  last: number;
  from: number;
  speed: number;
}

interface Pose {
  x: number;
  z: number;
  /** Radians, positive to the right. */
  yaw: number;
}

type Phase = "foyer" | "arriving" | "inside" | "leaving";

const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  x: mix(a.x, b.x, t),
  z: mix(a.z, b.z, t),
  yaw: mix(a.yaw, b.yaw, t),
});

/** Pictures hang on the left and right walls in turn. */
const sideOf = (index: number) => (index % 2 === 0 ? -1 : 1);
const depthOf = (index: number) => FIRST + index * GAP;

/**
 * Walks the viewer through the museum. The shader draws the building; the
 * pieces are real buttons, placed on its walls with CSS 3D and the same camera.
 */
export class RoomEngine {
  onFocus: (index: number) => void = () => {};
  onBackdropTap: () => void = () => {};

  private scene: RoomScene = {
    room: "library",
    pieces: [],
    sheet: null,
    light: false,
    dim: 1,
    drawer: false,
  };
  private ready = false;
  /** What to show once the viewer has left the current room. */
  private upcoming: RoomScene | null = null;

  private gl: WebGLRenderingContext | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private atlas = document.createElement("canvas");
  private slots: string[] = [];
  private artTexture: WebGLTexture | null = null;
  private lampTexture: WebGLTexture | null = null;
  private artChanged = true;
  private lampsChanged = true;

  private phase: Phase;
  /** Progress through the current phase, 0 to 1. */
  private progress = 0;
  private startZ = THRESHOLD;
  private arrival = 1900;
  private arriveAt = 0;

  private pos: number;
  private target: number;
  private velocity = 0;
  private focus: number;
  private closeness = 0;
  private reach = 2;
  private veil = 0;
  private day = 0;
  private stride = 0;
  private bob = 0;
  private lean = 0;
  private leanTarget = 0;
  private cam: Pose = { x: 0, z: FOYER, yaw: 0 };
  private leftFrom: Pose = this.cam;

  private drag: Drag | null = null;
  private moved = 0;
  private frame = 0;
  private last = 0;
  private time = 0;
  private stopped = false;
  private wheelTimer = 0;

  /** Lowered on slow machines so the walk stays smooth. */
  private quality = 1;
  private slowFrames = 0;

  private calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  private resize: ResizeObserver;
  private listeners = new AbortController();

  constructor(
    private stage: HTMLElement,
    private eye: HTMLElement,
    private canvas: HTMLCanvasElement,
    index: number,
    waitOutside: boolean
  ) {
    this.pos = this.target = this.focus = index;
    this.phase = waitOutside ? "foyer" : "arriving";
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
    if (!this.ready) {
      this.ready = true;
      this.day = scene.light ? 1 : 0;
      this.show(scene);
      return;
    }
    if (this.phase === "leaving") {
      this.upcoming = scene;
      this.redraw();
      return;
    }
    const moved =
      scene.room !== this.scene.room || Boolean(scene.sheet) !== Boolean(this.scene.sheet);
    if (moved && !this.calm.matches && this.phase !== "foyer") {
      this.enter(0);
      this.upcoming = scene;
      return;
    }
    this.show(scene);
  }

  private show(scene: RoomScene) {
    this.scene = scene;
    this.target = Math.min(this.target, Math.max(0, scene.pieces.length - 1));
    this.lampsChanged = true;
    this.redraw();
  }

  /** From the foyer, through the archway. */
  stepInside() {
    if (this.phase !== "foyer") return;
    this.phase = "arriving";
    this.progress = 0;
    this.startZ = FOYER;
    this.arrival = 3400;
    this.kick();
  }

  /** Walk to a piece. */
  go(index: number) {
    this.target = clamp(index, 0, Math.max(0, this.count - 1));
    this.kick();
  }

  walk(by: number) {
    this.go(Math.round(this.target) + by);
  }

  /** Leave this room and walk into the one shown next, up to a piece. */
  enter(index: number) {
    this.drag = null;
    this.report(index);
    if (this.calm.matches || this.phase === "foyer") {
      this.pos = this.target = index;
      this.velocity = 0;
    } else {
      this.arriveAt = index;
      if (this.phase !== "leaving") {
        this.phase = "leaving";
        this.progress = 0;
        this.leftFrom = this.cam;
      }
    }
    this.kick();
  }

  /** Aim at a piece that is about to be hung. */
  aim(index: number) {
    this.target = index;
    this.arriveAt = index;
    this.kick();
  }

  /** True when a click is really the end of a drag. */
  wasDragged(): boolean {
    return this.moved > DRAG;
  }

  private get count() {
    return (this.upcoming ?? this.scene).pieces.length;
  }

  private redraw() {
    this.place();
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
    const here = this.phase === "inside" || this.phase === "arriving";
    return here && !sheet && !drawer && pieces.length > 1;
  }

  private onDown = (e: PointerEvent) => {
    this.moved = 0;
    if (!this.walkable || e.button !== 0) return;
    this.drag = { id: e.pointerId, x: e.clientX, last: e.clientX, from: this.pos, speed: 0 };
    this.kick();
  };

  private onMove = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && !this.calm.matches) {
      this.leanTarget = (e.clientX / Math.max(1, this.stage.clientWidth)) * 2 - 1;
      this.kick();
    }
    const drag = this.drag;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    this.moved = Math.max(this.moved, Math.abs(dx));
    if (this.moved > DRAG && !this.stage.hasPointerCapture(e.pointerId)) {
      this.stage.setPointerCapture(e.pointerId);
    }
    drag.speed = drag.speed * 0.6 + (e.clientX - drag.last) * 0.4;
    drag.last = e.clientX;
    this.target = clamp(drag.from - dx / STRIDE, -0.3, this.scene.pieces.length - 0.7);
  };

  private onUp = (e: PointerEvent) => {
    const drag = this.drag;
    this.drag = null;
    if (drag && this.moved > DRAG) {
      this.go(Math.round(this.target - (drag.speed * 5) / STRIDE));
    } else if (
      e.type === "pointerup" &&
      e.target instanceof Element &&
      !e.target.closest("[data-piece], [data-sign]")
    ) {
      this.onBackdropTap();
    }
    this.kick();
  };

  private onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) return;
    if (this.phase === "foyer") {
      if (e.deltaY > 0) this.onBackdropTap();
      return;
    }
    if (!this.walkable) return;
    const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (sideways) e.preventDefault(); // keep the browser from going back a page
    const unit = e.deltaMode === 1 ? 24 : 1;
    this.target = clamp(
      this.target + (sideways ? e.deltaX : e.deltaY) * unit * 0.0032,
      0,
      this.scene.pieces.length - 1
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
    this.watchSpeed(gap);

    const ease = (from: number, to: number, rate: number) =>
      calm || Math.abs(to - from) < 0.0006
        ? to
        : from + (to - from) * (1 - Math.exp(-dt * rate));

    this.advance(dt, calm);
    const before = this.cam;

    // A spring with no bounce: sets off gently, slows down gently.
    if (calm) {
      this.pos = this.target;
      this.velocity = 0;
    } else {
      const k = this.drag ? 0.011 : 0.0056;
      const step = dt * k;
      const away = this.pos - this.target;
      const pull = (this.velocity + away * k) * dt;
      const decay = 1 / (1 + step + 0.48 * step * step + 0.235 * step * step * step);
      this.velocity = (this.velocity - pull * k) * decay;
      this.pos = this.target + (away + pull) * decay;
      if (Math.abs(this.pos - this.target) < 0.0008 && Math.abs(this.velocity) < 0.00001) {
        this.pos = this.target;
        this.velocity = 0;
      }
    }

    const close = this.scene.drawer && width > 900 ? 1 : 0;
    const day = this.scene.light ? 1 : 0;
    const lean = this.scene.drawer ? 0 : this.leanTarget;
    this.closeness = ease(this.closeness, close, 0.0045);
    this.day = ease(this.day, day, 0.004);
    this.lean = ease(this.lean, lean, 0.004);
    const lights = this.phase === "foyer" ? 34 : this.endZ + 24;
    this.reach = calm ? lights : Math.min(lights, this.reach + (dt / 1000) * 13);
    this.time += dt;

    this.cam = this.viewpoint();
    const walked = Math.hypot(this.cam.x - before.x, this.cam.z - before.z);
    const pace = walked / (dt / 1000);
    this.stride += Math.min(walked, 0.2);
    this.bob = ease(this.bob, calm ? 0 : Math.min(1, pace / 2), 0.008);

    this.place();
    this.draw();

    if (this.phase === "inside" || this.phase === "arriving") {
      const end = Math.max(0, this.scene.pieces.length - 1);
      this.report(clamp(Math.round(this.pos), 0, end));
    }

    const busy =
      this.phase !== "inside" ||
      this.drag !== null ||
      this.pos !== this.target ||
      this.closeness !== close ||
      this.day !== day ||
      this.lean !== lean ||
      this.veil < 1 ||
      this.reach < lights ||
      this.bob > 0.002;
    if (busy && !calm && !this.frame) {
      this.last = now;
      this.frame = requestAnimationFrame(this.tick);
    }
  };

  /** Move through leaving, arriving and being inside. */
  private advance(dt: number, calm: boolean) {
    if (this.phase === "leaving") {
      this.progress += dt / LEAVE_MS;
      this.veil = 1 - smooth(this.progress);
      if (this.progress < 1 && !calm) return;
      this.pos = this.target = this.arriveAt;
      this.velocity = 0;
      this.phase = "arriving";
      this.progress = 0;
      this.startZ = THRESHOLD;
      this.reach = 0;
      if (this.upcoming) {
        this.day = this.upcoming.light ? 1 : 0;
        const next = this.upcoming;
        this.upcoming = null;
        this.show(next);
      }
      // Papers are there to be used, so the way to them is shorter.
      this.arrival = this.scene.sheet ? 1250 : 1900;
      return;
    }
    this.veil = calm ? 1 : Math.min(1, this.veil + dt / 600);
    if (this.phase !== "arriving") return;
    this.progress = calm ? 1 : Math.min(1, this.progress + dt / this.arrival);
    if (this.progress >= 1) this.phase = "inside";
  }

  private watchSpeed(gap: number) {
    this.slowFrames = gap > 40 && gap < 1000 ? this.slowFrames + 1 : 0;
    if (this.slowFrames < 12 || this.quality <= 0.35) return;
    this.slowFrames = 0;
    this.quality *= 0.7;
  }

  private get endZ(): number {
    const { sheet, pieces } = this.scene;
    return sheet ? SHEET_ROOM : depthOf(Math.max(1, pieces.length - 1)) + PAST_LAST;
  }

  /** The lens: wide screens stand back and see more of the hall. */
  private lens() {
    const W = this.stage.clientWidth;
    const H = this.stage.clientHeight;
    const wide = clamp((W / Math.max(1, H) - 0.5) / 0.9);
    const depth = mix(3, 4.64, wide);
    return { W, H, wide, depth, focal: (0.3 * H * depth) / ART_H };
  }

  /** Where to stand, and which way to look, to see piece i. */
  private poseAt(index: number, close: boolean): Pose {
    const { W, wide, depth, focal } = this.lens();
    const side = sideOf(index);
    const angle = close ? 1.45 : mix(1.08, 0.87, wide);
    const away = close ? 3.4 : depth;
    const offset = Math.atan((close ? -DRAWER / 2 : side * 0.13 * W * wide) / focal);
    const distance = away / Math.cos(offset);
    return {
      x: side * (HALF_WIDTH - distance * Math.sin(angle)),
      z: depthOf(index) - distance * Math.cos(angle),
      yaw: side * angle - offset,
    };
  }

  private viewpoint(): Pose {
    const { sheet, pieces } = this.scene;
    let pose: Pose;
    if (sheet) {
      pose = { x: 0, z: SHEET_ROOM - SHEET_VIEW, yaw: 0 };
    } else if (pieces.length === 0) {
      pose = { x: 0, z: 1.2, yaw: this.lean * 0.03 };
    } else {
      const p = clamp(this.pos, 0, pieces.length - 1);
      const i = Math.floor(p);
      const j = Math.min(i + 1, pieces.length - 1);
      const t = p - i;
      const between = (close: boolean): Pose => {
        const a = this.poseAt(i, close);
        const b = this.poseAt(j, close);
        const s = smooth(t);
        return { x: mix(a.x, b.x, s), z: mix(a.z, b.z, t), yaw: mix(a.yaw, b.yaw, s) };
      };
      pose = between(false);
      if (this.closeness > 0) pose = mixPose(pose, between(true), this.closeness);
      // On a long walk, look down the hall instead of at every picture on the way.
      const rush = 1 / (1 + 0.9 * Math.max(0, Math.abs(this.target - this.pos) - 1));
      pose.x = pose.x * rush + this.lean * 0.05;
      pose.yaw = pose.yaw * rush + this.lean * 0.022;
      pose.z += (this.pos - p) * GAP;
    }

    if (this.phase === "foyer") {
      return {
        x: this.lean * 0.12,
        z: FOYER + Math.sin(this.time / 2600) * 0.09,
        yaw: this.lean * 0.012,
      };
    }
    if (this.phase === "leaving") {
      const t = smooth(this.progress);
      const ahead = { x: this.leftFrom.x * 0.5, z: this.leftFrom.z + 1.4, yaw: this.leftFrom.yaw * 0.45 };
      return mixPose(this.leftFrom, ahead, t);
    }
    if (this.phase === "arriving") {
      const e = this.progress;
      const walk = this.startZ === FOYER ? smooth(e) : 1 - Math.pow(1 - e, 2.6);
      const look = smooth((walk - 0.45) / 0.55);
      return {
        x: pose.x * look,
        z: mix(this.startZ, pose.z, walk),
        yaw: pose.yaw * look,
      };
    }
    return pose;
  }

  private get height(): number {
    return EYE_HEIGHT + Math.sin((this.stride * Math.PI * 2) / 1.45) * 0.022 * this.bob;
  }

  /** The light on piece i, as in the shader. */
  private lightOn(index: number): number {
    const d = (index - this.pos) * GAP;
    return smooth((this.reach - depthOf(index)) / 3) * (0.5 + 0.5 * Math.exp(-d * d * 0.035));
  }

  private place() {
    const { W, H, depth, focal } = this.lens();
    if (!W || !H) return;
    const { cam } = this;
    const up = this.height;
    const away = this.phase === "leaving" || this.phase === "foyer";
    this.stage.style.perspective = `${focal}px`;
    this.stage.style.perspectiveOrigin = `50% ${H * 0.44}px`;
    this.eye.style.left = "50%";
    this.eye.style.top = `${H * 0.44}px`;
    this.eye.style.transform =
      `translateZ(${focal}px) rotateY(${cam.yaw}rad) ` +
      `translate3d(${-cam.x * SCALE}px,${up * SCALE}px,${cam.z * SCALE}px)`;

    const h = (ART_H * focal) / depth;
    const w = (ART_W * focal) / depth;
    this.eye.style.setProperty("--piece-w", `${w}px`);
    this.eye.style.setProperty("--piece-h", `${h}px`);
    const size = (ART_H * SCALE) / h;

    const cos = Math.cos(cam.yaw);
    const sin = Math.sin(cam.yaw);
    const ahead = (x: number, z: number) => (x - cam.x) * sin + (z - cam.z) * cos;
    const at = (x: number, y: number, z: number) =>
      `translate3d(${x * SCALE}px,${-y * SCALE}px,${-z * SCALE}px)`;

    for (const el of this.eye.children) {
      if (!(el instanceof HTMLElement)) continue;
      let opacity = 0;
      let reachable = false;
      if (el.dataset.sign === "door") {
        opacity = this.veil * smooth((-1.2 - cam.z) / 1.5);
        el.style.transform = at(0, 4.62, -WALL_THICKNESS - 0.02);
      } else if (el.dataset.sign === "exit") {
        const z = this.endZ - 0.02;
        opacity = away || this.scene.sheet ? 0 : smooth(cam.z + 0.4) * smooth((this.reach - z) / 4);
        if (ahead(0, z) < 0.5) opacity = 0;
        el.style.transform = at(0, 2, z);
      } else {
        const i = Number(el.dataset.piece);
        const side = sideOf(i);
        const z = depthOf(i);
        const inView = ahead(side * HALF_WIDTH, z) > 0.4;
        // Pictures behind the viewer stay in the tab order; focusing one walks back to it.
        reachable = !away && cam.z > 0;
        el.style.pointerEvents = inView ? "auto" : "none";
        if (!away && inView) {
          opacity = smooth((cam.z + 0.3) / 1.2) * Math.min(1, this.lightOn(i) * 1.25);
        }
        el.style.transform = inView
          ? at(side * (HALF_WIDTH - 0.015), HANG_HEIGHT, z) +
            ` rotateY(${-side * 90}deg) scale(${size})`
          : at(cam.x + sin * 6, up, cam.z + cos * 6);
      }
      el.style.visibility = reachable || opacity > 0.01 ? "visible" : "hidden";
      el.style.opacity = String(opacity);
    }

    // The paper on the end wall is a plain element, kept in step with the walk.
    const host = this.stage.parentElement;
    const papers = this.scene.sheet && !away && !this.upcoming;
    const near = papers ? clamp(SHEET_VIEW / Math.max(0.5, SHEET_ROOM - cam.z), 0.1, 1) : 1;
    host?.style.setProperty("--near", near.toFixed(4));
    host?.style.setProperty("--near-o", papers ? String(smooth((cam.z - 0.2) / 1.6)) : "0");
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
    this.slots = [];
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
    const from = Math.max(0, centre - SLOTS / 2 + 1);
    const to = Math.min(pieces.length - 1, centre + SLOTS / 2);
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
    const { W, H, focal } = this.lens();
    if (!g || !W || !H) return;
    const { pieces, sheet, dim, room } = this.scene;

    const ratio = Math.min(window.devicePixelRatio || 1, 1.5) * this.quality;
    const w = Math.round(W * ratio);
    const h = Math.round(H * ratio);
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
    const paintWall = (name: string, id: RoomId) => {
      const { night, day } = ROOMS[id];
      const [r, green, b] = night.map((v, i) => mix(v, day[i], this.day));
      g.uniform3f(this.uniforms[name], r, green, b);
    };
    two("eye", w / 2, h * 0.56);
    one("f", focal * ratio);
    g.uniform3f(this.uniforms.cam, this.cam.x, this.height, this.cam.z);
    two("yaw", Math.cos(this.cam.yaw), Math.sin(this.cam.yaw));
    one("endZ", this.endZ);
    one("solid", sheet ? 1 : 0);
    one("count", sheet ? 0 : pieces.length);
    one("firstZ", FIRST);
    one("gap", GAP);
    one("at", this.pos);
    one("reach", this.reach);
    one("dim", dim);
    one("lit", this.day);
    one("veil", this.veil);
    two("art", ART_W / 2, ART_H / 2);
    const metre = SHEET_VIEW / focal / 2;
    two(
      "sheet",
      sheet?.color ? Math.min(600, W * 0.86) * metre : 0.01,
      sheet?.color ? Math.max(270, 0.4 * H) * metre : 0.01
    );
    paintWall("here", room);
    paintWall("next", ROOMS[room].next);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
