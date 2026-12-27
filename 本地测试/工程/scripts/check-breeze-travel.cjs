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
 const p=await setup(2);
 const report=await p.evaluate(()=>{
  const e=world.ecology;e.step(104,world.clock);world.compose();step(20);
  const b=e.verge,m=e.model,t=b.time,all=m.meadow;
  const markers=b.tips.map(i=>all[i]);
  const band=p=>Math.min(11,p.x/80|0);
  const trail=Array.from({length:12},()=>({max:0,t:0,n:0})),base=trail.map(()=>0);
  const near=markers.filter(p=>p.near&&p.x>365&&p.x<610).sort((p,q)=>q.y-q.crown-p.y+p.crown);
  const flower=near[0];
  b.puff(flower.x);
  const preview=b.preview;
  for(let i=0;i<825;i++){
   b.time=t+i/60;
   for(const p of markers){
    const wave=b.offset(p);b.preview=null;const raw=b.offset(p);b.preview=preview;
    const a=Math.abs(raw-wave),r=trail[band(p)];
    if(a>r.max){r.max=a;r.t=i/60;}
    if(a>.42)r.n++;base[band(p)]=Math.max(base[band(p)],Math.abs(raw));
   }
  }
  b.time=t;
  const sample=k=>{
   const c=document.createElement('canvas');c.width=42*k;c.height=58*k;
   const g=c.getContext('2d',{willReadFrequently:true});g.scale(k,k);
   g.translate(21-flower.x,49-flower.y);
   const tips=b.tips;b.tips=[all.indexOf(flower)];
   let prev,prevWind,jerk=0,flat=0,run=0,loaded=0,frames=0;
   for(let i=0;i<210;i++){
    b.time=t+i/60;const wind=b.offset(flower);
    g.clearRect(flower.x-21,flower.y-49,42,58);
    b.drawTips(g,1,0,960);const d=g.getImageData(0,0,c.width,c.height).data;
    let area=0,sum=0;
    for(let n=3;n<d.length;n+=4){sum+=d[n]*((n>>2)%c.width);area+=d[n];}
    const x=sum/area/k;
    if(i&&Math.abs(wind-prevWind)>.009){
     frames++;const delta=Math.abs(x-prev);jerk=Math.max(jerk,delta);
     if(delta<.0002){run++;flat=Math.max(flat,run);}else{loaded++;run=0;}
    }
    prev=x;prevWind=wind;
   }
   b.tips=tips;b.preview=preview;b.time=t;
   return {scale:k,jerk,flat,loaded,frames};
  };
  const sampleTimes=[sample(1),sample(2)];
  return {motion:markers.length,foreground:markers.filter(f=>f.near).length,other:markers.filter(f=>!f.near).length,coverage:base.map(v=>+v.toFixed(3)),counts:trail.map(x=>x.n),when:trail.map(x=>+x.t.toFixed(2)),sampleTimes};
 });
 fs.writeFileSync(path.join(out,'breeze-travel.json'),JSON.stringify({report,errors},null,2));
 console.log(JSON.stringify(report));assert.deepEqual(errors,[]);
 assert.ok(report.foreground>=70&&report.other>=26&&report.coverage.every(d=>d>.54));
 assert(report.counts.every(n=>n>18)&&Math.max(...report.when)-Math.min(...report.when)>2.6,'gust must travel across the shore');
 assert(report.sampleTimes.every(s=>s.frames>35&&s.loaded/s.frames>.87&&s.flat<=4&&s.jerk<.09),'frozen or suddenly moving flowers');

}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
