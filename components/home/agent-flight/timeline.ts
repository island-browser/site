// Time to state. Pure functions of the clock (ms), so any moment can be drawn on its own.

import { FARE_PAGE, PAGES } from "./story.ts";

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const progress = (t: number, from: number, to: number) => clamp((t - from) / (to - from));

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const f = (a: number, b: number, u: number) =>
    3 * a * u * (1 - u) * (1 - u) + 3 * b * u * u * (1 - u) + u * u * u;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let u = x;
    for (let i = 0; i < 24; i++) {
      u = (lo + hi) / 2;
      if (f(x1, x2, u) < x) lo = u;
      else hi = u;
    }
    return f(y1, y2, u);
  };
}

/** Arrivals. */
export const easeOut = bezier(0.16, 1, 0.3, 1);
/** The camera. */
export const easeInOut = bezier(0.65, 0, 0.35, 1);
export const easeSoft = bezier(0.45, 0, 0.25, 1);

export const fadeIn = (t: number, at: number, ms = 480) => easeOut(progress(t, at, at + ms));
export const move = (t: number, at: number, ms = 600) => easeInOut(progress(t, at, at + ms));
/** 0..1 between two moments, fading at both ends. */
const between = (t: number, from: number, to: number, inMs: number, outMs: number) =>
  Math.min(fadeIn(t, from, inMs), 1 - move(t, to, outMs));

export const TIMES = {
  plan: 1500,
  /** The person presses Run plan. */
  run: 2900,
  lift: 3100,
  arrive: [5000, 7200, 9400, 13900, 16000, 18100],
  leave: [6400, 8400, 13100, 15000, 17100, 19500],
  /** The camera has pulled back over the whole route. */
  pull: 21100,
  outline: 21200,
  clear: 22000,
  photo: 22600,
  report: 23500,
  end: 25600,
} as const;

export const DURATION = TIMES.end;

/** The permission card opens, and the person presses Allow once. */
export const CONFIRM_AT = TIMES.arrive[FARE_PAGE] + 1000;
export const ALLOW_AT = TIMES.arrive[FARE_PAGE] + 2100;

export interface Status {
  title: string;
  meta: string;
  tone: "waiting" | "working" | "done";
}

/** The page the agent is on: -1 before the first, and it never goes back. */
export function currentPage(t: number): number {
  let page = -1;
  for (let i = 0; i < PAGES.length; i++) {
    if (t >= (i ? TIMES.leave[i - 1] : TIMES.lift + 1000)) page = i;
  }
  return page;
}

export function statusAt(t: number): Status {
  if (t >= TIMES.report) return { title: "Report ready", meta: "6 sources", tone: "done" };
  if (t >= TIMES.leave[5]) return { title: "Compare", meta: "3 islands", tone: "working" };
  if (t >= CONFIRM_AT && t < ALLOW_AT + 100) {
    return { title: "Waiting for you", meta: PAGES[FARE_PAGE].domain, tone: "waiting" };
  }
  const i = currentPage(t);
  if (i >= 0) {
    const page = PAGES[i];
    return { title: `Branch ${page.branch} · ${page.title}`, meta: `page ${i + 1} of 6`, tone: "working" };
  }
  if (t >= TIMES.run) return { title: "Running", meta: "6 pages", tone: "working" };
  return { title: "Research plan", meta: "waiting for you", tone: "waiting" };
}

export const confirmOpacity = (t: number) => between(t, CONFIRM_AT, ALLOW_AT + 250, 380, 280);

export interface PageState {
  /** Opacity of the sheet: 0 until the agent gets there. */
  open: number;
  /** Share of the way down to the fact. */
  scroll: number;
  /** Share of the fact that is marked. */
  mark: number;
  pin: number;
  /** The month menu and the results, on the fare search only. */
  menu: number;
  may: boolean;
  hoverMay: boolean;
  results: number;
}

export function pageState(t: number, i: number): PageState {
  const arrive = TIMES.arrive[i];
  const l = t - arrive;
  const fare = i === FARE_PAGE;
  return {
    open: fadeIn(t, arrive - 750, 600) * (1 - move(t, TIMES.clear, 500)),
    scroll: move(l, fare ? -200 : -100, 600),
    mark: easeInOut(fare ? progress(l, 2750, 3200) : progress(l, 250, 750)),
    pin: progress(l, fare ? 3150 : 700, fare ? 3670 : 1220),
    menu: fare ? between(l, 150, 800, 200, 180) : 0,
    may: fare && l > 720,
    hoverMay: fare && l > 450,
    results: fare ? move(l, 2250, 450) : 0,
  };
}
