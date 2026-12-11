// NEXORA shared appearance controller. No network access.
const root=document.documentElement;const toggle=document.querySelector('#nx-theme');const query=matchMedia('(prefers-color-scheme: dark)');
let preference='system';try{preference=localStorage.getItem('nexora.theme')||'system'}catch{}if(!['system','light','dark'].includes(preference))preference='system';
const paths={system:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',dark:'<path d="M20.5 14.5A9 9 0 0 1 9.5 3.5 9 9 0 1 0 20.5 14.5Z"/>'};
function apply(){root.dataset.theme=preference==='system'?(query.matches?'dark':'light'):preference;toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[preference]+'</svg>';const message=chrome.i18n.getMessage('theme_'+preference);toggle.title=message;toggle.setAttribute('aria-label',message);}
toggle.addEventListener('click',()=>{preference={system:'light',light:'dark',dark:'system'}[preference];try{localStorage.setItem('nexora.theme',preference)}catch{}apply();});query.addEventListener('change',apply);apply();

// Accessibility: keep user text direction automatic without changing the app layout.
for(const el of document.querySelectorAll('textarea,input[type="search"],input[type="text"]')){if(!el.hasAttribute('dir'))el.dir='auto';if(!el.hasAttribute('aria-label')&&!el.closest('label')&&el.placeholder)el.setAttribute('aria-label',el.placeholder)}
const nxStatus=document.getElementById('status');if(nxStatus){nxStatus.setAttribute('role','status');nxStatus.setAttribute('aria-live','polite');nxStatus.setAttribute('aria-atomic','true')}
// Ctrl/Command+F focuses the app search when available; Esc clears it only when focused.
const nxSearch=document.querySelector('input[type="search"]');if(nxSearch){document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){e.preventDefault();nxSearch.focus();nxSearch.select()}else if(e.key==='Escape'&&document.activeElement===nxSearch&&nxSearch.value){e.preventDefault();e.stopPropagation();nxSearch.value='';nxSearch.dispatchEvent(new Event('input',{bubbles:true}))}})}
window.addEventListener('unhandledrejection',e=>{if(nxStatus){nxStatus.textContent=e.reason?.message||String(e.reason);}});
