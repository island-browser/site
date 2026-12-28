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
  /** The question types itself in. */
  typed: 1000,
  plan: 1200,
  /** The person presses Run plan. */
  run: 2400,
  /** The camera leaves the plan for a view of all three branches. */
  lift: 2600,
  /** The helpers come out of the lead agent one after another, then glide to their branches. */
  emerge: [3100, 3350, 3600],
  glide: [3900, 4050, 4200],
  glideMs: 1900,
  /** When the camera stands at each page and when it leaves. */
  arrive: [7000, 9400, 12500, 17600, 20700, 23100],
  leave: [8700, 11100, 16900, 19300, 22400, 24800],
  /** The camera pulls back over the whole island. */
  pull: 24800,
  pulled: 25800,
  /** The helpers bring their facts to the report and become one agent again. */
  gather: 25300,
  outline: 25300,
  clear: 25800,
  merge: 26350,
  photo: 26100,
  report: 27000,
  end: 29700,
} as const;

export const DURATION = TIMES.end;

/** The permission card opens, and the person presses Allow once. */
export const CONFIRM_AT = TIMES.arrive[FARE_PAGE] + 1250;
export const ALLOW_AT = TIMES.arrive[FARE_PAGE] + 2400;
/** The helper presses the search button, only after that. */
export const SEARCH_AT = ALLOW_AT + 450;

export interface Status {
  title: string;
  meta: string;
  tone: "waiting" | "working" | "done";
}

/** The page the camera is on or coming to, or -1 while it is over the chart. */
export function currentPage(t: number): number {
  return PAGES.findIndex((_, i) => {
    // within a branch the camera goes straight from one page to the next
    const from = i % 2 ? TIMES.leave[i - 1] : TIMES.arrive[i] - 600;
    return t >= from && t < TIMES.leave[i];
  });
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
  if (t >= TIMES.emerge[0]) return { title: "3 agents working", meta: "6 pages", tone: "working" };
  if (t >= TIMES.run) return { title: "Running", meta: "6 pages", tone: "working" };
  return { title: "Research plan", meta: "waiting for you", tone: "waiting" };
}

/** 0..1 while a helper runs its cursor under the words: its name steps aside. */
export function readingAt(t: number, i: number): number {
  const l = t - TIMES.arrive[i];
  return i === FARE_PAGE ? between(l, 3000, 4350, 200, 250) : between(l, 250, 1450, 200, 250);
}

export const confirmOpacity = (t: number) => between(t, CONFIRM_AT, ALLOW_AT + 200, 380, 250);

/** The photograph, and the chart under it, settle in slowly from a little farther off. */
export const pushAt = (t: number) => 0.97 + 0.03 * easeSoft(progress(t, TIMES.pulled, DURATION));

/** How far helper `k` has come along the way to its first and then its second page. */
export function routeDrawn(t: number, k: number): [number, number] {
  return [
    easeSoft(progress(t, TIMES.glide[k], TIMES.glide[k] + TIMES.glideMs)),
    easeSoft(progress(t, TIMES.leave[2 * k], TIMES.arrive[2 * k + 1] - 300)),
  ];
}

export interface PageState {
  /** Opacity of the sheet: 0 until its helper gets there. */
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
  const l = t - TIMES.arrive[i];
  const fare = i === FARE_PAGE;
  // a branch's first page opens when its helper gets there, the second when the helper moves on
  const opens = i % 2 === 0 ? TIMES.glide[i / 2] + TIMES.glideMs - 300 : TIMES.leave[i - 1] + 100;
  return {
    open: fadeIn(t, opens, 500) * (1 - move(t, TIMES.clear, 500)),
    scroll: move(l, -200, 600),
    mark: easeInOut(fare ? progress(l, 3300, 3900) : progress(l, 450, 1100)),
    pin: progress(l, fare ? 3850 : 1100, fare ? 4300 : 1550),
    menu: fare ? between(l, 340, 900, 200, 180) : 0,
    may: fare && l > 780,
    hoverMay: fare && l > 600,
    results: fare ? move(t, SEARCH_AT + 100, 450) : 0,
  };
}
