import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';
import { generate as current } from '../NEXORA_Password/logic.js';

if (!process.argv[2]) throw Error('Pass the original v1.7.0 Password/logic.js file');
const {generate: previous}=await import(pathToFileURL(process.argv[2]));
const groups=['upper','lower','digits','symbols'];
const samples={previous:[],current:[]};
for(const fn of [previous,current]) for(let i=0;i<200;i++) fn(24,groups);
for(let round=0;round<7;round++) {
  for(const name of round%2?['current','previous']:['previous','current']) {
    const fn=name==='previous'?previous:current;
    const start=performance.now();
    for(let i=0;i<1000;i++) fn(24,groups);
    samples[name].push(Number((performance.now()-start).toFixed(2)));
  }
}
console.log(JSON.stringify({runtime:process.version,passwordsPerRound:1000,samples},null,2));
