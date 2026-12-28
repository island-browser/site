// Where the opening's last words stand: on open sea beside the island in a wide window, under it in
// an upright one, on paper in one near square. In window pixels.

import { SEA_FOR_WORDS, SHALLOWS, type Stage, islandBox } from "../agent-flight/geometry.ts";

/** The longer of the two lines, "browser, too.", in ems. */
const LINE_EMS = 6;

export interface Tagline {
  left: number;
  top: number;
  width: number;
  fontSize: number;
  align: "left" | "center";
  /** No open sea for them: they stand on a slip of paper instead. */
  plate: boolean;
}

/** `stage` is laid out at 1/scale of the window. */
export function taglineBox(stage: Stage, scale: number): Tagline {
  const [width, height] = [stage.width * scale, stage.height * scale];
  const frame = {
    x: stage.frame.x * scale,
    y: stage.frame.y * scale,
    width: stage.frame.width * scale,
    height: stage.frame.height * scale,
  };
  const upright = stage.mode === "compact";
  const island = islandBox(upright ? "tall" : "wide");

  if (!upright) {
    const left = frame.x + (island.right + SHALLOWS) * frame.width;
    const room = width - left - Math.max(14, width * 0.02);
    const fontSize = Math.min(room / LINE_EMS, height * 0.14, 112);
    // the margin comes out of the sea that geometry.ts asked for
    if (room >= SEA_FOR_WORDS - 36) {
      const middle = frame.y + ((island.top + island.bottom) / 2) * frame.height;
      return { left, top: middle - fontSize * 1.04, width: room, fontSize, align: "left", plate: false };
    }
  }
  let fontSize = Math.min(width / 7.6, height * 0.07, 60);
  let top = frame.y + (island.bottom + 0.1) * frame.height;
  // a window near square has no sea beside the island or under it
  const plate = top + fontSize * 2.08 > height - 16;
  if (plate) {
    fontSize = Math.min(fontSize, height * 0.05);
    top = height - fontSize * 2.6 - 16;
  }
  return { left: 0, top, width, fontSize, align: "center", plate };
}
