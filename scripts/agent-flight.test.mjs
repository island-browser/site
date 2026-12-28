import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { cursorsAt, helperPoint, leadPoint } from "../components/home/agent-flight/cursors.ts";
import {
  FINAL_ZOOM,
  ORIGIN,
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
  FULL,
  SEARCH_AT,
  SHORT,
  TIMES,
  completeAt,
  confirmOpacity,
  currentPage,
  landedAt,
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

test("the pages become tabs one after another, each quicker, and the window is then held", () => {
  for (const cut of [FULL, SHORT]) {
    const { fly, flyMs, end, report } = cut.times;
    assert.equal(fly.length, PAGES.length);
    fly.slice(1).forEach((at, i) => {
      assert.ok(at >= landedAt(cut, i), `page ${i + 1} leaves after page ${i} has landed`);
      assert.ok(flyMs[i + 1] < flyMs[i], `flight ${i + 1} is quicker`);
    });
    assert.ok(fly[0] > report);
    const held = end - completeAt(cut);
    assert.ok(held >= 1100 && held <= 1800, `the whole window is held for ${held}ms`);
  }
  // with the growth of 1200ms the intro's telling stays within 17 seconds
  assert.ok(SHORT.times.end + 1200 <= 17_000);
});

test("no two agents' name tags overlap at any moment on a wide stage", () => {
  const stage = stageFor(...SIZES[0]);
  const fact = { left: 80, right: 220, top: 340, bottom: 380 };
  const scenery = {
    lead: leadPoint(stage, onChart(stage, ORIGIN[stage.mode]), { width: 520, height: 360 }),
    report: { x: 920, y: 210 },
    spots: { facts: PAGES.map(() => fact), month: fact, may: fact, search: fact },
    // as the browser measures "Agent", "Weather", "Flights" and "Rooms"
    tags: [[16, 19, 48], [13, 15, 64], [13, 15, 56], [13, 15, 56]].map(([left, top, width]) => ({
      left,
      top,
      width,
      height: 20,
    })),
  };
  const full = new Set();
  for (const t of moments) {
    const states = cursorsAt(t, stage, cameraAt(t, stage), scenery);
    const boxes = states.flatMap((c, i) => {
      const { left, top, width, height } = scenery.tags[i];
      if (c.opacity <= 0.001 || c.name <= 0.001) return [];
      if (c.opacity === 1 && c.name === 1) full.add(i);
      return [{ i, x0: c.x + left, x1: c.x + left + width, y0: c.y + top, y1: c.y + top + height }];
    });
    boxes.forEach((a, n) =>
      boxes.slice(n + 1).forEach((b) => {
        const apart = a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0;
        assert.ok(apart, `tags ${a.i} and ${b.i} overlap at ${t}`);
      }),
    );
  }
  // and the rule does not simply hide them
  assert.equal(full.size, 4);
});

test("the stage's colors keep its text readable", () => {
  const css = readFileSync(new URL("../components/home/agent-flight/palette.module.css", import.meta.url), "utf8");
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const light = (color) => {
    const [r, g, b] = color.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
  const blocks = css.split("}").filter((block) => block.includes("--flight-sea:"));
  assert.equal(blocks.length, 3, "light, dark, and dark without the script");
  for (const block of blocks) {
    const value = Object.fromEntries([...block.matchAll(/--flight-([\w-]+): (#\w{6});/g)].map((m) => [m[1], rgb(m[2])]));
    // the winning column of the report: a little accent in the paper
    value.soft = value.accent.map((v, i) => v * 0.12 + value.paper[i] * 0.88);
    const pairs = [
      ...["paper", "paper-2", "soft", "mark"].map((ground) => ["ink", ground]),
      ...["paper", "paper-2"].map((ground) => ["ink-2", ground]),
      ...["paper", "soft"].map((ground) => ["accent", ground]),
      ...["accent", "a", "b", "c"].map((ground) => ["on-accent", ground]),
      ["on-fill", "b-fill"],
      // the loading screen's percentage lies on the sea
      ["accent", "sea"],
    ];
    for (const [text, ground] of pairs) {
      const got = ratio(value[text], value[ground]);
      assert.ok(got >= 4.5, `${text} on ${ground} is ${got.toFixed(2)}`);
    }
  }
});
