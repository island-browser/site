// Runs in <head> before first paint: decides about the opening, shows its layer by a class on
// <html>, and owns the ways out of it, so that they work before the rest of the script arrives.

import { shouldPlayIntro } from "./decision.ts";

export const INTRO_END_EVENT = "island:intro-end";
/** Played to its end: the page is about to grow out of it. */
export const INTRO_WATCHED_EVENT = "island:intro-watched";
/** The layer goes by itself if the app's script has not taken over by then. */
export const START_LIMIT_MS = 15_000;
/** How long the plain fade takes. */
export const FADE_MS = 240;
/** And the opening is given up if it has not begun to play by then. */
export const LOAD_LIMIT_MS = 20_000;
/** A trackpad's leftover momentum: the wheel is not listened to for this long after the layer shows. */
const WHEEL_DEAF_MS = 1000;
/** The wheel leaves once it has travelled further than this, down, within the time below. */
const WHEEL_TRAVEL_PX = 150;
const WHEEL_WINDOW_MS = 400;
const SWIPE_PX = 60;

export interface IntroApi {
  started: boolean;
  done: boolean;
  /** How much of what the telling needs has arrived, 0 to 1, as the loader shows it. */
  progress: number;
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
var d=document.documentElement,home=${JSON.stringify(`${basePath}/`)};
var q=new URLSearchParams(location.search),asked=q.has('intro');
if(asked&&location.pathname===home){q.delete('intro');var s=q.toString();
try{history.replaceState(history.state,'',location.pathname+(s?'?'+s:'')+location.hash)}catch(e){}}
var nav=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{};
var play=(${shouldPlayIntro.toString()})({path:location.pathname,home:home,hash:location.hash,height:innerHeight,
reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,saveData:!!(navigator.connection&&navigator.connection.saveData),navType:nav.type,asked:asked});
if(!play)return;
d.classList.add('intro');
var y=null,timer,watch,on=[],listen=function(t,f){addEventListener(t,f,{capture:true,passive:false});on.push([t,f])};
var shown=performance.now(),wheel=[];
requestAnimationFrame(function(){shown=performance.now()});
var api=window.__intro={started:false,done:false,watched:false,progress:0,end:function(){
if(api.done)return;api.done=true;clearTimeout(timer);on.forEach(function(l){removeEventListener(l[0],l[1],{capture:true})});
if(watch)watch.disconnect();d.style.removeProperty('--progress');d.style.removeProperty('--percent');
d.classList.remove('intro','intro-fade','intro-leaving');dispatchEvent(new Event('${INTRO_END_EVENT}'))},
skip:function(){
if(api.done)return;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return api.end();
if(api.leave)return api.leave();d.classList.add('intro-fade');setTimeout(api.end,${FADE_MS})}};
var skip=function(e){e.preventDefault();api.skip()};
listen('keydown',function(e){if(e.key==='Escape')skip(e)});
listen('click',function(e){if(e.target.closest&&e.target.closest('[data-intro-skip]'))skip(e)});
listen('wheel',function(e){e.preventDefault();var now=performance.now();if(now-shown<${WHEEL_DEAF_MS}||e.deltaY<=0)return;
wheel.push([now,e.deltaY*(e.deltaMode===1?40:e.deltaMode===2?innerHeight:1)]);
while(now-wheel[0][0]>${WHEEL_WINDOW_MS})wheel.shift();
if(wheel.reduce(function(sum,w){return sum+w[1]},0)>${WHEEL_TRAVEL_PX}){wheel=[];api.skip()}});
listen('touchstart',function(e){y=e.touches[0].clientY});
listen('touchmove',function(e){if(e.cancelable)e.preventDefault();if(y!==null&&y-e.touches[0].clientY>${SWIPE_PX}){y=null;api.skip()}});
listen('error',function(e){if(e.target&&e.target.tagName==='SCRIPT'&&!api.started)api.end()});
var measure=function(){
if(api.started||api.done||document.readyState==='loading')return;
var have={},n=0,all=document.querySelectorAll('script[src]:not([nomodule]),link[rel=stylesheet]');
performance.getEntriesByType('resource').forEach(function(r){have[r.name]=1});
for(var i=0;i<all.length;i++)if(have[all[i].src||all[i].href])n++;
api.progress=Math.max(api.progress,all.length?0.9*n/all.length:0);
d.style.setProperty('--progress',api.progress.toFixed(3));d.style.setProperty('--percent',Math.floor(api.progress*100))};
try{watch=new PerformanceObserver(measure);watch.observe({type:'resource',buffered:true})}catch(e){}
document.addEventListener('DOMContentLoaded',measure);
timer=setTimeout(function(){if(!api.started)api.skip()},${START_LIMIT_MS});
document.addEventListener('DOMContentLoaded',function(){var b=document.querySelector('[role=dialog][aria-label=Intro]');if(b&&!api.done)b.focus({preventScroll:true})});
})();`;
