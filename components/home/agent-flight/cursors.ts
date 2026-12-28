// Where each helper's cursor is. It is a chain of stops: each one takes over from the last along a
// gentle curve. Points are on the chart, so the cursors keep their place while the camera moves and
// their own size while it zooms.

import {
  FINAL_ZOOM,
  PINS,
  type Point,
  SHEET_SCALE,
  type Stage,
  along,
  onChart,
  routeLegs,
} from "./geometry.ts";
import { FARE_PAGE } from "./story.ts";
import { SEARCH_AT, TIMES, easeInOut, lerp, pageState, progress } from "./timeline.ts";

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
    found = routeLegs(stage.mode, stage.width / FINAL_ZOOM, stage.height / FINAL_ZOOM);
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
export function helperPoint(t: number, k: number, stage: Stage, lead: Point, spots: Spots): Point {
  const [first, second] = legs(stage)[k];
  const [glide, ms] = [TIMES.glide[k], TIMES.glideMs];
  // out of the lead, each to its own side, then along the branch
  const [dx, dy] = SPREAD[k];
  if (t < glide) {
    const out = easeInOut(progress(t, TIMES.emerge[k], glide));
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
    const arrive = TIMES.arrive[i];
    const fact = spots.facts[i];
    // the tip runs under the words as the marker sweeps along them
    const sweep = (now: number) =>
      onSheet(stage, i, [lerp(fact.left, fact.right, pageState(now, i).mark), fact.bottom + 4]);
    const rest = (): Point => onSheet(stage, i, restPlace(stage, i, fact));
    if (i !== FARE_PAGE) {
      return [
        { from: arrive - 400, to: arrive + 350, at: sweep, bow: 0.16 },
        { from: arrive + 1100, to: arrive + 1400, at: rest },
      ];
    }
    const on = (box: Box) => () => onSheet(stage, i, centre(box));
    return [
      { from: arrive - 400, to: arrive + 320, at: on(spots.month), bow: 0.16 },
      { from: arrive + 420, to: arrive + 700, at: on(spots.may) },
      { from: arrive + 850, to: arrive + 1200, at: on(spots.search), bow: -0.14 },
      // it waits there until the person allows the click
      { from: SEARCH_AT + 150, to: arrive + 3300, at: sweep, bow: 0.14 },
      { from: arrive + 3900, to: arrive + 4300, at: rest },
    ];
  };

  const a = 2 * k;
  const b = a + 1;
  return follow(t, along(first, 1), [
    { from: glide + ms, to: glide + ms + 500, at: busy(a) },
    ...read(a),
    { from: TIMES.leave[a], to: TIMES.leave[a] + 250, at: (now) => along(second, progress(now, TIMES.leave[a], TIMES.arrive[b] - 300)) },
    ...read(b),
    { from: TIMES.leave[b], to: TIMES.leave[b] + 500, at: busy(b) },
  ]);
}
