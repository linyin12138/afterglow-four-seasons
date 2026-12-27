'use strict';
// Use a built loopback preview. Recompute from saved records with --summarize.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'..'));
const env={...process.env,WHOLE_STAGE:process.env.WHOLE_STAGE||('input-'+Date.now()),CHECK_INPUTS:'1',TRACE_INPUTS:'1',CONTROL_SEED:process.env.CONTROL_SEED||'122729'};
const dir=path.resolve('verification/whole-20261225',env.WHOLE_STAGE);
const jobs=['control-properties','input-edges','whole-recovery','whole-touch','whole-controls','property-pets'];
const read=name=>JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'));
if(!process.argv.includes('--summarize')){
 const url=new URL(env.AFTERGLOW_URL||'http://127.0.0.1:6983/');
 assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname)&&url.protocol==='http:','Use a local HTTP preview');
 for(const name of [...jobs,'inputs-report']){
  const run=cp.spawnSync(process.execPath,['scripts/'+name+'.cjs'],{windowsHide:true,stdio:'inherit',env});
  assert.equal(run.status,0,name);
 }
}
const inputs=read('input-report'),proof=Object.fromEntries(inputs.rows.map(({item})=>[item,{before:0,after:0,exit:0,model:0}]));
let paired=0,modeled=0;
for(const job of jobs){
 const result=read('contracts-'+job),pending=new Map();
 assert.deepEqual(result.failures,[],job);
 for(const [width,key,phase,model] of result.samples){
  const [item,,via]=key.split('|'),tag=width+'|'+key;
  assert.equal(via,'device');assert(['before','after','exit'].includes(phase));assert(proof[item],item);
  proof[item][phase]++;
  if(phase==='before'){pending.set(tag,1+(pending.get(tag)||0));continue}
  assert(pending.get(tag)>0,'Unexpected completion '+tag);
  pending.set(tag,pending.get(tag)-1);paired++;if(model){proof[item].model++;modeled++}
 }
 for(const [tag,remaining] of pending)assert.equal(remaining,0,'Unmatched '+job+' '+tag);
}
for(const [item,row] of Object.entries(proof)){
 assert(row.before>0,item+' did not fire');assert.equal(row.before,row.after+row.exit,item+' has unmatched events');
}
const summary={seed:read('control-properties').seed,controls:Object.keys(proof).length,paired,modeled,proof};
assert(summary.controls>=98);
fs.writeFileSync(path.join(dir,'input-invariants.json'),JSON.stringify(summary,null,2));
console.log(env.WHOLE_STAGE,summary.controls,'controls',paired,'paired inputs',modeled,'with active scene after input');
