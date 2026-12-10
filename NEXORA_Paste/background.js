// Derived from upstream background.js (MIT); fixes sender/tab selection and per-tab indicators.
import DFWP,{Rules} from './dfwp.js';
const {browser,storage}=DFWP;
async function active(url){const {rules=[],paused=false}=await storage.get(['rules','paused']);return !paused&&Rules.deserialize(rules).some(r=>r.test(url));}
async function checkIfActive(tabId){try{const tab=await browser.tabs.get(tabId);const match=await active(tab.url);await browser.action.setBadgeText({tabId,text:match?'ON':''});await browser.action.setBadgeBackgroundColor({tabId,color:'#007c76'});await browser.action.setTitle({tabId,title:match?'NEXORA Paste • active':'NEXORA Paste • inactive'});try{await browser.tabs.sendMessage(tabId,{active:match});}catch{}}catch{}}
browser.runtime.onMessage.addListener(({didLoad},sender,reply)=>{if(!didLoad)return;active(sender.tab?.url).then(a=>{reply({active:a});if(sender.tab?.id!=null)checkIfActive(sender.tab.id);}).catch(()=>reply({active:false}));return true;});
browser.storage.onChanged.addListener(async()=>{for(const t of await browser.tabs.query({}))if(t.id!=null)checkIfActive(t.id);});
browser.tabs.onActivated.addListener(({tabId})=>checkIfActive(tabId));
browser.tabs.onUpdated.addListener((id,change)=>{if(change.status==='complete'||change.url)checkIfActive(id);});
