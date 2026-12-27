const fs=require('fs'),path=require('path'),{pathToFileURL}=require("url"),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),assert=require('assert/strict');
const out=path.join(__dirname,'../verification/gesture-20261221',process.env.STAGE||'current');fs.mkdirSync(out,{recursive:true});
const save=(n,b)=>fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(b.split(',')[1],'base64'));
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true}),errors=[];
async function setup(month,width=1440,height=810){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:width<900?2:1,isMobile:width<900,hasTouch:width<900});
 p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
 await p.addInitScript(m=>{
  Date.prototype.getMonth=()=>m;let seed=17809;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  let q=0,t=22000;const frames=new Map();
  window.requestAnimationFrame=f=>{frames.set(++q,f);return q;};window.cancelAnimationFrame=k=>frames.delete(k);
  window.step=(ms=17)=>{t+=ms;const a=[...frames.values()];frames.clear();a.forEach(f=>f(t));};
  window.play=(seconds,dt=.25)=>{for(let i=0;seconds>1e-7&&i<12000;i++,seconds-=dt)step(1000*Math.min(dt,seconds));};
 },month);
 await p.goto(process.env.AFTERGLOW_URL);
 await p.waitForFunction(()=>document.body.dataset.sceneState==='ready'&&document.body.dataset.quality==='detail'&&document.querySelector('#cat-interact:not([hidden])'),null,{timeout:16000,polling:50});
 await p.evaluate(()=>{
  window.ctrl=LocalDebug.controller;window.m=ctrl.m;window.el=s=>document.querySelector(s);window.canvas=el('#scene');
  window.grab=(x,y,w,h,scale=1)=>{
   const d=document.createElement('canvas'),r=canvas.height/540;d.width=w*scale;d.height=h*scale;
   const g=d.getContext('2d');g.imageSmoothingEnabled=scale<r;
   const left=+document.body.dataset.cameraX-canvas.width/(2*r);
   g.drawImage(canvas,Math.round((x-left)*r),Math.round(y*r),w*r,h*r,0,0,d.width,d.height);
   return d.toDataURL();
  };
  const fn=SeasonWorld.prototype.step;
  SeasonWorld.prototype.step=function(...args){if(!window.world)window.world=this;return fn.apply(this,args);};
  step();step(20);
 });
 return p;
}

try{
 const records=[];
 for(const [w,h]of [[390,844],[320,568],[844,390],[1440,810]]){
  const p=await setup(11,w,h);
  const choose=async key=>{
   const selector=key.startsWith('#')?key:'[data-debug="'+key+'"]';
   const point=await p.evaluate(id=>{
    const b=el(id);b.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const a=b.getBoundingClientRect(),x=a.left+a.width/2,y=a.top+a.height/2;
    return {x,y,hit:b.contains(document.elementFromPoint(x,y)),text:b.textContent};
   },selector);
   assert(point.hit,'obstructed '+selector+' '+w+' '+JSON.stringify(point));
   if(w<900)await p.touchscreen.tap(point.x,point.y);else await p.mouse.click(point.x,point.y);
   await p.evaluate(()=>play(.25,.05));
  };
  await choose('#more-tools');await choose('#local-debug-launch');await choose('butterfly:jade');
  const cold=await p.evaluate(()=>({n:m.butterflies.visitors.length,msg:el('#local-debug-status').textContent}));
  await choose('bloom');await p.evaluate(()=>play(28));await choose('breeze');
  const warm=await p.evaluate(()=>({season:world.clock.weights[0],n:world.ecology.model.stats.flowers,
   puff:!!world.ecology.verge.preview,msg:el('#local-debug-status').textContent}));
  await choose('butterfly:blue');await choose('butterfly:jade');
  const wings=await p.evaluate(()=>({visitors:m.butterflies.visitors.map(v=>v.variant),
   msg:el('#local-debug-status').textContent}));
  await choose('#local-debug-close');
  const ready=await p.evaluate(()=>document.body.dataset.sceneState==='ready'&&el('#local-debug-panel').hidden);
  records.push({w,cold,warm,wings,ready});await p.close();
 }
 fs.writeFileSync(path.join(out,'bloom-panel.json'),JSON.stringify({records,errors},null,2));
 for(const v of records){
  assert.equal(v.cold.n,1,v.cold.msg);assert(v.ready);
  assert(v.warm.puff&&v.warm.n===64&&v.warm.season>.97,JSON.stringify(v.warm));
  assert.equal(v.wings.visitors.length,2);assert(new Set(v.wings.visitors).size===2,JSON.stringify(v.wings));
 }
 assert.deepEqual(errors,[]);console.log('Desktop and touch: visible controls, season, bloom, gust, two wings');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
