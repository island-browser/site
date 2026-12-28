// The loading screen's number, one frame at a time. The head script carries this very function
// (script.ts), so it must stay free of anything outside its own body.

export interface Loader {
  /** The page's clock at the start and at the last step, ms. */
  began: number;
  last: number;
  /** Time counted in steps of a frame at most, so that a busy moment is not jumped over. */
  clock: number;
  /** What is shown, 0 to 1, and how fast it moves, per second. */
  value: number;
  speed: number;
  /** The real share last seen, and when it came. */
  real: number;
  since: number;
  /** When the final run began, or -1; where from, and how fast it then moved. */
  run: number;
  from: number;
  slope: number;
}

/**
 * `count` of `total` files have arrived; `ready` is all of it, the app and its fonts too. Until then
 * the number follows what is real and creeps toward the next file without reaching it, 90% at most.
 * Once ready, and not before 850 ms, it runs to the end in 350 ms.
 */
export function loaderStep(state: Loader | null, now: number, count: number, total: number, ready: boolean): Loader {
  const s = state || { began: now, last: now, clock: 0, value: 0, speed: 0, real: 0, since: 0, run: -1, from: 0, slope: 0 };
  const dt = Math.min(34, Math.max(0, now - s.last));
  s.last = now;
  s.clock += dt;
  if (s.run < 0 && ready && now - s.began >= 850) {
    s.run = s.clock - dt;
    s.from = s.value;
    s.slope = s.speed;
  }
  if (s.run >= 0) {
    // a curve that starts at the speed it had and comes to rest at 1
    const k = Math.min(1, (s.clock - s.run) / 350);
    const next = s.from + (1 - s.from) * k * k * (3 - 2 * k) + s.slope * 0.35 * k * (1 - k) * (1 - k);
    s.value = Math.max(s.value, k < 1 ? next : 1);
    return s;
  }
  const real = total ? (0.9 * count) / total : 0;
  if (real > s.real) {
    s.real = real;
    s.since = s.clock;
  }
  const step = total ? Math.min(0.9, s.real + 0.9 / total) : 0.3;
  const wait = (s.clock - s.since) / 1000;
  const goal = s.real + (step - s.real) * (wait / (wait + 4));
  // toward the goal, never faster than 48 points a second, and never quite still
  const wanted = Math.max((goal - s.value) * 5, (step - s.value) * 0.04, 0);
  s.speed += (Math.min(0.48, wanted) - s.speed) * Math.min(1, dt / 150);
  s.value = Math.max(s.value, Math.min(step, 0.9, s.value + (s.speed * dt) / 1000));
  return s;
}
