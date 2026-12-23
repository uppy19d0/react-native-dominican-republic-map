import { MAP_HEIGHT, MAP_MIN_X, MAP_MIN_Y, MAP_WIDTH } from "../data/provinces";

/** Map transform, in viewBox units so it survives rotation and resizing. */
export interface ZoomState {
  scale: number;
  x: number;
  y: number;
}

export interface Point {
  x: number;
  y: number;
}

export const INITIAL_ZOOM: ZoomState = { scale: 1, x: 0, y: 0 };

export const MAP_CENTER: Point = {
  x: MAP_MIN_X + MAP_WIDTH / 2,
  y: MAP_MIN_Y + MAP_HEIGHT / 2,
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Limit the scale and keep the map covering the viewport. */
export function clampZoom(zoom: ZoomState, maxScale: number): ZoomState {
  const scale = clamp(zoom.scale, 1, Math.max(1, maxScale));
  if (scale <= 1.001) return INITIAL_ZOOM;
  const free = 1 - scale;
  return {
    scale,
    x: clamp(zoom.x, (MAP_MIN_X + MAP_WIDTH) * free, MAP_MIN_X * free),
    y: clamp(zoom.y, (MAP_MIN_Y + MAP_HEIGHT) * free, MAP_MIN_Y * free),
  };
}

/** A zoom transform that fits a viewBox bounding box into the view, centered. */
export function fitBounds(bounds: readonly number[], maxScale: number): ZoomState {
  const bx0 = bounds[0] ?? MAP_MIN_X;
  const by0 = bounds[1] ?? MAP_MIN_Y;
  const bx1 = bounds[2] ?? MAP_MIN_X + MAP_WIDTH;
  const by1 = bounds[3] ?? MAP_MIN_Y + MAP_HEIGHT;
  const bw = Math.max(1e-6, bx1 - bx0);
  const bh = Math.max(1e-6, by1 - by0);
  const scale = Math.min(Math.min(MAP_WIDTH / bw, MAP_HEIGHT / bh) * 0.85, maxScale);
  const cx = (bx0 + bx1) / 2;
  const cy = (by0 + by1) / 2;
  return clampZoom(
    {
      scale,
      x: MAP_MIN_X + MAP_WIDTH / 2 - cx * scale,
      y: MAP_MIN_Y + MAP_HEIGHT / 2 - cy * scale,
    },
    maxScale,
  );
}

/** Scale `start` by `factor` while the content under `from` moves to `to`. */
export function transformZoom(
  start: ZoomState,
  factor: number,
  from: Point,
  to: Point,
  maxScale: number,
): ZoomState {
  const scale = clamp(start.scale * factor, 1, Math.max(1, maxScale));
  const ratio = scale / start.scale;
  return clampZoom(
    {
      scale,
      x: to.x - (from.x - start.x) * ratio,
      y: to.y - (from.y - start.y) * ratio,
    },
    maxScale,
  );
}

/** Container pixels to viewBox units, for preserveAspectRatio "xMidYMid meet". */
export function toViewBox(
  point: Point,
  size: { width: number; height: number },
): Point {
  const fit = Math.min(size.width / MAP_WIDTH, size.height / MAP_HEIGHT);
  if (!(fit > 0)) return MAP_CENTER;
  return {
    x: (point.x - (size.width - MAP_WIDTH * fit) / 2) / fit + MAP_MIN_X,
    y: (point.y - (size.height - MAP_HEIGHT * fit) / 2) / fit + MAP_MIN_Y,
  };
}

/** Access timers through globalThis so the package needs no DOM/Node lib types. */
const timers = globalThis as unknown as {
  requestAnimationFrame: (callback: () => void) => number;
  cancelAnimationFrame: (handle: number) => void;
};

export const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;

export function lerpZoom(from: ZoomState, to: ZoomState, t: number): ZoomState {
  return {
    scale: from.scale + (to.scale - from.scale) * t,
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
  };
}

/**
 * Run `onUpdate` with an eased 0..1 progress until it reaches 1, on animation
 * frames. Returns a cancel function. Used for zoom and fill transitions.
 */
export function tween(duration: number, onUpdate: (progress: number) => void): () => void {
  const start = Date.now();
  let handle = 0;
  let cancelled = false;
  const step = () => {
    if (cancelled) return;
    const linear = Math.min(1, (Date.now() - start) / duration);
    onUpdate(easeOutCubic(linear));
    if (linear < 1) handle = timers.requestAnimationFrame(step);
  };
  handle = timers.requestAnimationFrame(step);
  return () => {
    cancelled = true;
    timers.cancelAnimationFrame(handle);
  };
}
