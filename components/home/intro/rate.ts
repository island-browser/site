// How fast the film runs while the visitor scrolls. Every push adds film time exactly in proportion
// to the distance scrolled, spread out by a critically damped spring, so that the rate rises with the
// scrolling, falls back to 1 when it stops, and never steps, overshoots or runs backwards.

/** Film time added by a pixel of scrolling: one notch of a mouse (100px) is 0.4 s. */
export const MS_PER_PX = 4;
export const MAX_RATE = 6;
/** The spring, per second: about 0.4 s from the last push back to the film's own pace. */
const OMEGA = 15;
/** No single event counts for more than this many pixels. */
const MAX_PUSH_PX = 600;

export function createRate() {
  /** The rate above 1, and how fast that changes per second. */
  let extra = 0;
  let speed = 0;
  return {
    /** A scroll of so many pixels forward; anything else is ignored: there is no way back. */
    push(px: number) {
      if (px > 0) speed += (Math.min(px, MAX_PUSH_PX) * MS_PER_PX * OMEGA * OMEGA) / 1000;
    },
    /** `dt` ms of the clock have passed: returns how many ms of film that is. */
    step(dt: number): number {
      const s = dt / 1000;
      const fall = Math.exp(-OMEGA * s);
      const [a, b] = [extra, speed + OMEGA * extra];
      const area = (a * (1 - fall)) / OMEGA + (b * (1 - fall * (1 + OMEGA * s))) / (OMEGA * OMEGA);
      extra = (a + b * s) * fall;
      speed = (speed - OMEGA * b * s) * fall;
      if (extra > MAX_RATE - 1) {
        extra = MAX_RATE - 1;
        speed = Math.min(speed, 0);
      }
      return dt + Math.min(area * 1000, (MAX_RATE - 1) * dt);
    },
    get value() {
      return 1 + extra;
    },
  };
}
