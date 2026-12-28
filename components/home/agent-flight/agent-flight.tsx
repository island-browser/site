"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";

import { basePath } from "@/lib/site";

import f from "./agent-flight.module.css";
import colors from "./palette.module.css";
import { type Player, createPlayer } from "./player.ts";
import { Scene } from "./scene";
import { PLAY_SAMPLE, STORY_LABEL } from "./story.ts";

// The renderer owns the scene's styles and words once it runs: React must not redraw it.
const StillScene = memo(Scene);

/** A sample research, told as a flight over a sea chart that ends on its report. */
export function AgentFlight() {
  const stage = useRef<HTMLDivElement>(null);
  const player = useRef<Player>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    player.current = createPlayer(stage.current!, setPlaying);
    // the start field above asks for the sample
    const play = () => {
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) player.current?.replay();
    };
    window.addEventListener(PLAY_SAMPLE, play);
    return () => {
      window.removeEventListener(PLAY_SAMPLE, play);
      player.current?.destroy();
    };
  }, []);

  return (
    <div className={f.flight}>
      <div
        ref={stage}
        className={`${f.stage} ${colors.palette}`}
        role="img"
        aria-label={STORY_LABEL}
      >
        <StillScene />
      </div>
      <div className={f.under}>
        <p>A sample: the sites and figures are invented.</p>
        <div className={f.controls}>
          {/* a full load, not a client transition: the head script is what opens the intro */}
          {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination */}
          <button type="button" className={f.watch} onClick={() => window.location.assign(`${basePath}/?intro`)}>
            Watch the intro
          </button>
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
