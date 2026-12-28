// Runs in <head> before first paint: decides about the opening, shows its layer by a class on
// <html>, and owns the ways out of it, so that they work before the rest of the script arrives.

import { shouldPlayIntro } from "./decision.ts";

export const INTRO_STORAGE_KEY = "island-intro";
export const INTRO_END_EVENT = "island:intro-end";
/** The layer goes by itself if the app's script has not taken over by then. */
export const START_LIMIT_MS = 4000;
/** And the opening is given up if it has not begun to play by then. */
export const LOAD_LIMIT_MS = 8000;

export interface IntroApi {
  started: boolean;
  done: boolean;
  /** It played to its end, and was not left early. */
  watched: boolean;
  end(): void;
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
d.classList.remove('intro');dispatchEvent(new Event('${INTRO_END_EVENT}'))}};
var skip=function(e){e.preventDefault();api.end()};
listen('keydown',function(e){if(e.key==='Escape')skip(e)});
listen('click',function(e){if(e.target.closest&&e.target.closest('[data-intro-skip]'))skip(e)});
listen('wheel',function(e){if(e.deltaY>0)skip(e)});
listen('touchstart',function(e){y=e.touches[0].clientY});
listen('touchmove',function(e){if(y!==null&&y-e.touches[0].clientY>30)skip(e)});
timer=setTimeout(function(){if(!api.started)api.end()},${START_LIMIT_MS});
document.addEventListener('DOMContentLoaded',function(){var b=document.querySelector('[role=dialog][aria-label=Intro]');if(b&&!api.done)b.focus({preventScroll:true})});
})();`;
