'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const before=process.env.WATER_BEFORE,root=path.resolve(__dirname,'..'),out=path.join(root,'verification/local-20261218/water');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
 const reports={};
 try{
 for(const name of (before?['old']:['autumn','summer','winter','panorama','reduced','standard'])){
  const p=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:name==='reduced'?'reduce':'no-preference'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(mode=>{
   Date.prototype.getMonth=()=>mode==='winter'?11:mode==='summer'?5:9;Math.random=()=>.4;
   if(mode==='standard')window.afterglowStandard=true;
   const calls=new Map();let id=0;
   window.requestAnimationFrame=fn=>{calls.set(++id,fn);return id;};window.cancelAnimationFrame=n=>calls.delete(n);
   window.adv=ms=>{window.testTime=(window.testTime||performance.now())+ms;const batch=[...calls.values()];calls.clear();for(const fn of batch)fn(testTime);};
  },name);
  await p.goto(before?pathToFileURL(before).href:process.env.AFTERGLOW_URL);
  await p.waitForFunction(mode=>document.body.dataset.sceneState==='ready'&&document.body.dataset.quality===(mode==='standard'?'standard':'detail'),name,{polling:50,timeout:15000});
  const stats=await p.evaluate(mode=>{
   SeasonWorld.prototype.weather=()=>{};SeasonPanorama.prototype.weather=()=>{};
   if(mode==='panorama')document.querySelector('#four-view').click();
   for(let i=0;i<(mode==='summer'||mode==='panorama'?152:15);i++)adv(500);
   // Isolate refraction from the intentional slow colour shift in October.
   SeasonEcosystem.prototype.step=()=>{};
   const c=document.querySelector('#scene'),g=c.getContext('2d'),s=c.height/540;
   const capture=(x,y,w,h)=>g.getImageData(x*s,y*s,w*s,h*s).data;
   const regions={sun:[516,358,172,64],tower:[684,351,50,66],left:[76,357,180,66],ice:[779,352,100,66],bank:[212,338,210,6]};
   const previous={},data={};
   for(const [id,r] of Object.entries(regions)){previous[id]=capture(...r);data[id]={n:0,active:0,energy:0,peak:0,wide:0,peakRow:0,large:0};}
   for(let f=0;f<120;f++){
    adv(1000/60);
    for(const [id,r] of Object.entries(regions)){
     const prev=previous[id],next=previous[id]=capture(...r),d=data[id],row=r[2]*s;let diff=0,wide=0,large=0;
     for(let i=0;i<next.length;i+=4){
      if(i%(row*4)===0)wide=0;
      const delta=Math.abs(next[i+1]-prev[i+1]);diff+=delta;if(delta>1)wide++;if(delta>8)large++;
      if(wide/row>d.peakRow)d.peakRow=wide/row;
     }
     d.n++;if(diff>0)d.active++;d.energy+=diff;d.peak=Math.max(d.peak,diff);d.large+=large;
    }
   }
   for(const d of Object.values(data)){d.maxToMean=+(d.peak*d.n/Math.max(1,d.energy)).toFixed(3);d.peakRow=+d.peakRow.toFixed(3);}
   return {mode,s,data,ecology:document.body.dataset.growth||'',ready:document.body.dataset.sceneState};
  },name);
  reports[name]=stats;
  await p.screenshot({path:path.join(out,name+'.png')});
  console.log(name,stats.data.sun,stats.data.ice.energy,'ice range',errors);
  assert.deepEqual(errors,[]);assert.equal(stats.ready,'ready');await p.close();
 }
 fs.writeFileSync(path.join(out,before?'before.json':'after.json'),JSON.stringify(reports,null,2));
 if(!before){
  for(const name of ['summer','autumn','standard','panorama']){
   const s=reports[name].data;
   assert(s.sun.active>115 && s.left.active>110,'continuous movement');
   assert(s.sun.maxToMean<2.5 && s.left.maxToMean<3,'no dominant jumps');
   assert(s.sun.peakRow<.4,'no synchronous horizontal stripe');
   assert.equal(s.bank.energy,0,'the far bank stays fixed');
  }
  for(const name of ['winter','panorama','reduced'])assert.equal(reports[name].data.ice.energy,0,'no motion under ice or reduced motion');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

