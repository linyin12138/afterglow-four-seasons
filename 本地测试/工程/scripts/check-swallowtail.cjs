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
 const report={errors,views:[]};
 for(const [w,h] of [[1440,810],[390,844],[320,568],[844,390]]){
  const p=await setup(2,w,h);
  const state=await p.evaluate(async w=>{
   if(el('[data-debug="bloom"]')){el('[data-debug="bloom"]').click();step(20);}
   else{world.ecology.step(103,world.clock);world.compose();step(20);}
   const v=m.butterflies.visitors;
   for(const name of ['blue','jade'])el('[data-debug="butterfly:'+name+'"]').click();
   if(v.length!==2)throw Error('missing both styles');
   const kinds=v.map(b=>b.variant);
   let before=0,after=0,positions=0,t=0;
   const byStyle={},snapshot={},endings=[],maxDrift=0;
   const begin=performance.now();
   const first=v[0],second=v[1];
   for(let i=0;i<145;i++){
    step(100);t+=.1;const atBottom=first.state==='nectar'&&second.state==='nectar';
    if(atBottom)positions++;
    if(atBottom&&!snapshot.wide&&first.spread>.75&&second.spread>.58){
     const width=canvas.width/canvas.height*540;
     snapshot.wide=grab(+document.body.dataset.cameraX-width/2,408,Math.round(width),132,width<600?3:1);
    }
    for(const q of [first,second]){
     if(q.state!=='nectar')continue;
     const a=q.variant;
     if(!byStyle[a])byStyle[a]={shineMin:1,shineMax:0,wingMin:1,wingMax:0,locked:0,n:0};
     const s=byStyle[a];s.n++;s.shineMin=Math.min(s.shineMin,q.light);s.shineMax=Math.max(s.shineMax,q.light);
     s.wingMin=Math.min(s.wingMin,q.spread);
     if(q.p&&Math.abs(q.x-q.p.x-world.ecology.verge.offset(q.p))<.001)s.locked++;
     if(q.spread>s.wingMax){
      s.wingMax=q.spread;
      snapshot[a]=grab(Math.floor(q.x)-22,Math.floor(q.y)-19,45,39,8);
     }
    }
   }
   const old=[first,second];play(14,.2);
   const done=old.every(b=>!v.includes(b));
   const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
   const transparent=world.ecology.model.stats.flowers;
   return {kinds,done,positions,byStyle,transparent,reduced,snapshot};
  },w);
  for(const [k,b]of Object.entries(state.snapshot))save('swallowtail-'+w+'-'+k,b);
  delete state.snapshot;report.views.push({width:w,...state});await p.close();
 }
 fs.writeFileSync(path.join(out,'swallowtail.json'),JSON.stringify(report,null,2));
 for(const row of report.views){
  assert.deepEqual(row.kinds,['blue','jade']);assert(row.done&&row.positions>=10);
  assert.equal(row.transparent,64);
  for(const k of row.kinds){
   const f=row.byStyle[k];assert(f.shineMax-f.shineMin>.40&&f.wingMax>.86&&f.wingMin<.46);
   assert.equal(f.locked,f.n);
  }
 }
 assert.deepEqual(errors,[]);
 console.log('Swallowtail arrivals, highlights, feet and exits passed');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
