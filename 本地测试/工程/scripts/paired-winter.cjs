'use strict';
// Compare equal intervals of the scene clock. HD readiness can happen at different pose phases.
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const controlled=process.argv.includes('--matched');
const sources={before:process.env.BEFORE_URL||'http://127.0.0.1:7507/',after:process.env.AFTERGLOW_URL||'http://127.0.0.1:7508/'};
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 const rows=[];try{
 for(const phone of [false,true])for(let trial=0;trial<3;trial++)for(const version of (trial%2?['after','before']:['before','after'])){
  const p=await b.newPage(phone?{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}:{viewport:{width:1440,height:810}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(controlled=>{
   Date.prototype.getMonth=()=>11;let seed=237;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   let start,hd;new MutationObserver(()=>{
    const now=performance.now(),state=document.body?.dataset;
    if(state?.quality==='detail'&&!hd)hd=now;
    if(start||state?.sceneState!=='ready')return;
    start=now;const r=PixelRig.prototype.raster,record=RenderBudget.prototype.record;
    let cost=0,last='',change=0;
    window.sample={frames:[]};
    if(controlled){
      const box=document.getElementById('debug-auto-rest');if(box.checked)box.click();
      setTimeout(()=>document.querySelector('[data-debug="crouch"]').click(),3300);
    }
    PixelRig.prototype.raster=function(...args){
      const t=performance.now(),res=r.apply(this,args),key=this.key+'|'+this.winter;
      cost=performance.now()-t;change=+(key!==last);last=key;return res;
    };
    RenderBudget.prototype.record=function(ms,dt){
      const time=performance.now()-start;
      if(hd)sample.hd=hd-start;
      sample.frames.push([time,ms,cost,change]);return record.call(this,ms,dt);
    };
   }).observe(document,{attributes:true,subtree:true,attributeFilter:['data-scene-state','data-quality']});
  },controlled);
  await p.goto(sources[version]);await p.waitForFunction(()=>window.sample?.frames.at(-1)?.[0]>5000,null,{timeout:20000});
  const {frames,hd}=await p.evaluate(()=>sample);assert.deepEqual(errors,[]);assert(Number.isFinite(hd));
  function period(t,span){
   const f=frames.filter(([stamp])=>stamp>=t&&stamp<t+span),sum=i=>f.reduce((s,r)=>s+r[i],0);
   assert(f.length>30);return {n:f.length,ms:+(sum(1)/f.length).toFixed(3),raster:+(sum(2)/f.length).toFixed(3),changed:sum(3)};
  }
  const res={controlled,phone,trial,version,hd:Math.round(hd),early:period(500,2700),late:period(3300,1600),postDetail:period(hd+400,2800)};
  if(controlled){assert(res.early.changed<=5);assert(res.late.changed>75)}rows.push(res);console.log(JSON.stringify(res));await p.close();
 }
 }finally{await b.close();fs.writeFileSync('verification/holistic/paired-winter'+(controlled?'-matched':'')+'.json',JSON.stringify(rows,null,2))}
})().catch(e=>{console.error(e);process.exitCode=1});
