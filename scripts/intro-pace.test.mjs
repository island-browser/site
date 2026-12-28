import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { loaderStep } from "../components/home/intro/loader.ts";
import { MAX_RATE, MS_PER_PX, createRate } from "../components/home/intro/rate.ts";
import { FIRST_PAINT } from "../components/home/intro/script.ts";

const FRAME = 1000 / 60;

/** Runs the rate for so long, pushing `px` every `every` ms until `until`. */
function run({ ms, px = 0, every = FRAME, until = 0, frame = FRAME }) {
  const rate = createRate();
  const frames = [];
  let [film, next] = [0, 0];
  for (let t = 0; t < ms; t += frame) {
    while (next < until && next <= t) {
      rate.push(px);
      next += every;
    }
    const step = rate.step(frame);
    film += step;
    frames.push({ t, step, rate: rate.value });
  }
  return { film, frames };
}

test("with no scrolling the film runs at its own pace", () => {
  const { film, frames } = run({ ms: 1000 });
  assert.ok(frames.every((f) => f.rate === 1));
  assert.ok(Math.abs(film - 1000) < FRAME + 1);
});

test("one notch pushes the film about 0.4s further, eased in and out", () => {
  const { film, frames } = run({ ms: 2000, px: 100, every: 1e9, until: 1 });
  const plain = frames.length * FRAME;
  assert.ok(Math.abs(film - plain - 100 * MS_PER_PX) < 5, `${film - plain}`);
  const peak = Math.max(...frames.map((f) => f.rate));
  assert.ok(peak > 2.5 && peak < 3.3, `${peak}`);
  // no step in the rate, and back at the film's pace 0.4s after the push
  frames.slice(1).forEach((f, i) => assert.ok(Math.abs(f.rate - frames[i].rate) < 0.9));
  assert.ok(frames.filter((f) => f.t >= 400).every((f) => f.rate < 1.1));
});

test("the rate rises with a steady scroll, stops at six, and falls back without undershooting", () => {
  const slow = run({ ms: 1500, px: 5, until: 1500 }).frames.at(-1).rate;
  const quick = run({ ms: 1500, px: 16, until: 1500 }).frames.at(-1).rate;
  assert.ok(slow > 1.8 && slow < 2.7, `${slow}`);
  assert.ok(quick > 4 && quick < 5.6, `${quick}`);
  const hard = run({ ms: 3000, px: 100, until: 2000 }).frames;
  assert.ok(Math.max(...hard.map((f) => f.rate)) <= MAX_RATE + 1e-9);
  assert.ok(hard.every((f) => f.rate >= 1 && f.step >= FRAME - 1e-9 && f.step <= FRAME * MAX_RATE + 1e-9));
  assert.ok(hard.filter((f) => f.t > 2450).every((f) => f.rate < 1.1));
});

test("a strong scroll plays the sixteen seconds in about three", () => {
  const { frames } = run({ ms: 4000, px: 60, until: 4000 });
  let [film, i] = [0, 0];
  while (film < 15_550) film += frames[i++].step;
  assert.ok(frames[i].t < 3200, `${frames[i].t}`);
});

test("there is no way back, and the frame rate makes no difference", () => {
  const rate = createRate();
  rate.push(-300);
  rate.push(NaN);
  assert.equal(rate.step(FRAME), FRAME);
  const at = (frame) => run({ ms: 1200, px: 100, every: 1e9, until: 1, frame }).film;
  assert.ok(Math.abs(at(8) - at(32)) < 30);
});

/** The loader frame by frame; `files` says how many have arrived at a time, `ready` when all is there. */
function load({ files, total = 10, ready, ms }) {
  let state = null;
  const shown = [];
  for (let t = 0; t <= ms; t += FRAME) {
    state = loaderStep(state, t, files(t), total, t >= ready);
    shown.push({ t, value: state.value });
  }
  return shown;
}

const at = (shown, t) => shown.find((s) => s.t >= t).value;

test("with every file still to come, the loader keeps moving toward 90%", () => {
  const shown = load({ files: () => 0, ready: Infinity, ms: 30_000 });
  assert.ok(Math.abs(at(shown, 1500) - 0.35) < 0.05, `${at(shown, 1500)}`);
  assert.ok(Math.abs(at(shown, 4000) - 0.6) < 0.03, `${at(shown, 4000)}`);
  assert.ok(Math.abs(at(shown, 8000) - 0.75) < 0.03, `${at(shown, 8000)}`);
  // never back, never past 90%, and a new number at least every half second for eight seconds
  shown.slice(1).forEach((s, i) => assert.ok(s.value >= shown[i].value && s.value <= 0.9));
  for (let t = 100; t < 7500; t += 500) {
    assert.ok(Math.floor(at(shown, t + 500) * 100) > Math.floor(at(shown, t) * 100), `still at ${t}`);
  }
  assert.ok(at(shown, 29_900) > at(shown, 20_000));
});

test("files that arrive move the loader faster, and a longer list does not move it back", () => {
  const idle = load({ files: () => 0, ready: Infinity, ms: 3000 });
  const fed = load({ files: (t) => (t > 1000 ? 6 : 0), ready: Infinity, ms: 3000 });
  assert.ok(at(fed, 2000) > at(idle, 2000) + 0.15);
  let state = null;
  let last = 0;
  for (let t = 0; t <= 4000; t += FRAME) {
    state = loaderStep(state, t, 5, t < 2000 ? 6 : 20, false);
    assert.ok(state.value >= last);
    last = state.value;
  }
});

test("the loader takes at most 3 points in 50ms until the final run, which ends within 350ms", () => {
  const shown = load({ files: (t) => Math.min(10, Math.floor(t / 400)), ready: 4200, ms: 5000 });
  shown.slice(3).forEach((s, i) => {
    if (s.t < 4200) assert.ok(s.value - shown[i].value <= 0.03, `${s.t}`);
  });
  const full = shown.find((s) => s.value === 1);
  assert.ok(full.t >= 4500 && full.t <= 4600, `${full.t}`);
});

test("on a fast network the loader still takes about 1.2s", () => {
  const full = load({ files: () => 10, ready: 100, ms: 2000 }).find((s) => s.value === 1);
  assert.ok(full.t > 1150 && full.t < 1300, `${full.t}`);
});

test("the first paint is the stage's sea in both themes", () => {
  const css = readFileSync(new URL("../components/home/agent-flight/palette.module.css", import.meta.url), "utf8");
  const [light, dark] = [...css.matchAll(/--flight-sea: (#\w{6});/g)].map((m) => m[1]);
  assert.equal(FIRST_PAINT.light, light);
  assert.equal(FIRST_PAINT.dark, dark);
});
