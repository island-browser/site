// Where things stand. Positions are fractions of the stage, so the finished picture can be laid out
// by CSS alone (server render, no script), and the script uses the same numbers in pixels.

import { COAST_TALL, COAST_WIDE } from "./coast.ts";
import { type Cut, FULL, clamp, easeInOut, lerp, progress, pushAt } from "./timeline.ts";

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

/** A point each branch bends through on its way out from the question. */
const VIA: Record<Mode, Point[]> = {
  wide: fractions([[88, 500], [300, 545], [330, 668]], 1180, 738),
  medium: fractions([[88, 500], [300, 545], [330, 668]], 1180, 738),
  compact: fractions([[28, 200], [104, 232], [116, 318]], 360, 450),
};

/** Where the question lies before the plan runs. */
export const ORIGIN: Record<Mode, Point> = {
  wide: [84 / 1180, 682 / 738],
  medium: [84 / 1180, 682 / 738],
  compact: [40 / 360, 310 / 450],
};

export const BRANCH_LABELS: Record<Mode, Point[]> = {
  wide: fractions([[110, 318], [578, 270], [440, 645]], 1180, 738),
  medium: fractions([[110, 318], [578, 270], [440, 645]], 1180, 738),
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

/**
 * Three branches out of the question: each goes to its first page's pin and then to its second.
 * Returns, per branch, the two legs as points.
 */
export function routeLegs(mode: Mode, width: number, height: number): Point[][][] {
  const scale = ([x, y]: Point): Point => [x * width, y * height];
  return [0, 1, 2].map((k) => {
    const points = [ORIGIN[mode], VIA[mode][k], PINS[mode][2 * k], PINS[mode][2 * k + 1]];
    const [out, on, next] = legsThrough(points.map(scale), 32);
    return [[...out, ...on.slice(1)], next];
  });
}

/** A leg in short paths, so that it can be drawn bit by bit. */
export const legPieces = (leg: Point[]) => chunks(leg, ROUTE_PIECES).map((piece) => linePath(piece));
export const ROUTE_PIECES = 8;

/** The point a share of the way along a leg. */
export function along(leg: Point[], k: number): Point {
  const at = clamp(k) * (leg.length - 1);
  const i = Math.min(leg.length - 2, Math.floor(at));
  return [lerp(leg[i][0], leg[i + 1][0], at - i), lerp(leg[i][1], leg[i + 1][1], at - i)];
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

/** The beach's bounds, as fractions of a photograph. */
export function islandBox(shape: "wide" | "tall") {
  const { width, height, coast } = PHOTO[shape];
  const xs = coast.map(([x]) => x / width);
  const ys = coast.map(([, y]) => y / height);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

/** How far the shallows reach past the beach, as a fraction of the wide photograph. */
export const SHALLOWS = 0.045;
/** The narrowest stretch of sea the opening's last words can stand on, beside the island. */
export const SEA_FOR_WORDS = 236;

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
  /** Where the photograph lies on the stage, in stage pixels. */
  frame: { x: number; y: number; width: number; height: number };
}

export function stageFor(width: number, height: number, cover = false): Stage {
  const mode = modeFor(width);
  const [top, bottom, side] = mode === "compact" ? [82, 14, 12] : [62, 16, 24];
  return {
    mode,
    width,
    height,
    frame: cover ? coverFrame(mode, width, height) : { x: 0, y: 0, width, height },
    sheet: { width: Math.min(940, width - side * 2), height: Math.min(620, height - top - bottom) },
    drop: (top - bottom) / 2,
  };
}

/**
 * On a stage of any shape the photograph, and everything pinned to it, keeps its own shape and
 * covers the stage. An upright stage is not covered all the way, so that the island stays whole;
 * there the photograph has more sea above and below. A wide stage narrower than the photograph cuts
 * it on the right, not through the island, as long as that leaves open sea beside the island.
 */
function coverFrame(mode: Mode, width: number, height: number) {
  const shape = mode === "compact" ? PHOTO.tall : PHOTO.wide;
  const aspect = shape.width / shape.height;
  let w = Math.max(width, height * aspect);
  if (mode === "compact") w = Math.min(w, width * 1.16);
  const h = w / aspect;
  let x = (width - w) / 2;
  if (mode !== "compact") {
    const island = islandBox("wide");
    const leftward = 8 - island.left * w;
    const sea = width - leftward - (island.right + SHALLOWS) * w;
    if (sea < SEA_FOR_WORDS) x = width / 2 - ((island.left + island.right) / 2) * w;
    else x = leftward;
    x = Math.min(0, Math.max(width - w, x));
  }
  return { x, y: (height - h) * 0.45, width: w, height: h };
}

/** A fraction of the photograph's frame as a point on the chart. */
export const onChart = ({ frame }: Stage, [x, y]: Point): Point => [
  (frame.x + x * frame.width) / FINAL_ZOOM,
  (frame.y + y * frame.height) / FINAL_ZOOM,
];

/** The routes where they lie on the chart. */
export function chartRoutes({ mode, frame }: Stage): Point[][][] {
  const [dx, dy] = [frame.x / FINAL_ZOOM, frame.y / FINAL_ZOOM];
  return routeLegs(mode, frame.width / FINAL_ZOOM, frame.height / FINAL_ZOOM).map((legs) =>
    legs.map((leg) => leg.map(([x, y]): Point => [x + dx, y + dy])),
  );
}

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

/** A view that holds the question, all six pins and the sheets under them. */
export function branchesView(stage: Stage): Camera {
  const sheetWidth = stage.sheet.width * SHEET_SCALE;
  const sheetHeight = stage.sheet.height * SHEET_SCALE;
  const [ox, oy] = onChart(stage, ORIGIN[stage.mode]);
  let [left, right, top, bottom] = [ox - 100, ox + 100, oy, oy + 80];
  for (const pin of PINS[stage.mode]) {
    const [x, y] = onChart(stage, pin);
    left = Math.min(left, x - sheetWidth / 2);
    right = Math.max(right, x + sheetWidth / 2);
    top = Math.min(top, y - 60);
    bottom = Math.max(bottom, y + sheetHeight);
  }
  const zoom = Math.min((stage.width * 0.9) / (right - left), (stage.height * 0.82) / (bottom - top));
  return { x: (left + right) / 2, y: (top + bottom) / 2 - 14 / zoom, zoom };
}

export function cameraAt(t: number, stage: Stage, cut: Cut = FULL): Camera {
  const [ox, oy] = onChart(stage, ORIGIN[stage.mode]);
  const stops: Camera[] = PINS[stage.mode].map((pin) => {
    const [x, y] = onChart(stage, pin);
    return { x, y: y + (stage.sheet.height * SHEET_SCALE) / 2 - stage.drop / STOP_ZOOM, zoom: STOP_ZOOM };
  });
  const middle = { x: stage.width / 2 / FINAL_ZOOM, y: stage.height / 2 / FINAL_ZOOM };
  const start = { x: ox, y: oy, zoom: STOP_ZOOM };
  const fan = branchesView(stage);
  const { arrive, leave, hop, lift, pull, pulled } = cut.times;
  const { visits } = cut;
  const first = visits[0];
  const moves = [
    { a: lift, b: lift + 1000, from: start, to: fan, dip: 0 },
    { a: arrive[first] - 900, b: arrive[first], from: fan, to: stops[first], dip: 0 },
  ];
  visits.slice(1).forEach((next, n) => {
    const last = visits[n];
    if (next === last + 1 && next % 2) {
      moves.push({ a: leave[last], b: arrive[next], from: stops[last], to: stops[next], dip: 0.4 });
    } else {
      // over to the whole chart between branches, where the others are seen at work
      moves.push({ a: leave[last], b: leave[last] + hop, from: stops[last], to: fan, dip: 0 });
      moves.push({ a: arrive[next] - hop, b: arrive[next], from: fan, to: stops[next], dip: 0 });
    }
  });
  const whole = { ...middle, zoom: FINAL_ZOOM * pushAt(0, cut) };
  moves.push({ a: pull, b: pulled, from: stops[visits[visits.length - 1]], to: whole, dip: 0 });

  let camera: Camera = start;
  for (const leg of moves) {
    if (t < leg.a) break;
    const k = progress(t, leg.a, leg.b);
    const e = easeInOut(k);
    const zoom = Math.exp(lerp(Math.log(leg.from.zoom), Math.log(leg.to.zoom), e) - leg.dip * Math.sin(Math.PI * e));
    let share = e;
    // zooming a long way: move the centre in step with the scale so the target stays in frame
    if (Math.abs(leg.from.zoom - leg.to.zoom) > 0.2 && !leg.dip) {
      share = clamp((1 / zoom - 1 / leg.from.zoom) / (1 / leg.to.zoom - 1 / leg.from.zoom));
    }
    camera = { x: lerp(leg.from.x, leg.to.x, share), y: lerp(leg.from.y, leg.to.y, share), zoom };
  }
  return t >= pulled ? { ...middle, zoom: FINAL_ZOOM * pushAt(t, cut) } : camera;
}
