// Where each helper's cursor is. It is a chain of stops: each one takes over from the last along a
// gentle curve. Points are on the chart, so the cursors keep their place while the camera moves and
// their own size while it zooms.

import {
  type Camera,
  PINS,
  type Point,
  SHEET_SCALE,
  type Stage,
  along,
  chartRoutes,
  onChart,
} from "./geometry.ts";
import { FARE_PAGE } from "./story.ts";
import {
  type Cut,
  FULL,
  clamp,
  currentPage,
  easeInOut,
  fadeIn,
  lerp,
  pageState,
  progress,
  readingAt,
  searchAt,
} from "./timeline.ts";

/** A place on a page, in the sheet's own pixels. */
export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface Spots {
  /** The marked fact of each page, as it stands once the page has scrolled to it. */
  facts: Box[];
  /** The month field, the May option and the search button on the fare search. */
  month: Box;
  may: Box;
  search: Box;
}

const centre = (b: Box): Point => [(b.left + b.right) / 2, (b.top + b.bottom) / 2 + 2];

/** A point of page `i`'s sheet on the chart. The sheet hangs from the page's pin. */
export function onSheet(stage: Stage, i: number, [u, v]: Point): Point {
  const [x, y] = onChart(stage, PINS[stage.mode][i]);
  return [x + (u - stage.sheet.width / 2) * SHEET_SCALE, y + v * SHEET_SCALE];
}

/** How far from the lead each helper comes to stand before it sets off, on the chart. */
const SPREAD: Point[] = [
  [40, -150],
  [220, -20],
  [130, 140],
];

const legsOf = new WeakMap<Stage, Point[][][]>();
/** The routes on the chart for this stage, worked out once. */
function legs(stage: Stage) {
  let found = legsOf.get(stage);
  if (!found) {
    found = chartRoutes(stage);
    legsOf.set(stage, found);
  }
  return found;
}

interface Stop {
  from: number;
  to: number;
  at: (t: number) => Point;
  /** How far the way there bows, as a share of its length. */
  bow?: number;
}

function follow(t: number, start: Point, stops: Stop[]): Point {
  let point = start;
  for (const stop of stops) {
    if (t < stop.from) break;
    const k = easeInOut(progress(t, stop.from, stop.to));
    const target = stop.at(t);
    const bow = (stop.bow ?? 0) * Math.sin(Math.PI * k);
    point = [
      lerp(point[0], target[0], k) + (point[1] - target[1]) * bow,
      lerp(point[1], target[1], k) + (target[0] - point[0]) * bow,
    ];
  }
  return point;
}

/**
 * Where a helper waits once it has read the fact: on empty paper, so that neither its arrow nor its
 * name lies on a label next to the number.
 */
function restPlace({ mode, sheet }: Stage, i: number, fact: Box): Point {
  const middle = (fact.top + fact.bottom) / 2 - 6;
  // under the price of the flight, where the row has nothing
  if (i === FARE_PAGE) return [fact.right - 12, fact.bottom + 14];
  // above the price of the room, beside its dates
  if (i === 4) return [fact.right + 40, fact.top - 20];
  if (mode === "compact") {
    if (i === 0) return [sheet.width * 0.8, middle];
    return [sheet.width * 0.66, fact.bottom + (i === 5 ? 80 : 58)];
  }
  if (i === 0) return [Math.max(fact.right + 22, sheet.width * 0.74), middle];
  if (i === 5) return [fact.right + 40, fact.top - 4];
  // a fact near the edge of its page has no room for a name beside it
  if (fact.right > sheet.width * 0.78) return [fact.right - 60, fact.bottom + 34];
  return [fact.right + 22, middle];
}

/** Where the lead agent stands: the top right corner of the plan card. */
export function leadPoint(stage: Stage, origin: Point, card: { width: number; height: number }): Point {
  return [
    origin[0] + (card.width / 2 - 56) * SHEET_SCALE,
    origin[1] + (18 - card.height / 2) * SHEET_SCALE,
  ];
}

/** Helper `k` (0 to 2) at time `t`: it reads pages 2k and 2k + 1. */
export function helperPoint(
  t: number,
  k: number,
  stage: Stage,
  lead: Point,
  spots: Spots,
  cut: Cut = FULL,
): Point {
  const { times, pace } = cut;
  const [first, second] = legs(stage)[k];
  const [glide, ms] = [times.glide[k], times.glideMs];
  // out of the lead, each to its own side, then along the branch
  const [dx, dy] = SPREAD[k];
  if (t < glide) {
    const out = easeInOut(progress(t, times.emerge[k], glide));
    return [lead[0] + out * dx, lead[1] + out * dy];
  }
  if (t < glide + ms) {
    const share = easeInOut(progress(t, glide, glide + ms));
    const [x, y] = along(first, share);
    const off = 1 - easeInOut(progress(t, glide, glide + 1200));
    return [x + off * (lead[0] - first[0][0] + dx), y + off * (lead[1] - first[0][1] + dy)];
  }

  const { width, height } = stage.sheet;
  /** Small movements while the helper works and the camera is elsewhere. */
  const busy = (i: number) => (now: number) =>
    onSheet(stage, i, [
      width * 0.62 + width * 0.11 * Math.sin(now / 430 + i * 2),
      height * 0.6 + height * 0.11 * Math.sin(now / 310 + i),
    ]);

  const read = (i: number): Stop[] => {
    const arrive = times.arrive[i];
    const at = (offset: number) => arrive + offset / pace;
    const fact = spots.facts[i];
    // the tip runs under the words as the marker sweeps along them
    const sweep = (now: number) =>
      onSheet(stage, i, [lerp(fact.left, fact.right, pageState(now, i, cut).mark), fact.bottom + 4]);
    const rest = (): Point => onSheet(stage, i, restPlace(stage, i, fact));
    if (i !== FARE_PAGE) {
      return [
        { from: at(-400), to: at(350), at: sweep, bow: 0.16 },
        { from: at(1100), to: at(1400), at: rest },
      ];
    }
    const on = (box: Box) => () => onSheet(stage, i, centre(box));
    return [
      { from: at(-400), to: at(320), at: on(spots.month), bow: 0.16 },
      { from: at(420), to: at(700), at: on(spots.may) },
      { from: at(850), to: at(1200), at: on(spots.search), bow: -0.14 },
      // it waits there until the person allows the click
      { from: searchAt(cut) + 150 / pace, to: at(3300), at: sweep, bow: 0.14 },
      { from: at(3900), to: at(4300), at: rest },
    ];
  };

  const a = 2 * k;
  const b = a + 1;
  return follow(t, along(first, 1), [
    { from: glide + ms, to: glide + ms + 500, at: busy(a) },
    ...read(a),
    { from: times.leave[a], to: times.leave[a] + 250, at: (now) => along(second, progress(now, times.leave[a], times.arrive[b] - 300)) },
    ...read(b),
    { from: times.leave[b], to: times.leave[b] + 500, at: busy(b) },
  ]);
}

/** A name tag, as it lies from its cursor's tip on the screen. */
export interface Tag {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface CursorState {
  /** The tip on the screen. */
  x: number;
  y: number;
  opacity: number;
  /** Opacity of the name tag within the cursor. */
  name: number;
}

export interface Scenery {
  lead: Point;
  /** Where on the screen the helpers join again, at the report's place. */
  report: { x: number; y: number };
  spots: Spots;
  /** The tags of the lead and the three helpers. */
  tags: Tag[];
  cut?: Cut;
}

/** Room that opens between two tags, in pixels: negative while they overlap. */
function gap(a: CursorState, i: Tag, b: CursorState, j: Tag) {
  const x = Math.max(b.x + j.left - (a.x + i.left + i.width), a.x + i.left - (b.x + j.left + j.width));
  const y = Math.max(b.y + j.top - (a.y + i.top + i.height), a.y + i.top - (b.y + j.top + j.height));
  return Math.max(x, y);
}

/** The lead and the three helpers as they show on the screen at time `t`. */
export function cursorsAt(t: number, stage: Stage, camera: Camera, scenery: Scenery): CursorState[] {
  const { lead, report, spots, tags, cut = FULL } = scenery;
  const { times } = cut;
  const toScreen = ([x, y]: Point) => ({
    x: (x - camera.x) * camera.zoom + stage.width / 2,
    y: (y - camera.y) * camera.zoom + stage.height / 2,
  });
  const current = currentPage(t, cut);
  const reading = current >= 0 ? Math.floor(current / 2) : -1;
  const merged = progress(t, times.merge, times.merge + 300);

  const helpers = [0, 1, 2].map((k): CursorState => {
    const from = toScreen(helperPoint(t, k, stage, lead, spots, cut));
    const bring = easeInOut(progress(t, times.gather + k * 80, times.gather + 800 + k * 80));
    // up close only the helper whose page this is shows, so no other cursor covers its words
    const near = t < times.arrive[cut.visits[0]] - 900 || k === reading ? 1 : clamp((1.3 - camera.zoom) / 0.5);
    return {
      x: lerp(from.x, report.x + (k - 1) * 96, bring),
      y: lerp(from.y, report.y + Math.abs(k - 1) * 30, bring) - Math.sin(Math.PI * bring) * 30,
      opacity: fadeIn(t, times.emerge[k], 300) * near * (1 - merged),
      // the helpers' names leave before the lead's comes back in the same place
      name: (1 - (k === reading ? readingAt(t, current, cut) : 0)) * (1 - clamp(merged * 2)),
    };
  });

  const back = t >= times.gather;
  const main: CursorState = {
    ...(back ? report : toScreen(lead)),
    opacity: back
      ? merged * (1 - progress(t, times.dismiss, times.dismiss + 450))
      : fadeIn(t, times.run + 100, 300) * (1 - progress(t, times.leadAway, times.leadAway + 500)),
    name: back ? clamp(merged * 2 - 1) : 1,
  };

  // where two tags would touch, the later one gives way: the lead first, then the helpers in turn
  const all = [main, ...helpers];
  const shown = (c: CursorState) => c.opacity > 0.001 && c.name > 0.001;
  all.forEach((c, i) => {
    let room = 1;
    for (let j = 0; j < i; j++) {
      if (shown(all[j])) room = Math.min(room, clamp((gap(c, tags[i], all[j], tags[j]) - 2) / 10));
    }
    c.name *= room;
  });
  return all;
}
