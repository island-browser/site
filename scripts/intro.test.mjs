import assert from "node:assert/strict";
import { statSync } from "node:fs";
import test from "node:test";

import { SHALLOWS, cameraAt, islandBox, stageFor } from "../components/home/agent-flight/geometry.ts";
import { PAGES } from "../components/home/agent-flight/story.ts";
import {
  SHORT,
  TAGLINE_AT,
  allowAt,
  confirmAt,
  confirmOpacity,
  currentPage,
  pageState,
  routeDrawn,
  searchAt,
  statusAt,
} from "../components/home/agent-flight/timeline.ts";
import { PHOTO_BYTES } from "../components/home/intro/assets.ts";
import { shouldPlayIntro } from "../components/home/intro/decision.ts";
import { introScript } from "../components/home/intro/script.ts";
import { taglineBox } from "../components/home/intro/tagline.ts";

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

test("every branch is one page, and every pin is there for the pull back", () => {
  assert.deepEqual(new Set(SHORT.visits.map((i) => PAGES[i].branch)), new Set(["A", "B", "C"]));
  PAGES.forEach((_, i) => {
    assert.equal(pageState(times.pulled, i, SHORT).pin, 1, `pin ${i}`);
    assert.ok(times.arrive[i] > times.glide[Math.floor(i / 2)] + times.glideMs - 1, `page ${i} before its helper`);
    assert.ok(times.leave[i] > times.arrive[i]);
  });
  for (const k of [0, 1, 2]) assert.deepEqual(routeDrawn(times.pull, k, SHORT), [1, 1]);
});

test("the camera moves without jumps, and the opening is about fifteen seconds", () => {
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
  assert.ok(times.end >= 13000 && times.end <= 15500);
  assert.ok(TAGLINE_AT >= times.pinsOut && times.end - TAGLINE_AT >= 1500);
});

const visit = {
  path: "/",
  home: "/",
  hash: "",
  height: 900,
  reducedMotion: false,
  saveData: false,
  navType: "navigate",
  seen: false,
  asked: false,
};

test("the opening is for a first, plain visit of the home page", () => {
  assert.ok(shouldPlayIntro(visit));
  assert.ok(shouldPlayIntro({ ...visit, navType: "reload" }));
  for (const change of [
    { path: "/features/" },
    { hash: "#research" },
    { reducedMotion: true },
    { saveData: true },
    { navType: "back_forward" },
    { seen: true },
    { height: 390 },
  ]) {
    assert.ok(!shouldPlayIntro({ ...visit, ...change }), JSON.stringify(change));
  }
});

test("asked for by the address, it plays whatever was seen or set, but not on another page or a low window", () => {
  const asked = { ...visit, asked: true };
  for (const change of [{ seen: true }, { reducedMotion: true }, { saveData: true }, { navType: "reload" }]) {
    assert.ok(shouldPlayIntro({ ...asked, ...change }), JSON.stringify(change));
  }
  for (const change of [{ path: "/features/" }, { hash: "#research" }, { height: 390 }]) {
    assert.ok(!shouldPlayIntro({ ...asked, ...change }), JSON.stringify(change));
  }
});

test("the head script decides the same way, and only once a session", () => {
  const run = (store, path = "/site/", search = "") => {
    const classes = new Set();
    const window = {};
    const globals = {
      window,
      document: { documentElement: { classList: { add: (n) => classes.add(n), remove: (n) => classes.delete(n) } }, addEventListener() {} },
      location: { pathname: path, search, hash: "" },
      history: { state: null, replaceState: (_state, _title, url) => addresses.push(url) },
      URLSearchParams,
      innerHeight: 900,
      sessionStorage: store,
      performance: { getEntriesByType: () => [{ type: "navigate" }] },
      navigator: {},
      matchMedia: () => ({ matches: false }),
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() {},
      setTimeout: () => 0,
      clearTimeout() {},
    };
    new Function(...Object.keys(globals), introScript("/site"))(...Object.values(globals));
    return classes.has("intro");
  };
  const addresses = [];
  const map = new Map();
  const store = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
  assert.ok(!run(store, "/site/features/"));
  assert.ok(run(store));
  assert.ok(!run(store), "a reload does not play it again");
  const closed = { getItem: () => { throw new Error("blocked"); }, setItem() {} };
  assert.ok(!run(closed));
  assert.deepEqual(addresses, []);
  assert.ok(run(store, "/site/", "?intro"), "asked for again");
  assert.ok(run(closed, "/site/", "?a=1&intro"));
  assert.deepEqual(addresses, ["/site/", "/site/?a=1"]);
});

test("the last words stand clear of the island, and inside the window", () => {
  // window, and the scale its stage is laid out at (see stageSize in intro.tsx)
  for (const [w, h, scale] of [[1440, 900, 1], [1920, 1080, 1.2], [1024, 768, 1], [1280, 1024, 1], [1280, 720, 1], [390, 844, 1], [768, 1024, 1.6], [900, 800, 1]]) {
    const stage = stageFor(w / scale, h / scale, true);
    const upright = stage.mode === "compact";
    const island = islandBox(upright ? "tall" : "wide");
    const frame = Object.fromEntries(Object.entries(stage.frame).map(([k, v]) => [k, v * scale]));
    const words = taglineBox(stage, scale);
    const where = `${w}x${h}`;
    assert.ok(words.fontSize >= 34, where);
    assert.ok(words.left >= 0 && words.left + words.width <= w, where);
    assert.ok(words.top >= 0 && words.top + words.fontSize * 2.08 <= h, where);
    if (words.align === "left") assert.ok(words.left >= frame.x + (island.right + SHALLOWS) * frame.width - 1, where);
    else assert.ok(words.plate || words.top >= frame.y + island.bottom * frame.height, where);
    assert.equal(words.plate, where === "900x800", where);
    // and the island is whole
    assert.ok(frame.x + island.left * frame.width >= -3 && frame.x + island.right * frame.width <= w + 3, where);
  }
});

test("the sizes the loading screen counts with are those of the files", () => {
  for (const [kind, bytes] of Object.entries(PHOTO_BYTES)) {
    const file = `aerial${kind === "wide" ? "" : `-${kind}`}.webp`;
    assert.equal(statSync(new URL(`../public/home/${file}`, import.meta.url)).size, bytes, file);
  }
});
