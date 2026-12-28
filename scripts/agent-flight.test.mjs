import assert from "node:assert/strict";
import test from "node:test";

import { cameraAt, FINAL_ZOOM, stageFor, STOP_ZOOM } from "../components/home/agent-flight/geometry.ts";
import { PAGES } from "../components/home/agent-flight/story.ts";
import {
  ALLOW_AT,
  CONFIRM_AT,
  DURATION,
  TIMES,
  confirmOpacity,
  currentPage,
  pageState,
  statusAt,
} from "../components/home/agent-flight/timeline.ts";

const moments = Array.from({ length: Math.floor(DURATION / 20) + 1 }, (_, i) => i * 20);

test("nothing opens before the person presses Run plan", () => {
  for (const t of moments.filter((m) => m <= TIMES.run)) {
    assert.equal(currentPage(t), -1);
    PAGES.forEach((_, i) => assert.equal(pageState(t, i).open, 0, `page ${i} at ${t}`));
  }
  assert.equal(statusAt(TIMES.run - 1).tone, "waiting");
});

test("one agent: pages are read one at a time, in order, each once", () => {
  const visited = [];
  for (const t of moments) {
    const page = currentPage(t);
    if (page >= 0 && visited.at(-1) !== page) visited.push(page);
  }
  assert.deepEqual(visited, [0, 1, 2, 3, 4, 5]);
  // no two pages are being read (scrolled or marked) at the same moment
  for (const t of moments) {
    const busy = PAGES.filter((_, i) => {
      const { scroll, mark } = pageState(t, i);
      return (scroll > 0 && scroll < 1) || (mark > 0 && mark < 1);
    });
    assert.ok(busy.length <= 1, `${busy.length} pages at once at ${t}`);
  }
});

test("the fare search waits for the person before it clicks", () => {
  assert.equal(statusAt(CONFIRM_AT).tone, "waiting");
  assert.ok(confirmOpacity((CONFIRM_AT + ALLOW_AT) / 2) > 0.99);
  for (const t of moments.filter((m) => m <= ALLOW_AT)) assert.equal(pageState(t, 2).results, 0);
  assert.equal(pageState(TIMES.leave[2], 2).results, 1);
});

test("the end is the finished report over the whole route, in every layout", () => {
  assert.equal(statusAt(DURATION).title, "Report ready");
  assert.equal(confirmOpacity(DURATION), 0);
  for (const [width, height] of [[1100, 687.5], [700, 437.5], [366, 457.5]]) {
    const stage = stageFor(width, height);
    const camera = cameraAt(DURATION, stage);
    assert.ok(Math.abs(camera.zoom - FINAL_ZOOM) < 1e-9);
    assert.ok(Math.abs(camera.x - width / 2 / FINAL_ZOOM) < 1e-6);
    assert.ok(Math.abs(camera.y - height / 2 / FINAL_ZOOM) < 1e-6);
    // at a stop one sheet pixel is one screen pixel
    assert.ok(Math.abs(cameraAt(TIMES.arrive[0], stage).zoom - STOP_ZOOM) < 1e-9);
  }
});
