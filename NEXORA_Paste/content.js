// Adapted from upstream content.js (MIT). No clipboard reading or transmission.
let runtime; try { runtime = window.browser.runtime; } catch { runtime = window.chrome.runtime; }
const forceBrowserDefault = function(e){ e.stopImmediatePropagation(); return true; };
let active=false;
function apply(enabled){
 active=Boolean(enabled);
 for(const event of ['copy','cut','paste']) {
  if(active) window.addEventListener(event,forceBrowserDefault,true);
  else window.removeEventListener(event,forceBrowserDefault,true);
 }
}
runtime.onMessage.addListener(({active})=>{ if(typeof active==='boolean') apply(active); });
// The listener is inert until the site is approved. Every frame asks for its own tab's state.
runtime.sendMessage({didLoad:true},r=>{if(!runtime.lastError && r)apply(r.active);});
