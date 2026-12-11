// Original NEXORA implementation, 2026.
const $=id=>document.getElementById(id); const status=s=>{$('status').textContent=String(s)}; const safe=fn=>async(...args)=>{try{return await fn(...args)}catch(e){status(e.message||e)}};const copy=async(s)=>{await navigator.clipboard.writeText(s);status('Copied')};const download=(name,text,type='text/plain')=>{const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};const current=async()=>{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(!tab?.id)throw Error('No active tab');return tab};const execute=async(fn,args=[])=>{const t=await current();return (await chrome.scripting.executeScript({target:{tabId:t.id},func:fn,args}))[0].result};const btn=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=safe(fn);return b};
const words=s=>s.trim().replace(/([a-z0-9])([A-Z])/g,'$1 $2').split(/[^\p{L}\p{N}\p{M}]+/u).filter(Boolean).map(x=>x.toLowerCase());const ops={linecount:s=>s.split(/\r?\n/).map((x,i)=>`${i+1}. ${x}`).join("\n"),htmlenc:s=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),persian:s=>s.replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)-(c<='٩'?0x660:0x6f0))),hexenc:s=>Array.from(new TextEncoder().encode(s),x=>x.toString(16).padStart(2,'0')).join(''),hexdec:s=>{const h=s.replace(/\s/g,'');if(!/^(?:[0-9a-f]{2})*$/i.test(h))throw Error('Invalid hex bytes');return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(h.match(/../g)||[],x=>parseInt(x,16)))},snake:s=>words(s).join('_'),kebab:s=>words(s).join('-'),trim:s=>s.split(/\r?\n/).map(x=>x.trim()).join("\n"),reverse:s=>Array.from(s).reverse().join(""),nonempty:s=>s.split(/\r?\n/).filter(x=>x.trim()).join("\n"),pretty:s=>JSON.stringify(JSON.parse(s),null,2),minify:s=>JSON.stringify(JSON.parse(s)),upper:s=>s.toUpperCase(),lower:s=>s.toLowerCase(),dedup:s=>[...new Set(s.split(/\r?\n/))].join('\n'),sort:s=>s.split(/\r?\n/).sort((a,b)=>a.localeCompare(b)).join('\n'),urlenc:encodeURIComponent,urldec:decodeURIComponent,b64enc:s=>btoa(Array.from(new TextEncoder().encode(s),x=>String.fromCharCode(x)).join('')),b64dec:s=>new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(s),x=>x.charCodeAt(0))),sha:async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('')};
let revision = 0;
function invalidate() {
  revision++;
  $('output').value = '';
  $('copy').disabled = $('save').disabled = $('swap').disabled = true;
  $('count').textContent = Array.from($('input').value).length + ' characters in input';
  status('');
}
$('input').oninput = $('operation').onchange = invalidate;
$('run').onclick = safe(async () => {
  invalidate();
  const currentRevision = revision;
  const result = await ops[$('operation').value]($('input').value);
  if (currentRevision !== revision) return;
  $('output').value = result;
  $('copy').disabled = $('save').disabled = $('swap').disabled = false;
  status('Converted locally');
});
$('swap').onclick = () => { $('input').value = $('output').value; invalidate(); };
$('copy').onclick = safe(() => copy($('output').value));
$('save').onclick = () => download('nexora-result.txt', $('output').value);
$('clear').onclick = () => { $('input').value = ''; invalidate(); };
invalidate();
