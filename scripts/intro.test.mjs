import assert from "node:assert/strict";
import test from "node:test";

import { cameraAt, stageFor } from "../components/home/agent-flight/geometry.ts";
import { PAGES } from "../components/home/agent-flight/story.ts";
import {
  FULL,
  SHORT,
  allowAt,
  confirmAt,
  confirmOpacity,
  currentPage,
  pageState,
  routeDrawn,
  searchAt,
  statusAt,
} from "../components/home/agent-flight/timeline.ts";
import { shouldPlayIntro } from "../components/home/intro/decision.ts";
import { HANDOVER_GAP, handover } from "../components/home/intro/handover.ts";
import { introScript } from "../components/home/intro/script.ts";

const { times } = SHORT;
const moments = Array.from({ length: Math.floor(times.end / 20) + 1 }, (_, i) => i * 20);

test("the short telling keeps the order: Run plan, one page at a time, Allow once, then the click", () => {
  for (const t of moments.filter((m) => m <= times.run)) {
    assert.equal(currentPage(t, SHORT), -1);
    PAGES.forEach((_, i) => assert.equal(pageState(t, i, SHORT).open, 0));
  }
  const visited = [];
  for (const t of moments) {
    const page = currentPage(t, SHORT);
    if (page >= 0 && visited.at(-1) !== page) visited.push(page);
    if (t < searchAt(SHORT)) assert.equal(pageState(t, 2, SHORT).results, 0, `results at ${t}`);
    if (confirmOpacity(t, SHORT) > 0.9 && t < allowAt(SHORT)) assert.equal(statusAt(t, SHORT).title, "Waiting for you");
  }
  assert.deepEqual(visited, [...SHORT.visits]);
  assert.ok(confirmAt(SHORT) < allowAt(SHORT) && allowAt(SHORT) < searchAt(SHORT));
});

test("every branch is one page, and each page's helper is there before the next move", () => {
  assert.deepEqual(new Set(SHORT.visits.map((i) => PAGES[i].branch)), new Set(["A", "B", "C"]));
  PAGES.forEach((_, i) => {
    assert.ok(times.arrive[i] > times.glide[Math.floor(i / 2)] + times.glideMs - 1, `page ${i} before its helper`);
    assert.ok(times.leave[i] > times.arrive[i]);
  });
  for (const k of [0, 1, 2]) assert.deepEqual(routeDrawn(times.pull, k, SHORT), [1, 1]);
});

test("both tellings end on the report, with the pages gone and time to read it", () => {
  for (const cut of [SHORT, FULL]) {
    assert.ok(cut.times.fade < cut.times.report);
    assert.ok(cut.times.report + 2000 <= cut.times.end);
    assert.equal(statusAt(cut.times.end, cut).title, "Report ready");
  }
});

test("the camera moves without jumps, and the telling is about sixteen seconds", () => {
  for (const [w, h] of [[1440, 900], [390, 844], [844, 390]]) {
    const stage = stageFor(w, h, true);
    let last = cameraAt(0, stage, SHORT);
    for (const t of moments) {
      const camera = cameraAt(t, stage, SHORT);
      assert.ok(Math.abs(Math.log(camera.zoom / last.zoom)) < 0.25, `zoom jumps at ${t} on ${w}x${h}`);
      assert.ok(Math.abs(camera.x - last.x) * camera.zoom < w / 4, `the view jumps at ${t} on ${w}x${h}`);
      last = camera;
    }
  }
  assert.ok(times.end >= 15500 && times.end <= 16500);
});

test("the report leaves ahead of the page, and the gap between them never closes", () => {
  for (const at of [
    { reportBottom: 782, cardTop: 8, headTop: 66 },
    { reportBottom: 640, cardTop: 52, headTop: 84 },
    { reportBottom: 300, cardTop: 8, headTop: 420 },
  ]) {
    const way = handover(at);
    assert.ok(at.reportBottom - way.report < at.cardTop, "the report is gone through the card's top");
    for (let share = 0; share <= 1; share += 0.05) {
      const report = at.reportBottom - way.report * share;
      const head = at.headTop + way.page * (1 - share);
      assert.ok(head - report >= HANDOVER_GAP - 1e-9, `gap at ${share}`);
    }
  }
});

const visit = {
  path: "/",
  home: "/",
  hash: "",
  height: 900,
  reducedMotion: false,
  saveData: false,
  navType: "navigate",
  asked: false,
};

test("the opening is for every full, plain load of the home page", () => {
  assert.ok(shouldPlayIntro(visit));
  assert.ok(shouldPlayIntro({ ...visit, navType: "reload" }));
  for (const change of [
    { path: "/features/" },
    { hash: "#research" },
    { reducedMotion: true },
    { saveData: true },
    { navType: "back_forward" },
    { height: 390 },
  ]) {
    assert.ok(!shouldPlayIntro({ ...visit, ...change }), JSON.stringify(change));
  }
});

test("asked for by the address, it plays whatever is set, but not on another page or a low window", () => {
  const asked = { ...visit, asked: true };
  for (const change of [{ reducedMotion: true }, { saveData: true }, { navType: "reload" }]) {
    assert.ok(shouldPlayIntro({ ...asked, ...change }), JSON.stringify(change));
  }
  for (const change of [{ path: "/features/" }, { hash: "#research" }, { height: 390 }]) {
    assert.ok(!shouldPlayIntro({ ...asked, ...change }), JSON.stringify(change));
  }
});

test("the head script decides the same way, on every load, and stores nothing", () => {
  const run = (path = "/site/", search = "") => {
    const classes = new Set();
    const window = {};
    const globals = {
      window,
      document: {
        documentElement: {
          classList: {
            add: (n) => classes.add(n),
            remove: (n) => classes.delete(n),
            contains: (n) => classes.has(n),
          },
          style: { setProperty() {}, removeProperty() {} },
        },
        addEventListener() {},
      },
      location: { pathname: path, search, hash: "" },
      history: { state: null, replaceState: (_state, _title, url) => addresses.push(url) },
      URLSearchParams,
      innerHeight: 900,
      performance: { getEntriesByType: () => [{ type: "reload" }], now: () => 0 },
      navigator: {},
      matchMedia: () => ({ matches: false }),
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() {},
      requestAnimationFrame() {},
      cancelAnimationFrame() {},
      PerformanceObserver: class {
        observe() {}
        disconnect() {}
      },
      setTimeout: () => 0,
      clearTimeout() {},
    };
    new Function(...Object.keys(globals), introScript("/site"))(...Object.values(globals));
    return classes.has("intro");
  };
  const addresses = [];
  assert.ok(!run("/site/features/"));
  assert.ok(run());
  assert.ok(run(), "a reload plays it again");
  assert.doesNotMatch(introScript("/site"), /sessionStorage|localStorage|cookie/);
  assert.deepEqual(addresses, []);
  assert.ok(run("/site/", "?a=1&intro"));
  assert.deepEqual(addresses, ["/site/?a=1"]);
});
