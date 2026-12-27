'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../verification/whole-20261225',process.env.WHOLE_STAGE||'holistic-complete');
const ids=new Set(),results=new Map();
for(const raw of fs.readdirSync(dir).filter(f=>/^inputs-.*\.json$/.test(f))){
 const stats=JSON.parse(fs.readFileSync(path.join(dir,raw)));
 for(const item of Object.values(stats.inventory).flat())ids.add(item);
 for(const [k,views] of Object.entries(stats.events)){
  const [item,event,via]=k.split('|');
  const list=results.get(item)||[];results.set(item,list);
  list.push({test:raw.slice(7,-5),event,via,widths:[...new Set(views)].sort((a,b)=>a-b)});
 }
}
ids.add('retry-surface');
const rows=Array.from(ids).sort().map(item=>{
 const observations=results.get(item)||[];
 return {item,observations,device:observations.some(e=>e.via==='device')};
});
const missing=rows.filter(r=>!r.observations.length),device=rows.filter(r=>r.device).length;
const invalid=rows.filter(r=>r.item.startsWith('debug:')&&!r.observations.some(e=>e.event==='click'));
const summary={inventory:ids.size,device,missing:missing.map(r=>r.item),invalid:invalid.map(r=>r.item),rows};
fs.writeFileSync(path.join(dir,'input-report.json'),JSON.stringify(summary,null,2));
console.log('Unique controls',ids.size,'observed through browser input',device,'missing',summary.missing);
assert(ids.size>=98,'Check discovery and TRACE_INPUTS');
assert.deepEqual(missing,[]);assert.deepEqual(invalid,[]);
assert.equal(device,ids.size,'Use a browser click, tap, pointer or keyboard in addition to scripted replay');
