// Runs in <head> before first paint: decides about the opening, shows its layer by a class on
// <html>, and owns the ways out of it, so that they work before the rest of the script arrives.

import { shouldPlayIntro } from "./decision.ts";
import { loaderStep } from "./loader.ts";

export const INTRO_END_EVENT = "island:intro-end";
/** Played to its end: the page is about to grow out of it. */
export const INTRO_WATCHED_EVENT = "island:intro-watched";
/** The layer goes by itself if the app's script has not taken over by then. */
export const START_LIMIT_MS = 15_000;
/** How long the plain fade takes. */
export const FADE_MS = 240;
/** And the opening is given up if it has not begun to play by then. */
export const LOAD_LIMIT_MS = 20_000;
/** A swipe's pixels count for this many of the wheel's: a finger travels less than a trackpad. */
const SWIPE_GAIN = 1.5;
/** What the keys that would scroll count for, in the wheel's pixels. */
const ARROW_PX = 100;
const PAGE_PX = 300;
/** After the opening, leftover momentum is swallowed until it pauses this long, at most this long. */
const MOMENTUM_PAUSE_MS = 150;
const MOMENTUM_LIMIT_MS = 1000;
/** The stage's sea in each theme (palette.module.css), there before the styles are. */
export const FIRST_PAINT = { light: "#F8F8F4", dark: "#191815" };

export interface IntroApi {
  started: boolean;
  done: boolean;
  /** The app's script and the fonts are there: the loader may run to its end. */
  ready: boolean;
  /** Set by the app's script, called once the loader stands at 100%. */
  loaded?: () => void;
  /** Set by the app's script while there is a film to hurry: a scroll forward, in pixels. */
  push?: (px: number) => void;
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
d.style.backgroundColor=d.classList.contains('dark')?'${FIRST_PAINT.dark}':'${FIRST_PAINT.light}';
d.style.colorScheme=d.classList.contains('dark')?'dark':'light';
var y=null,timer,watch,frame,on=[],listen=function(t,f){addEventListener(t,f,{capture:true,passive:false});on.push([t,f])};
var wheeled=-1e9,touching=false,have=0,total=0,loader=null;
var hold=function(e){if(e.cancelable)e.preventDefault()};
var swallow=function(){
var opts={capture:true,passive:false};
if(performance.now()-wheeled<${MOMENTUM_PAUSE_MS}){
var pause,limit,stop=function(){removeEventListener('wheel',eat,opts);clearTimeout(pause);clearTimeout(limit)};
var eat=function(e){hold(e);clearTimeout(pause);pause=setTimeout(stop,${MOMENTUM_PAUSE_MS})};
addEventListener('wheel',eat,opts);pause=setTimeout(stop,${MOMENTUM_PAUSE_MS});limit=setTimeout(stop,${MOMENTUM_LIMIT_MS})}
if(touching){var up=function(){removeEventListener('touchmove',hold,opts);removeEventListener('touchend',up,opts);removeEventListener('touchcancel',up,opts)};
addEventListener('touchmove',hold,opts);addEventListener('touchend',up,opts);addEventListener('touchcancel',up,opts)}};
var api=window.__intro={started:false,done:false,watched:false,ready:false,end:function(){
if(api.done)return;api.done=true;clearTimeout(timer);on.forEach(function(l){removeEventListener(l[0],l[1],{capture:true})});
if(watch)watch.disconnect();cancelAnimationFrame(frame);swallow();
['--progress','--percent','background-color','color-scheme'].forEach(function(p){d.style.removeProperty(p)});
try{history.scrollRestoration='auto'}catch(e){}
d.classList.remove('intro','intro-fade','intro-leaving');dispatchEvent(new Event('${INTRO_END_EVENT}'))},
skip:function(){
if(api.done)return;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return api.end();
if(api.leave)return api.leave();d.classList.add('intro-fade');setTimeout(api.end,${FADE_MS})}};
var skip=function(e){e.preventDefault();api.skip()};
var push=function(px){if(px>0&&api.push)api.push(px)};
listen('keydown',function(e){if(e.key==='Escape')return skip(e);
var px=e.key==='ArrowDown'?${ARROW_PX}:e.key==='PageDown'||e.key===' '?${PAGE_PX}:0;
if(!px||(e.target.closest&&e.target.closest('button')))return;e.preventDefault();push(px)});
listen('click',function(e){if(e.target.closest&&e.target.closest('[data-intro-skip]'))skip(e)});
listen('wheel',function(e){hold(e);wheeled=performance.now();
push(e.deltaY*(e.deltaMode===1?40:e.deltaMode===2?innerHeight:1))});
listen('touchstart',function(e){touching=true;y=e.touches[0].clientY});
listen('touchmove',function(e){hold(e);var at=e.touches[0].clientY;if(y!==null)push((y-at)*${SWIPE_GAIN});y=at});
listen('touchend',function(){touching=false});
listen('touchcancel',function(){touching=false});
listen('error',function(e){if(e.target&&e.target.tagName==='SCRIPT'&&!api.started)api.end()});
// where the browser puts back an old scroll position, the page is returned to its top
var top=function(){if(!api.done&&(scrollX||scrollY))scrollTo(0,0)};
try{history.scrollRestoration='manual'}catch(e){}
listen('scroll',top);listen('load',top);
var measure=function(){
if(document.readyState==='loading')return;
var there={},n=0,all=document.querySelectorAll('script[src]:not([nomodule]),link[rel=stylesheet]');
performance.getEntriesByType('resource').forEach(function(r){there[r.name]=1});
for(var i=0;i<all.length;i++)if(there[all[i].src||all[i].href])n++;
have=n;total=all.length};
try{watch=new PerformanceObserver(measure);watch.observe({type:'resource',buffered:true})}catch(e){}
document.addEventListener('DOMContentLoaded',function(){measure();top()});
var tick=function(now){
loader=(${loaderStep.toString()})(loader,now,have,total,api.ready);
d.style.setProperty('--progress',loader.value.toFixed(4));d.style.setProperty('--percent',Math.floor(loader.value*100+1e-6));
if(loader.value>=1&&api.loaded)return api.loaded();
frame=requestAnimationFrame(tick)};
frame=requestAnimationFrame(tick);
timer=setTimeout(function(){if(!api.started)api.skip()},${START_LIMIT_MS});
document.addEventListener('DOMContentLoaded',function(){var b=document.querySelector('[role=dialog][aria-label=Intro]');if(b&&!api.done)b.focus({preventScroll:true})});
})();`;
