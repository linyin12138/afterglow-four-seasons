'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.join(__dirname,'../verification/waterlife/life');fs.mkdirSync(out,{recursive:true});
const save=(name,data)=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
const report={errors:[],passes:{}};
try{
for(const [width,height]of [[1440,810],[390,844],[320,568],[844,390]]){
 const p=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900,deviceScaleFactor:width<900?2:1});
 p.on('pageerror',e=>report.errors.push(e.message));
 await p.addInitScript(()=>{
  Date.prototype.getMonth=()=>3;Math.random=()=>.57;let t=3100,seq=0;const calls=new Map();
  window.requestAnimationFrame=fn=>{calls.set(++seq,fn);return seq;};window.cancelAnimationFrame=n=>calls.delete(n);
  window.stepScene=(ms=17)=>{t+=ms;const batch=[...calls.values()];calls.clear();for(const fn of batch)fn(t);};
  window.intervalScene=(ms,step=50)=>{for(;ms>1e-7;ms-=step)stepScene(Math.min(step,ms));};
 });
 await p.goto(process.env.AFTERGLOW_URL);await p.waitForFunction(()=>document.body.dataset.sceneState==='ready'&&document.body.dataset.quality==='detail',null,{polling:30,timeout:13000});
 await p.evaluate(()=>{
  window.board=document.querySelector('#scene');window.ctrl=LocalDebug.controller;window.game=ctrl.m;window.w=game.walk;
  stepScene();intervalScene(460);
  window.proj=()=>new SceneProjection(board.width/2,540,+document.body.dataset.cameraX);
  window.grab=(x,y,wide,high)=>{
   const c=document.createElement('canvas');c.width=wide*2;c.height=high*2;let g=c.getContext('2d');
   const a=proj(),v=a.worldToScreen(x,y);g.drawImage(board,Math.round(v.x*2),Math.round(v.y*2),c.width,c.height,0,0,c.width,c.height);return c;
  };
  window.story=(frames,cols)=>{
   const c=document.createElement('canvas'),w=frames[0].width,h=frames[0].height;c.width=w*cols;c.height=h*Math.ceil(frames.length/cols);
   const g=c.getContext('2d');frames.forEach((f,i)=>g.drawImage(f,(i%cols)*w,Math.floor(i/cols)*h));return c.toDataURL();
  };
 });
 const folds=await p.evaluate(()=>{
  const samples=[],heights=[];
  const sample=()=>{samples.push(grab(w.x-35,419,70,89));heights.push(Math.round(game.rest.bend*100));};
  sample();ctrl.crouch(6,'累了');for(let i=0;i<7;i++){intervalScene(200);sample();}
  const msg=document.querySelector('#idle-phrase').textContent;intervalScene(1200);sample();
  w.walkTo(599);let x=w.x;stepScene(20);const reversing=game.rest.recovering;
  for(let i=0;i<5;i++){intervalScene(140);sample();}
  const held=w.x===x;intervalScene(250);sample();
  intervalScene(1100);sample();const result={msg,reversing,held,heights,x:w.x,art:story(samples,8)};return result;
 });
 save('crouch-'+width,folds.art);delete folds.art;
 assert(folds.reversing&&folds.held&&folds.x<603&&folds.msg==='累了');
 const wing=await p.evaluate(()=>{
  ctrl.butterfly('perch');const f=game.butterflies.flock.find(x=>x.manual);intervalScene((f.approach+.5)*1000,125);const landed=[f.x,f.y,f.state];
  const art=grab(w.bench-67,428,135,83).toDataURL();intervalScene(9000,150);const leaving=f.state==='leave';intervalScene(27000,300);
  const fish=[];for(let i=0;i<10;i++){ctrl.fish();const {x,y}=game.fish.active;fish.push([x,y]);}
  return {landed,art,leaving,cleared:!game.butterflies.flock.includes(f),fish};
 });
 save('perch-'+width,wing.art);delete wing.art;assert(wing.leaving&&wing.cleared&&wing.landed[2]==='rest'&&wing.landed[0]===635);
 assert(new Set(wing.fish.map(x=>x.join('-'))).size>1,'manual fish locations should not repeat consecutively');
 const passes={};
 for(const [guest,sel]of Object.entries({xue:'companion',gem:'gem',jj:'jj',mystery:'mystery'})){
  await p.evaluate(sel=>document.querySelector('#'+sel+'-toggle').click(),sel);
  await p.waitForFunction(guest=>document.body.dataset.companionId===guest,guest,{polling:25,timeout:9000});
  const metrics=await p.evaluate(guest=>{
   SeasonWorld.prototype.weather=()=>{};
   w.x=610;w.velocity=0;w.armed=true;w.walkTo(792);let tries=0;const x=guest==='mystery'?678:698;
   while(w.x<x-1&&tries++<112)stepScene(50);
   const cache=document.createElement('canvas');cache.width=board.width;cache.height=board.height;
   const g=cache.getContext('2d');g.imageSmoothingEnabled=false;g.scale(2,2); let expected=false;
   const old=PixelRig.prototype.draw;PixelRig.prototype.draw=function(target,...args){old.call(this,target,...args);if(args[3]?.yaw!==undefined){old.call(this,g,...args);expected=true;}};
   // Sample between the rail and the foreground fauna. Separately
   // measure the contribution of any butterflies crossing her silhouette.
   const ctx=board.getContext('2d'),wings=game.butterflies.draw;
   let rect,raw,withWings;
   game.butterflies.draw=function(...args){
    const v=proj().worldToScreen(w.x-24,421);rect=[Math.floor(v.x*2),Math.floor(v.y*2),96,164];
    raw=ctx.getImageData(...rect).data;
    const val=wings.apply(this,args);
    withWings=ctx.getImageData(...rect).data;return val;
   };
   try{stepScene(40);}finally{PixelRig.prototype.draw=old;game.butterflies.draw=wings;}
   const f=g.getImageData(...rect).data,final=ctx.getImageData(...rect).data;let solid=0,missing=0,covered=0,overWings=0,other=0;
   // The walker is nearer than a guest. Only the wooden boards should
   // cover her. Count upper-body matches and rail occlusion independently.
   for(let i=0;i<f.length;i+=4){if(f[i+3]<255)continue;
    const dy=Math.floor(i/(4*96)),different=Math.abs(f[i]-raw[i])+Math.abs(f[i+1]-raw[i+1])+Math.abs(f[i+2]-raw[i+2])>9;
    if(dy<90){solid++;if(different)missing++;
     if(Math.abs(withWings[i]-raw[i])+Math.abs(withWings[i+1]-raw[i+1])+Math.abs(withWings[i+2]-raw[i+2])>9)overWings++;
     if(Math.abs(withWings[i]-final[i])+Math.abs(withWings[i+1]-final[i+1])+Math.abs(withWings[i+2]-final[i+2])>9)other++;
    }
    else if(dy>95&&dy<129&&different)covered++;
   }
   const art=grab(x-60,407,120,106).toDataURL();
   const crossed={expected,x:w.x,state:w.state,layer:document.body.dataset.girlLayer,solid,missing,covered,overWings,other,art};
   intervalScene(6500,150);crossed.destination=w.x;w.sitDown();
   // Time the shoulder contact from the actual seat event, independently
   // of walking the 134 px back from the edge and turning towards the lake.
   let approach=0;
   while(!w.seated&&approach<8400){stepScene(100);approach+=100;}
   crossed.approachMs=approach;intervalScene(2800,80);
   crossed.seat=w.state;crossed.lean=+document.body.dataset.headLean;crossed.layerAtSeat=document.body.dataset.girlLayer;
   crossed.seatedArt=grab(602,412,154,105).toDataURL();w.standUp();intervalScene(1700,75);return crossed;
  },guest);
  save('pass-'+guest+'-'+width,metrics.art);save('seat-'+guest+'-'+width,metrics.seatedArt);delete metrics.art;delete metrics.seatedArt;
  console.log(width,guest,metrics.state,metrics.solid,metrics.missing,metrics.overWings,metrics.other,metrics.seat,metrics.lean);
  assert(metrics.expected&&metrics.layer==='path'&&metrics.solid>1000&&metrics.missing<5&&metrics.other<5&&metrics.covered>300&&metrics.state==='walking');
  assert(metrics.destination>790&&metrics.seat==='seated'&&metrics.layerAtSeat==='seat');
  assert(metrics.approachMs<8400);
  assert.equal(metrics.lean,guest==='mystery'?1:0);passes[guest]=metrics;
 }
 const balloon=await p.evaluate(()=>{
  ctrl.clearBalloons();ctrl.balloons();intervalScene(3000,100);
  const snapshots=[],capture=()=>snapshots.push(grab(606,326,155,188));
  capture();ctrl.pop();const launch=game.couple.flying[0],popAt=launch.popAt;
  intervalScene((popAt-.25)*1000,80);capture();intervalScene(425,20);capture();
  const pops=game.couple.popEvents;intervalScene(1800);const clear=game.couple.bursts.length===0;
  ctrl.scatter();intervalScene(8750,100);capture();const spread=new Set(game.couple.flying.map(b=>Math.round(game.couple.sample(b).y))).size;
  return {pops,clear,spread,art:story(snapshots,4)};
 });
 save('burst-'+width,balloon.art);delete balloon.art;assert(balloon.pops===1&&balloon.clear&&balloon.spread>=4);
 report.passes[width]={folds,wing,passes,balloon};await p.close();
}
assert.deepEqual(report.errors,[]);console.log('Verified four guests crossing, planted rest, butterflies, fish and burst in four viewports.');
}finally{fs.writeFileSync(path.join(out,'interactions.json'),JSON.stringify(report,null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
