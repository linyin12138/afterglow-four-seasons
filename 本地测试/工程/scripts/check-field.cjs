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
 const report={layouts:[],errors};
 for(const [width,height] of [[1440,810],[390,844],[320,568],[844,390]]){
  const p=await setup(2,width,height);
  const s=await p.evaluate(width=>{
   const e=world.ecology,states=[];
   if(width===1440){
    for(let seed=0;seed<30;seed++){
     const model=new SeasonGrowth((seed+1)*71539);
     e.model=model;e.vergeStamp=-1;e.repaint();world.lastComposition='';
     const intervals=seed%6===0?155:6,dt=102/intervals;
     for(let j=0;j<intervals;j++)e.step(dt,world.clock);
     const layer=e.contexts[0];
     const pixels=()=>layer.getImageData(0,454,960,86).data;
     const a=pixels(),src=e.verge.buf.data.slice();e.repaint();world.lastComposition='';const b=pixels();
     const raw=src.every((v,i)=>v===e.verge.buf.data[i]);let diff=0,delta=0,visible=0;
     for(let k=0;k<a.length;k++)if(a[k]!==b[k]){
      diff++;delta=Math.max(delta,Math.abs(a[k]-b[k]));
      if(k%4===3||Math.abs(a[k]-b[k])*a[(k&~3)+3]/255>1.2)visible++;
     }
     let center=0,colours=0,clipped=0;
     for(let i=3;i<a.length;i+=4){
      if(a[i]<20)continue;
      const y=454+Math.floor(i/3840);
      if(y<460)clipped++;
      if(y>485&&y<503)center++;
      if(y>504&&a[i-3]>160&&a[i-3]>a[i-2]+21)colours++;
     }
     states.push({seed,raw,diff,delta,visible,stable:a.every((v,i)=>v===b[i]),species:new Set(model.meadow.map(p=>p.species)).size,
      center,colours,clipped,live:model.meadow.filter(p=>p.road).length,flowers:model.meadow.length});
    }
   }
   const result=[];
   for(let i=0;i<(width===390?3:1);i++){
    if(i||width===1440){e.vergeStamp=-1;e.model=new SeasonGrowth([82641,7718,26796][i]);e.repaint();world.lastComposition='';}
    e.step(102,world.clock);world.lastComposition='';world.compose();play(.25,.05);
    const w=Math.round(canvas.width/canvas.height*540),left=+document.body.dataset.cameraX-w/2;
    result.push(grab(left,352,w,188,width<600?2:1));
   }
   const x=+document.body.dataset.playerX;
   dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowLeft',key:'ArrowLeft'}));play(2,.05);
   dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowLeft',key:'ArrowLeft'}));play(.5,.05);
   const walked=x-Number(document.body.dataset.playerX);
   el('#four-view').click();play(6);
   const w=Math.round(canvas.width/canvas.height*540),left=+document.body.dataset.cameraX-w/2;
   return {width,states,result,walked,view:document.body.dataset.view,amount:+document.body.dataset.seasonReveal,
    quad:grab(left,407,w,133)};
  },width);
  s.result.forEach((d,i)=>save('field-'+width+'-'+i,d));delete s.result;
  save('field-'+width+'-quad',s.quad);delete s.quad;
  report.layouts.push(s);await p.close();
 }
 fs.writeFileSync(path.join(out,'field.json'),JSON.stringify(report,null,2));
 assert.deepEqual(errors,[]);
 for(const l of report.layouts){
  assert(l.walked>25&&l.amount===1&&l.view==='four-seasons',JSON.stringify({width:l.width,walked:l.walked,view:l.view}));
  for(const q of l.states){
   // The first getImageData may move the canvas to a CPU surface. Require byte-for-byte source equality, exact alpha and at most one rounding level on the displayed RGB.
   assert(q.raw&&q.visible===0&&q.delta<=1&&q.clipped===0,'no clipping or trace after dirty redraw '+JSON.stringify(q));
   assert(q.center<1780&&q.live>20&&q.live<75&&q.colours>1500&&q.species>=12,'path, colour & space '+JSON.stringify(q));
  }
 }
 console.log('30 growth patterns, four viewports, moving and panorama');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
