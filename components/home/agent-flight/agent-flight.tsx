"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";

import f from "./agent-flight.module.css";
import { type Player, createPlayer } from "./player.ts";
import { Scene } from "./scene";
import { STORY_LABEL } from "./story.ts";

// The renderer owns the scene's styles and words once it runs: React must not redraw it.
const StillScene = memo(Scene);

/** A sample research, told as a flight over a sea chart to the island that was found. */
export function AgentFlight() {
  const stage = useRef<HTMLDivElement>(null);
  const player = useRef<Player>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    player.current = createPlayer(stage.current!, setPlaying);
    return () => player.current?.destroy();
  }, []);

  return (
    <div className={f.flight}>
      <div ref={stage} className={f.stage} role="img" aria-label={STORY_LABEL}>
        <StillScene />
      </div>
      <div className={f.under}>
        <p>A sample: the sites and figures are invented.</p>
        <div className={f.controls}>
          <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={() => player.current?.toggle()}>
            {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
          </button>
          <button type="button" aria-label="Replay" onClick={() => player.current?.replay()}>
            <RotateCcw aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
