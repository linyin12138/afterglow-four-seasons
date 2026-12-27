'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE);
const dir='verification/local-20261218/detail';fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE}),results={};
 try{
 for(const [mode,month] of [['standard',12],['auto',12],['auto',3],['auto',6],['auto',9],['fallback',12]]){
  const p=await b.newPage({viewport:{width:1920,height:1080}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
  await p.clock.setFixedTime(new Date(2026,month-1,15,16));
  await p.addInitScript(mode=>{
   Math.random=()=>.52;
   if(mode==='standard')window.afterglowStandard=true;
   if(mode==='fallback'){const d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{...d,set(v){if(String(v).includes('dusk-detail')||String(v).startsWith('data:image/webp;'))return d.set.call(this,'data:image/png;base64,AA==');return d.set.call(this,v)}});}
  },mode);
  const tag='season-'+month+'-'+mode;
  await p.goto(process.env.AFTERGLOW_URL);await p.waitForSelector('body[data-scene-state="ready"]');
  await p.waitForFunction(mode=>document.body.dataset.quality===(mode==='auto'?'detail':'standard'),mode);
  await p.waitForTimeout(950);
  const stats=await p.evaluate(()=>{
   const c=document.querySelector('#scene'),q=c.getContext('2d'),d=c.width/960,arr=q.getImageData(0,0,c.width,c.height).data;
   const means=[0,0,0],distinct=new Set();let variation=0,pairs=0;
   for(let y=8*d;y<327*d;y+=2)for(let x=0;x<956*d;x+=2){
    const i=(y*c.width+x)*4;
    for(let k=0;k<3;k++)means[k]+=arr[i+k];
    distinct.add(arr[i]*65536+arr[i+1]*256+arr[i+2]);
    if(d===2)variation+=Math.abs(arr[i]-arr[i+4])+Math.abs(arr[i+1]-arr[i+5])+Math.abs(arr[i+2]-arr[i+6]);pairs++;
   }
   return {quality:document.body.dataset.quality,season:document.body.dataset.season,width:c.width,height:c.height,means:means.map(v=>v/pairs),variation:variation/pairs,distinct:distinct.size};
  });
  assert.equal(stats.season,'春夏秋冬'[(Math.floor(month/3)+3)%4]);if(mode==='auto'){assert.equal(stats.width,1920);assert(stats.variation>.25);}
  await p.screenshot({path:dir+'/'+tag+'.png'});
  if(month===12){
   await p.click('#seat-action');await p.waitForFunction(()=>document.body.dataset.action==='seated');
   await p.screenshot({path:dir+'/'+tag+'-bench.png',clip:{x:1120,y:800,width:464,height:244}});
   await p.evaluate(()=>window.dispatchEvent(new Event('afterglow-surface-restored')));await p.waitForTimeout(800);
   assert.equal(await p.getAttribute('body','data-scene-state'),'ready');assert.equal(await p.getAttribute('body','data-action'),'seated');
  }
  assert.deepEqual(errors,[]);console.log(tag,stats.width,stats.distinct,stats.variation.toFixed(1));results[tag]=stats;await p.close();
 }
 const ref=results['season-12-standard'],high=results['season-12-auto'];
 assert(high.distinct>ref.distinct);assert(high.means.every((v,i)=>Math.abs(v-ref.means[i])<2.5),'preserve color balance');
 fs.writeFileSync(dir+'/results.json',JSON.stringify(results,null,2));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
