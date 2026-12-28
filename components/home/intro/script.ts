// Runs in <head> before first paint: decides about the opening, shows its layer by a class on
// <html>, and owns the ways out of it, so that they work before the rest of the script arrives.

import { shouldPlayIntro } from "./decision.ts";

export const INTRO_STORAGE_KEY = "island-intro";
export const INTRO_END_EVENT = "island:intro-end";
/** Played to its end: the page is about to grow out of it. */
export const INTRO_WATCHED_EVENT = "island:intro-watched";
/** The layer goes by itself if the app's script has not taken over by then. */
export const START_LIMIT_MS = 4000;
/** How long the plain fade takes. */
export const FADE_MS = 240;
/** And the opening is given up if it has not begun to play by then. */
export const LOAD_LIMIT_MS = 8000;

export interface IntroApi {
  started: boolean;
  done: boolean;
  /** It played to its end, and was not left early. */
  watched: boolean;
  /** Takes the layer away at once. */
  end(): void;
  /** Leaves early: by the app's script once it is there, and until then by a plain fade. */
  skip(): void;
  /** Set by the app's script: grows the page out of the opening, or hurries the growth. */
  leave?: () => void;
}

declare global {
  interface Window {
    __intro?: IntroApi;
  }
}

export const introScript = (basePath: string) => `(function(){
var d=document.documentElement,seen=true,home=${JSON.stringify(`${basePath}/`)};
var q=new URLSearchParams(location.search),asked=q.has('intro');
if(asked&&location.pathname===home){q.delete('intro');var s=q.toString();
try{history.replaceState(history.state,'',location.pathname+(s?'?'+s:'')+location.hash)}catch(e){}}
try{seen=sessionStorage.getItem('${INTRO_STORAGE_KEY}')!==null}catch(e){}
var nav=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{};
var play=(${shouldPlayIntro.toString()})({path:location.pathname,home:home,hash:location.hash,height:innerHeight,
reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,saveData:!!(navigator.connection&&navigator.connection.saveData),navType:nav.type,seen:seen,asked:asked});
if(!play)return;
try{sessionStorage.setItem('${INTRO_STORAGE_KEY}','1')}catch(e){if(!asked)return}
d.classList.add('intro');
var y=null,timer,on=[],listen=function(t,f){addEventListener(t,f,{capture:true,passive:false});on.push([t,f])};
var api=window.__intro={started:false,done:false,watched:false,end:function(){
if(api.done)return;api.done=true;clearTimeout(timer);on.forEach(function(l){removeEventListener(l[0],l[1],{capture:true})});
d.classList.remove('intro','intro-fade','intro-leaving');dispatchEvent(new Event('${INTRO_END_EVENT}'))},
skip:function(){
if(api.done)return;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return api.end();
if(api.leave)return api.leave();d.classList.add('intro-fade');setTimeout(api.end,${FADE_MS})}};
var skip=function(e){e.preventDefault();api.skip()};
listen('keydown',function(e){if(e.key==='Escape')skip(e)});
listen('click',function(e){if(e.target.closest&&e.target.closest('[data-intro-skip]'))skip(e)});
listen('wheel',function(e){if(e.deltaY>0)skip(e)});
listen('touchstart',function(e){y=e.touches[0].clientY});
listen('touchmove',function(e){if(y!==null&&y-e.touches[0].clientY>30)skip(e)});
timer=setTimeout(function(){if(!api.started)api.skip()},${START_LIMIT_MS});
document.addEventListener('DOMContentLoaded',function(){var b=document.querySelector('[role=dialog][aria-label=Intro]');if(b&&!api.done)b.focus({preventScroll:true})});
})();`;
