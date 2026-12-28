// Where things stand. Positions are fractions of the stage, so the finished picture can be laid out
// by CSS alone (server render, no script), and the script uses the same numbers in pixels.

import { COAST_TALL, COAST_WIDE } from "./coast.ts";
import { TIMES, clamp, easeInOut, lerp, progress } from "./timeline.ts";

export type Point = [number, number];
/** compact: portrait stage under 620px. medium: under 920px. */
export type Mode = "wide" | "medium" | "compact";

export const modeFor = (width: number): Mode => (width < 620 ? "compact" : width < 920 ? "medium" : "wide");

const fractions = (points: Point[], w: number, h: number): Point[] => points.map(([x, y]) => [x / w, y / h]);

/** The six pins on the island; each page's sheet hangs below its pin. */
export const PINS: Record<Mode, Point[]> = {
  wide: fractions([[170, 390], [278, 268], [500, 332], [640, 380], [540, 520], [300, 540]], 1180, 738),
  medium: [[0.12, 0.53], [0.19, 0.34], [0.34, 0.43], [0.46, 0.53], [0.39, 0.73], [0.19, 0.74]],
  compact: fractions([[62, 130], [110, 72], [212, 94], [276, 142], [226, 202], [104, 200]], 360, 450),
};

/** Where the question lies before the plan runs. */
export const ORIGIN: Record<Mode, Point> = {
  wide: [84 / 1180, 682 / 738],
  medium: [84 / 1180, 682 / 738],
  compact: [40 / 360, 310 / 450],
};

export const BRANCH_LABELS: Record<Mode, Point[]> = {
  wide: fractions([[168, 318], [578, 300], [420, 572]], 1180, 738),
  medium: fractions([[168, 318], [578, 300], [420, 572]], 1180, 738),
  compact: fractions([[58, 96], [282, 108], [165, 225]], 360, 450),
};

/** The two photographs, and the units their SVG layers are drawn in. */
export const PHOTO = {
  wide: { width: 1600, height: 1000, coast: COAST_WIDE },
  tall: { width: 1080, height: 1350, coast: COAST_TALL },
};

const n = (v: number) => v.toFixed(1);
export const linePath = (points: Point[], closed = false) =>
  "M" + points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L") + (closed ? "Z" : "");

/** A quiet wobbly ring of smooth curves; the same seed gives the same ring. */
export function ring(cx: number, cy: number, rx: number, ry: number, seed: number, wobble: number): string {
  const count = 36;
  const points = Array.from({ length: count }, (_, i): Point => {
    const a = (i / count) * Math.PI * 2;
    const w =
      1 +
      wobble *
        (Math.sin(3 * a + seed) * 0.6 + Math.sin(5 * a + seed * 2.3) * 0.3 + Math.sin(9 * a + seed * 0.7) * 0.12);
    return [cx + Math.cos(a) * rx * w, cy + Math.sin(a) * ry * w];
  });
  const p = (i: number) => points[(i + count) % count];
  const curves = points.map((from, i) => {
    const to = p(i + 1);
    const c1 = [from[0] + (to[0] - p(i - 1)[0]) / 6, from[1] + (to[1] - p(i - 1)[1]) / 6];
    const c2 = [to[0] - (p(i + 2)[0] - from[0]) / 6, to[1] - (p(i + 2)[1] - from[1]) / 6];
    return `C${[...c1, ...c2, ...to].map(n).join(" ")}`;
  });
  return `M${n(points[0][0])} ${n(points[0][1])}${curves.join("")}Z`;
}

/** Catmull-Rom through the points, `steps` samples per leg. Returns one list per leg. */
function legsThrough(p: Point[], steps: number): Point[][] {
  return p.slice(0, -1).map((b, i) => {
    const a = p[i - 1] ?? b;
    const c = p[i + 1];
    const d = p[i + 2] ?? c;
    return Array.from({ length: steps + 1 }, (_, j) => {
      const u = j / steps;
      const at = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * u +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u);
      return [at(0), at(1)] as Point;
    });
  });
}

const chunks = (points: Point[], count: number) => {
  const size = (points.length - 1) / count;
  return Array.from({ length: count }, (_, i) =>
    points.slice(Math.round(i * size), Math.round((i + 1) * size) + 1),
  );
};

/** The route from the question through the six pins, in pieces so it can be drawn bit by bit. */
export function routePieces(mode: Mode, width: number, height: number): string[] {
  const points = [ORIGIN[mode], ...PINS[mode]].map(([x, y]) => [x * width, y * height] as Point);
  return legsThrough(points, 32).flatMap((leg) => chunks(leg, 4).map((piece) => linePath(piece)));
}

/** The coast as three rings on the chart, each cut in pieces that start on the far side. */
export function coastRings(shape: "wide" | "tall", width: number, height: number): string[][] {
  const photo = PHOTO[shape];
  const shore = photo.coast.map(([x, y]) => [(x / photo.width) * width, (y / photo.height) * height] as Point);
  const mid = shore.reduce<Point>((a, p) => [a[0] + p[0] / shore.length, a[1] + p[1] / shore.length], [0, 0]);
  return [1, 1.09, 1.19].map((f) => {
    const scaled = shore.map((p) => [mid[0] + (p[0] - mid[0]) * f, mid[1] + (p[1] - mid[1]) * f] as Point);
    const half = scaled.length / 2;
    const turned = [...scaled.slice(half), ...scaled.slice(0, half)];
    return chunks([...turned, turned[0]], 24).map((piece) => linePath(piece));
  });
}

/* ------------------------------------------------------------- camera */

/** The chart is the stage divided by this; the last view shows it at this scale. */
export const FINAL_ZOOM = 0.37;
/** Sheets are drawn at this scale on the chart, so at STOP_ZOOM one sheet pixel is one screen pixel. */
export const SHEET_SCALE = 0.4;
export const STOP_ZOOM = 1 / SHEET_SCALE;

export interface Stage {
  mode: Mode;
  width: number;
  height: number;
  sheet: { width: number; height: number };
  /** How far the sheet's centre sits below the stage's centre at a stop. */
  drop: number;
}

export function stageFor(width: number, height: number): Stage {
  const mode = modeFor(width);
  const [top, bottom, side] = mode === "compact" ? [82, 14, 12] : [62, 16, 24];
  return {
    mode,
    width,
    height,
    sheet: { width: Math.min(940, width - side * 2), height: Math.min(620, height - top - bottom) },
    drop: (top - bottom) / 2,
  };
}

/** A fraction of the stage as a point on the chart. */
export const onChart = (stage: Stage, [x, y]: Point): Point => [
  (x * stage.width) / FINAL_ZOOM,
  (y * stage.height) / FINAL_ZOOM,
];

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

export function cameraAt(t: number, stage: Stage): Camera {
  const [ox, oy] = onChart(stage, ORIGIN[stage.mode]);
  const stops: Camera[] = PINS[stage.mode].map((pin) => {
    const [x, y] = onChart(stage, pin);
    return { x, y: y + (stage.sheet.height * SHEET_SCALE) / 2 - stage.drop / STOP_ZOOM, zoom: STOP_ZOOM };
  });
  const whole = { x: stage.width / 2 / FINAL_ZOOM, y: stage.height / 2 / FINAL_ZOOM };
  const start = { x: ox, y: oy, zoom: STOP_ZOOM };
  const over = { x: whole.x, y: whole.y + (stage.mode === "compact" ? 0 : 10), zoom: 0.39 };
  const legs = [
    { a: TIMES.lift, b: TIMES.lift + 900, from: start, to: over, dip: 0 },
    { a: TIMES.lift + 1000, b: TIMES.arrive[0], from: over, to: stops[0], dip: 0 },
    ...stops.slice(1).map((to, i) => ({
      a: TIMES.leave[i],
      b: TIMES.arrive[i + 1],
      from: stops[i],
      to,
      // a higher arc when the flight crosses to another branch
      dip: i === 1 || i === 3 ? 1.05 : 0.75,
    })),
    { a: TIMES.leave[5], b: TIMES.pull, from: stops[5], to: { ...whole, zoom: FINAL_ZOOM }, dip: 0 },
  ];

  let camera: Camera = start;
  for (const leg of legs) {
    if (t < leg.a) break;
    const k = progress(t, leg.a, leg.b);
    const e = easeInOut(k);
    const zoom = Math.exp(lerp(Math.log(leg.from.zoom), Math.log(leg.to.zoom), e) - leg.dip * Math.sin(Math.PI * e));
    let along = e;
    // zooming a long way: move the centre in step with the scale so the target stays in frame
    if (Math.abs(leg.from.zoom - leg.to.zoom) > 0.2 && !leg.dip) {
      along = clamp((1 / zoom - 1 / leg.from.zoom) / (1 / leg.to.zoom - 1 / leg.from.zoom));
    }
    camera = { x: lerp(leg.from.x, leg.to.x, along), y: lerp(leg.from.y, leg.to.y, along), zoom };
  }
  return camera;
}
