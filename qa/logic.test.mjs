import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from '../NEXORA_Calc/math.js';
import { convert, units } from '../NEXORA_Units/logic.js';
import { cleanURL } from '../NEXORA_URL/url.js';
import { generate } from '../NEXORA_Password/logic.js';
import { encodeQR } from '../NEXORA_QR/encode.js';
import { duplicates, stillApproved } from '../NEXORA_Tabs/duplicates.js';
import { isWebUrl } from '../NEXORA_Sessions/restore.js';
import { mergeBackup } from '../shared/backup.js';

for (const [source, expected] of [
  ['-2^2', -4], ['(-2)^2', 4], ['2^-2', 0.25], ['2^3^2', 512], ['1e2 + e - e', 100],
  ['۲۰۰×۱۲٫۵٪',25], ['sqrt(81)+abs(-1)',10], ['sin(pi/2)+cos(0)',2], ['log(100)+ln(e)',3],
  ['(12 + 5) × 3',51], ['1 + +2',3], ['٤÷٢',2], ['2*3+4/2',8]
]) test('Calc '+source, () => assert.equal(calculate(source), expected));
for (const source of ['', '1 2', '1/0','sqrt(-1)','1..2','pi()','Math.sin(0)','log(0)','2^(9999)','('.repeat(42)+'1'+')'.repeat(42),'2+','abs 2','2e']) {
  test('Calc rejects '+JSON.stringify(source), () => assert.throws(() => calculate(source)));
}
test('Units conversions and reversible pairs', () => {
  assert.equal(Object.keys(units).length,15);
  for (const [category, entries] of Object.entries(units)) {
    for (const a of Object.keys(entries)) for (const b of Object.keys(entries)) {
      const roundTrip = convert(category,convert(category,300,a,b),b,a);
      assert.ok(Math.abs(roundTrip-300)<1e-8, category+' '+a+' '+b);
    }
  }
  assert.equal(convert('Voltage',1,'kV','mV'),1e6);
  assert.equal(convert('Resistance',1,'MΩ','kΩ'),1000);
  assert.ok(Number.isNaN(convert('Temperature',-1,'Kelvin','Celsius')));
  assert.ok(Number.isNaN(convert('Length',1,'unknown','km')));
});
test('URL preserves signed query and original encoded bytes', () => {
  for (const parameter of ['sig','Signature','X-Amz-Signature','X-Goog-Signature','%73ig']) {
    const raw='https://example.test/a?utm_source=x&'+parameter+'=A%2b%2F#section';
    assert.deepEqual(cleanURL(raw,true),{url:raw,removed:[],protected:true});
  }
  assert.equal(cleanURL('https://x.test/?b=%20&utm_medium=x&b=+&blank=#h').url,'https://x.test/?b=%20&b=+&blank=#h');
  assert.equal(cleanURL('https://x.test/?gclid=a#hi',true).url,'https://x.test/');
  assert.throws(()=>cleanURL('file:///notes'));
  assert.throws(()=>cleanURL('https://user@example.test/'));
});
test('Password minima, bounds and exclusion', () => {
  for (let i=0;i<100;i++) {
    const value=generate(30,['upper','lower','symbols','digits'],true,{digits:7,symbols:8});
    assert.equal(value.length,30);
    assert.ok((value.match(/\d/g)||[]).length>=7);
    assert.ok((value.match(/[^A-Za-z0-9]/g)||[]).length>=8);
    assert.match(value,/[A-Z]/);assert.match(value,/[a-z]/);assert.doesNotMatch(value,/[O0Il1o]/);
  }
  assert.equal(generate(128,['digits']).length,128);
  for (const args of [[12,[]],[11,['lower']],[129,['digits']],[12,['digits','upper'],false,{digits:12}],[12,['symbols'],false,{symbols:1.5}]]) assert.throws(()=>generate(...args));
});
test('QR encoded byte limits and version 15-H', () => {
  assert.equal(encodeQR('a'.repeat(210),'H').getModuleCount(),77);
  assert.equal(encodeQR('a'.repeat(1273),'H').getModuleCount(),177);
  assert.throws(()=>encodeQR('a'.repeat(1274),'H'));
  assert.throws(()=>encodeQR('ا'.repeat(751),'M'));assert.throws(()=>encodeQR(''));
  assert.throws(()=>encodeQR('a','X'));
});
test('Tab duplicate recheck protects changed, active and pinned tabs', () => {
  const tabs=[0,1,2,3].map(i=>({id:i,index:i,url:'https://x.test/',pinned:i===0,active:i===1}));
  assert.deepEqual(duplicates(tabs).map(x=>x.id),[2,3]);
  const changed=tabs.map(t=>({...t}));changed[2].url='https://y.test/';changed[3].active=true;
  assert.deepEqual(stillApproved(duplicates(tabs),changed),[]);
  assert.deepEqual(stillApproved(duplicates(tabs),tabs.slice(2)),[3]);
  assert.deepEqual(duplicates([{...tabs[0],url:'about:blank'},{...tabs[2],url:'about:blank'}]),[]);
  assert.deepEqual(duplicates([tabs[0],{...tabs[2],pendingUrl:'https://new.test/'}]),[]);
});
test('Sessions allow HTTP(S) only',()=>{
  for (const valid of ['http://example.test','https://example.test/سلام']) assert.ok(isWebUrl(valid));
  for (const bad of [12,null,'','file:///local','about:blank','chrome://settings']) assert.equal(isWebUrl(bad),false);
});
test('Backup merges commit, retry, quota failure and concurrent imports',async()=>{
  let state=[{id:'legacy',text:'یادداشت'}],fail=true,writes=0,lock=Promise.resolve();
  Object.defineProperty(navigator,'locks',{configurable:true,value:{request(_name,fn){const done=lock.then(fn);lock=done.catch(()=>{});return done;}}});
  global.chrome={storage:{local:{get:async()=>({notes:structuredClone(state)}),set:async({notes})=>{
    if(fail) throw Error('Quota exceeded');writes++;state=structuredClone(notes);
  }}}};
  const merge=rows=>mergeBackup('notes',rows,(row,id)=>({...row,id}));
  await assert.rejects(merge([{id:'new'}]),/Quota/);assert.equal(state.length,1);
  fail=false;
  await Promise.all([merge([{id:'new'}]),merge([{id:'new'},{id:'other'}])]);
  assert.equal(writes,2);assert.deepEqual(state.map(x=>x.id),['legacy','new','other']);
  assert.equal((await merge([{id:'new'}])).added,0);assert.equal(writes,2);
  state={malformed:true};await assert.rejects(merge([{id:'x'}]),/invalid/);assert.equal(writes,2);
});

test('Sessions selective restore preserves order and skips unavailable schemes',async()=>{
  const {chooseTabs}=await import('../NEXORA_Sessions/restore.js');
  const element=()=>({children:[],append(...items){this.children.push(...items);},
    addEventListener(name,fn){this[name]=fn;},querySelectorAll(){return this.children.map(row=>row.children[0]).filter(c=>c.checked);},
    querySelector(){return this.querySelectorAll()[0];}});
  global.document={createElement:()=>element()};
  global.chrome={i18n:{getMessage:key=>key}};
  const calls=[];
  const details=chooseTabs(['https://a.test/','about:blank','https://b.test/','https://c.test/'],async urls=>calls.push(urls));
  assert.equal(details.children.length,1);details.open=true;details.toggle();details.toggle();
  const [,group,open]=details.children;
  assert.equal(details.children.length,3);assert.equal(group.children.length,3);assert.equal(open.disabled,true);
  group.children[2].children[0].checked=true;group.children[0].children[0].checked=true;group.onchange();
  assert.equal(open.disabled,false);await open.onclick();assert.deepEqual(calls,[['https://a.test/','https://c.test/']]);
});
