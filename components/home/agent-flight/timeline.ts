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

export interface Times {
  /** The question types itself in. */
  typed: number;
  plan: number;
  /** The person presses Run plan. */
  run: number;
  /** The camera leaves the plan for a view of all three branches. */
  lift: number;
  /** The helpers come out of the lead agent one after another, then glide to their branches. */
  emerge: readonly number[];
  glide: readonly number[];
  glideMs: number;
  leadAway: number;
  /** When each page is read, and when its helper leaves it. */
  arrive: readonly number[];
  leave: readonly number[];
  /** How long the camera takes to or from the view of the branches between them. */
  hop: number;
  /** The camera pulls back over the whole island. */
  pull: number;
  pulled: number;
  /** The helpers bring their facts to one place and become one agent again. */
  gather: number;
  outline: number;
  clear: number;
  merge: number;
  /** The lead agent goes. */
  dismiss: number;
  /** The turn: the outline of an Island window draws itself around the chart. */
  window: number;
  /** The chart leaves the page area. */
  fade: number;
  /** The report's heading comes up in the page area. */
  report: number;
  /** When each page leaves for the side panel, and how long it flies. Its line follows it. */
  fly: readonly number[];
  flyMs: readonly number[];
  end: number;
}

/** One telling of the story: its clock and which pages the camera goes to. */
export interface Cut {
  times: Times;
  /** How fast a page is read, against the full story. */
  pace: number;
  visits: readonly number[];
}

/** Later than any story lasts. */
const NEVER = 1e9;

/** The six flights from `start`: one place to look at a time, and each a little quicker. */
const flights = (start: number) => ({
  fly: [0, 600, 1140, 1620, 2050, 2440].map((v) => start + v),
  flyMs: [500, 440, 380, 340, 300, 280],
});

/** When page `i`'s row stands in the panel. */
export const landedAt = (cut: Cut, i: number) => cut.times.fly[i] + cut.times.flyMs[i];
/** When the report has its last line. */
export const completeAt = (cut: Cut) => landedAt(cut, 5) + 300;

/** The whole story, ending on the report. */
export const FULL: Cut = {
  pace: 1,
  visits: [0, 1, 2, 3, 4, 5],
  times: {
    typed: 1000,
    plan: 1200,
    run: 2400,
    lift: 2600,
    emerge: [3100, 3350, 3600],
    glide: [3900, 4050, 4200],
    glideMs: 1900,
    leadAway: 5200,
    arrive: [7000, 9400, 12500, 17600, 20700, 23100],
    leave: [8700, 11100, 16900, 19300, 22400, 24800],
    hop: 600,
    pull: 24800,
    pulled: 25800,
    gather: 25300,
    outline: 24700,
    clear: NEVER,
    merge: 25900,
    dismiss: 27650,
    window: 24900,
    fade: 25300,
    report: 25400,
    ...flights(25700),
    end: 30000,
  },
};

/**
 * The opening of the site: one page on each branch, the others read while the camera is elsewhere.
 * It ends on the window with its report, from which the site's page grows.
 */
export const SHORT: Cut = {
  pace: 1.35,
  visits: [0, 2, 5],
  times: {
    typed: 500,
    plan: 550,
    run: 1200,
    lift: 1350,
    emerge: [1550, 1650, 1750],
    glide: [1900, 2000, 2100],
    glideMs: 1200,
    leadAway: 2900,
    arrive: [3200, 4700, 5200, 8600, 4000, 9200],
    leave: [4200, 5900, 8200, 9500, 7700, 9900],
    hop: 500,
    pull: 9900,
    pulled: 10600,
    gather: 10000,
    outline: 9800,
    clear: NEVER,
    merge: 10700,
    dismiss: 12900,
    window: 10250,
    fade: 10550,
    report: 10700,
    ...flights(11100),
    end: 15550,
  },
};

export const TIMES = FULL.times;
export const DURATION = TIMES.end;

/** The permission card opens, the person presses Allow once, and only then does the helper search. */
export const confirmAt = (cut: Cut) => cut.times.arrive[FARE_PAGE] + 1250 / cut.pace;
export const allowAt = (cut: Cut) => cut.times.arrive[FARE_PAGE] + 2400 / cut.pace;
export const searchAt = (cut: Cut) => allowAt(cut) + 450 / cut.pace;
export const CONFIRM_AT = confirmAt(FULL);
export const ALLOW_AT = allowAt(FULL);
export const SEARCH_AT = searchAt(FULL);

export interface Status {
  title: string;
  meta: string;
  tone: "waiting" | "working" | "done";
}

/** The page the camera is on or coming to, or -1 while it is over the chart. */
export function currentPage(t: number, cut: Cut = FULL): number {
  const { arrive, leave } = cut.times;
  const found = cut.visits.find((i) => {
    // within a branch the camera goes straight from one page to the next
    const from = i % 2 && cut.visits.includes(i - 1) ? leave[i - 1] : arrive[i] - 600;
    return t >= from && t < leave[i];
  });
  return found ?? -1;
}

export function statusAt(t: number, cut: Cut = FULL): Status {
  if (t >= completeAt(cut)) return { title: "Report ready", meta: "6 sources", tone: "done" };
  if (t >= cut.times.pull) return { title: "Compare", meta: "3 islands", tone: "working" };
  if (t >= confirmAt(cut) && t < allowAt(cut) + 100) {
    return { title: "Waiting for you", meta: PAGES[FARE_PAGE].domain, tone: "waiting" };
  }
  const i = currentPage(t, cut);
  if (i >= 0) {
    const page = PAGES[i];
    return { title: `Branch ${page.branch} · ${page.title}`, meta: `page ${i + 1} of 6`, tone: "working" };
  }
  if (t >= cut.times.emerge[0]) return { title: "3 agents working", meta: "6 pages", tone: "working" };
  if (t >= cut.times.run) return { title: "Running", meta: "6 pages", tone: "working" };
  return { title: "Research plan", meta: "waiting for you", tone: "waiting" };
}

/** Time on page `i` since its helper got there, at the full story's pace. */
const onPage = (t: number, i: number, cut: Cut) => (t - cut.times.arrive[i]) * cut.pace;

/** 0..1 while a helper runs its cursor under the words: its name steps aside. */
export function readingAt(t: number, i: number, cut: Cut = FULL): number {
  const l = onPage(t, i, cut);
  return i === FARE_PAGE ? between(l, 3000, 4350, 200, 250) : between(l, 250, 1450, 200, 250);
}

export const confirmOpacity = (t: number, cut: Cut = FULL) =>
  between(t, confirmAt(cut), allowAt(cut) + 200 / cut.pace, 380, 250);

/** The whole chart settles in slowly from a little farther off. */
export const pushAt = (t: number, cut: Cut = FULL) =>
  0.97 + 0.03 * easeSoft(progress(t, cut.times.pulled, cut.times.end));

/** How far helper `k` has come along the way to its first and then its second page. */
export function routeDrawn(t: number, k: number, cut: Cut = FULL): [number, number] {
  const { glide, glideMs, arrive, leave } = cut.times;
  return [
    easeSoft(progress(t, glide[k], glide[k] + glideMs)),
    easeSoft(progress(t, leave[2 * k], arrive[2 * k + 1] - 300)),
  ];
}

export interface PageState {
  /** Opacity of the sheet: 0 until its helper gets there. */
  open: number;
  /** Share of the way down to the fact. */
  scroll: number;
  /** Share of the fact that is marked. */
  mark: number;
  /** The month menu and the results, on the fare search only. */
  menu: number;
  may: boolean;
  hoverMay: boolean;
  results: number;
}

export function pageState(t: number, i: number, cut: Cut = FULL): PageState {
  const { glide, glideMs, leave, clear } = cut.times;
  const l = onPage(t, i, cut);
  const fare = i === FARE_PAGE;
  // a branch's first page opens when its helper gets there, the second when the helper moves on
  const opens = i % 2 === 0 ? glide[i / 2] + glideMs - 300 : leave[i - 1] + 100;
  return {
    open: fadeIn(t, opens, 500) * (1 - move(t, clear, 500)),
    scroll: move(l, -200, 600),
    mark: easeInOut(fare ? progress(l, 3300, 3900) : progress(l, 450, 1100)),
    menu: fare ? between(l, 340, 900, 200, 180) : 0,
    may: fare && l > 780,
    hoverMay: fare && l > 600,
    results: fare ? move((t - searchAt(cut)) * cut.pace, 100, 450) : 0,
  };
}
