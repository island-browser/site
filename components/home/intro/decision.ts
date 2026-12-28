// Whether the opening plays for this visit. The head script of the layout carries this very
// function (script.ts), so it must stay free of anything outside its own body.

export interface Visit {
  path: string;
  /** The home page's path, with the base path. */
  home: string;
  hash: string;
  /** The window's height: a phone on its side is too low for the telling. */
  height: number;
  reducedMotion: boolean;
  saveData: boolean;
  /** PerformanceNavigationTiming's type. */
  navType: string | undefined;
  /** It has been shown in this browser session, or the session cannot be remembered. */
  seen: boolean;
  /** The address asked for it (`/?intro`). */
  asked: boolean;
}

export function shouldPlayIntro(visit: Visit): boolean {
  return (
    visit.path === visit.home &&
    !visit.hash &&
    visit.height >= 480 &&
    // asking for it outweighs having seen it and the settings that would hold it back
    (visit.asked || (!visit.reducedMotion && !visit.saveData && visit.navType !== "back_forward" && !visit.seen))
  );
}
