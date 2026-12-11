import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { generate } from '../NEXORA_Password/logic.js';

function setup(name, extras={}) {
  const base=new URL('../NEXORA_'+name+'/',import.meta.url);
  const html=readFileSync(new URL('popup.html',base),'utf8');
  const elements=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(([,id])=>[id,{
    value:'',textContent:'',disabled:false,checked:false,hidden:false,
    addEventListener(event,fn){this['on'+event]=fn;},focus(){this.focused=true;},
    selectedOptions:[{textContent:'Last hour'}]
  }]));
  const get=id=>{assert.ok(elements.has(id),'Unknown control '+id);return elements.get(id);};
  const context={document:{getElementById:get,querySelectorAll:()=>[]},console,TextEncoder,TextDecoder,crypto,
    chrome:{i18n:{getMessage:key=>key}},...extras};
  const source=readFileSync(new URL('popup.js',base),'utf8').replace(/^import .*?;\s*/gm,'');
  return {get,run:()=>vm.runInNewContext('(async()=>{'+source+'\n})()',context)};
}

test('Clean only removes the reviewed types after acknowledgment', async()=>{
  const removals=[];
  const ui=setup('Clean',{chrome:{i18n:{getMessage:key=>key},browsingData:{remove:async(options,types)=>removals.push({options,types})}}});
  await ui.run();const e=ui.get;
  e('cache').checked=true;e('range').value='1';
  await e('review').onclick();assert.equal(e('ack').focused,true);await e('remove').onclick();assert.equal(removals.length,0);
  e('ack').checked=true;e('ack').onchange();e('history').checked=true;e('history').onchange();await e('remove').onclick();assert.equal(removals.length,0);
  e('range').value='five';await e('review').onclick();e('ack').checked=true;e('ack').onchange();
  const now=Date.now();await e('remove').onclick();
  assert.equal(removals.length,1);assert.deepEqual(Object.keys(removals[0].types).sort(),['cache','history']);
  assert.ok(Math.abs((now-removals[0].options.since)-300000)<1000);
  await e('remove').onclick();assert.equal(removals.length,1);
});
test('Toolbox invalidates edited results and ignores a late SHA response', async()=>{
  let finish;
  const ui=setup('Toolbox',{crypto:{subtle:{digest:()=>new Promise(resolve=>{finish=resolve;})}}});
  await ui.run();const e=ui.get;
  e('operation').value='pretty';e('input').value='{"a":1}';await e('run').onclick();assert.match(e('output').value,/  "a"/);assert.equal(e('copy').disabled,false);
  e('input').value='new';e('input').oninput();assert.equal(e('output').value,'');assert.equal(e('save').disabled,true);
  e('operation').value='sha';const pending=e('run').onclick();e('operation').value='upper';e('operation').onchange();
  await e('run').onclick();finish(new Uint8Array([9]).buffer);await pending;assert.equal(e('output').value,'NEW');
  e('operation').value='pretty';await e('run').onclick();assert.ok(e('copy').disabled);assert.equal(e('output').value,'');
});
test('Password handles disabled groups and invalid minima with no old result', async()=>{
  const ui=setup('Password',{generate});await ui.run();const e=ui.get;
  e('digits').checked=true;e('length').value='16';e('minDigits').value='6';e('minSymbols').value='1';
  e('generate').onclick();assert.match(e('output').value,/^\d{16}$/);assert.equal(e('copy').disabled,false);
  e('minDigits').value='20';e('generate').onclick();assert.equal(e('output').value,'');assert.equal(e('copy').disabled,true);assert.equal(e('status').textContent,'tooManyRequired');
});
test('Timer schedules no idle refresh; pause cancels a running tick', async()=>{
  let listener,scheduled=0,cleared=new Set();
  const timer={end:0,left:60000,running:false,done:false};
  const ui=setup('Timer',{chrome:{storage:{local:{get:async()=>({timer})},onChanged:{addListener:fn=>{listener=fn;}}}},
    setTimeout:()=>++scheduled, clearTimeout:id=>cleared.add(id)});
  await ui.run();assert.equal(scheduled,0);
  listener({timer:{newValue:{...timer,end:Date.now()+60000,running:true}}},'local');
  assert.equal(scheduled,1);assert.equal(ui.get('pause').disabled,false);
  listener({timer:{newValue:timer}},'local');assert.ok(cleared.has(1));assert.equal(ui.get('clock').textContent,'1:00');
});
