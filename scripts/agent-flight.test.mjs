import assert from "node:assert/strict";
import test from "node:test";

import { helperPoint } from "../components/home/agent-flight/cursors.ts";
import {
  FINAL_ZOOM,
  PINS,
  STOP_ZOOM,
  cameraAt,
  onChart,
  stageFor,
} from "../components/home/agent-flight/geometry.ts";
import { PAGES } from "../components/home/agent-flight/story.ts";
import {
  ALLOW_AT,
  CONFIRM_AT,
  DURATION,
  SEARCH_AT,
  TIMES,
  confirmOpacity,
  currentPage,
  pageState,
  routeDrawn,
  statusAt,
} from "../components/home/agent-flight/timeline.ts";

const moments = Array.from({ length: Math.floor(DURATION / 20) + 1 }, (_, i) => i * 20);
const SIZES = [
  [1100, 687.5],
  [700, 437.5],
  [366, 457.5],
];

test("nothing opens and no helper leaves before the person presses Run plan", () => {
  for (const t of moments.filter((m) => m <= TIMES.run)) {
    assert.equal(currentPage(t), -1);
    PAGES.forEach((_, i) => assert.equal(pageState(t, i).open, 0, `page ${i} at ${t}`));
    for (const k of [0, 1, 2]) assert.deepEqual(routeDrawn(t, k), [0, 0]);
  }
  for (const at of [...TIMES.emerge, ...TIMES.glide]) assert.ok(at > TIMES.run);
  assert.equal(statusAt(TIMES.run - 1).tone, "waiting");
});

test("the camera is on one page at a time, in order, each once", () => {
  const visited = [];
  for (const t of moments) {
    const page = currentPage(t);
    if (page >= 0 && visited.at(-1) !== page) visited.push(page);
  }
  assert.deepEqual(visited, [0, 1, 2, 3, 4, 5]);
  // no two pages are being scrolled or marked at the same moment
  for (const t of moments) {
    const busy = PAGES.filter((_, i) => {
      const { scroll, mark } = pageState(t, i);
      return (scroll > 0 && scroll < 1) || (mark > 0 && mark < 1);
    });
    assert.ok(busy.length <= 1, `${busy.length} pages at once at ${t}`);
  }
  const stage = stageFor(...SIZES[0]);
  PAGES.forEach((_, i) => {
    assert.ok(Math.abs(cameraAt(TIMES.arrive[i], stage).zoom - STOP_ZOOM) < 1e-9);
    assert.equal(currentPage(TIMES.arrive[i]), i);
  });
});

test("the search click comes only after Allow once", () => {
  assert.equal(statusAt(CONFIRM_AT).tone, "waiting");
  assert.ok(confirmOpacity((CONFIRM_AT + ALLOW_AT) / 2) > 0.99);
  assert.ok(SEARCH_AT > ALLOW_AT);
  for (const t of moments.filter((m) => m <= SEARCH_AT)) assert.equal(pageState(t, 2).results, 0);
  assert.equal(pageState(TIMES.leave[2], 2).results, 1);
});

test("a helper follows its branch to each page's pin and sheet", () => {
  const box = { left: 100, right: 200, top: 100, bottom: 130 };
  const spots = { facts: PAGES.map(() => box), month: box, may: box, search: box };
  const stage = stageFor(...SIZES[0]);
  for (const k of [0, 1, 2]) {
    const [x, y] = helperPoint(TIMES.glide[k] + TIMES.glideMs, k, stage, [0, 0], spots);
    const [px, py] = onChart(stage, PINS[stage.mode][2 * k]);
    assert.ok(Math.hypot(x - px, y - py) < 1, `helper ${k} at its first pin`);
    for (const t of moments) assert.ok(helperPoint(t, k, stage, [0, 0], spots).every(Number.isFinite));
  }
});

test("the end is the finished report, within 30 seconds, in every layout", () => {
  assert.ok(DURATION <= 30_000);
  assert.equal(statusAt(DURATION).title, "Report ready");
  assert.equal(confirmOpacity(DURATION), 0);
  for (const [width, height] of SIZES) {
    const camera = cameraAt(DURATION, stageFor(width, height));
    assert.ok(Math.abs(camera.zoom - FINAL_ZOOM) < 1e-9);
    assert.ok(Math.abs(camera.x - width / 2 / FINAL_ZOOM) < 1e-6);
    assert.ok(Math.abs(camera.y - height / 2 / FINAL_ZOOM) < 1e-6);
  }
});
