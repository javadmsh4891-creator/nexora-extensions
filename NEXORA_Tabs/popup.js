import { duplicates, stillApproved } from './duplicates.js';
// Copyright 2022 Google LLC
// Licensed under the Apache License, Version 2.0 (the "License");
// http://www.apache.org/licenses/LICENSE-2.0
// Modified 2026: independent derivative, not an official Google product.
// Original sample's tabs.query, Intl.Collator, tabs.update, windows.update and tabs.group retained and extended.
const $=id=>document.getElementById(id);const collator=new Intl.Collator();let tabs=[];
function results(){const q=$('search').value.toLowerCase();return tabs.filter(t=>(`${t.title||''} ${t.url||''}`).toLowerCase().includes(q)).sort((a,b)=>$('sort').value==='index'?a.index-b.index:collator.compare(a.title||'',b.title||''));}
function render(){const rows=results();$('count').textContent=`${rows.length} of ${tabs.length} tabs`;const list=$('list');list.replaceChildren();for(const tab of rows){const li=document.createElement('li');const a=document.createElement('button');a.textContent=tab.title||'Untitled';a.style.width='100%';a.onclick=async()=>{try{await chrome.tabs.update(tab.id,{active:true});await chrome.windows.update(tab.windowId,{focused:true});}catch(e){$('status').textContent=e.message;}};const url=document.createElement('small');try{url.textContent=new URL(tab.url).hostname||tab.url;}catch{url.textContent=tab.url||'';}const controls=document.createElement('div');controls.className='actions';const pin=document.createElement('button');pin.textContent=tab.pinned?'Unpin':'Pin';pin.onclick=async()=>{try{await chrome.tabs.update(tab.id,{pinned:!tab.pinned});await refresh()}catch(e){$('status').textContent=e.message}};const close=document.createElement('button');close.textContent='Close';close.disabled=!!tab.pinned||!!tab.active;close.title=close.disabled?'Active and pinned tabs are protected':'Close this tab';close.onclick=async()=>{try{const live=await chrome.tabs.get(tab.id);if(live.pinned||live.active)return;if(!confirm('Close this tab?'))return;await chrome.tabs.remove(tab.id);await refresh()}catch(e){$('status').textContent=e.message}};controls.append(pin,close);li.append(a,url,controls);list.append(li);}if(!rows.length)list.textContent='No matching tabs';$('group').disabled=!rows.some(t=>!t.pinned);$('copy').disabled=!rows.length;}
async function refresh(){tabs=await chrome.tabs.query({currentWindow:true});render();}
$('search').oninput=render;$('sort').onchange=render;$('refresh').onclick=refresh;
$('group').onclick=async()=>{try{const tabIds=results().filter(t=>!t.pinned).map(t=>t.id);if(!tabIds.length)return;const group=await chrome.tabs.group({tabIds});await chrome.tabGroups.update(group,{title:'NEXORA Tabs',color:'blue'});$('status').textContent=`Grouped ${tabIds.length} tabs (pinned tabs skipped).`;await refresh();}catch(e){$('status').textContent=e.message;}};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(results().map(t=>t.url).filter(Boolean).join('\n'));$('status').textContent='URLs copied';}catch(e){$('status').textContent=e.message;}};
await refresh();

$('dupes').onclick = async () => {
  try {
    const snapshot = await chrome.tabs.query({currentWindow: true});
    const approved = duplicates(snapshot);
    if (!approved.length) { $('status').textContent = 'No removable duplicates'; return; }
    if (!confirm('Close ' + approved.length + ' exact duplicates? Active and pinned tabs are kept.')) return;
    const fresh = await chrome.tabs.query({windowId: approved[0].windowId});
    const ids = stillApproved(approved, fresh);
    if (ids.length) await chrome.tabs.remove(ids);
    await refresh();
    $('status').textContent = 'Closed ' + ids.length + ' duplicates';
  } catch (error) { $('status').textContent = error.message; }
};
$('export').onclick=()=>{const data=results().map(t=>({title:t.title,url:t.url,pinned:t.pinned}));const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='nexora-tabs.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)};
