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
 const p=await setup(9);
 const report=await p.evaluate(async()=>{
  const fn=PixelRig.prototype.draw;
  PixelRig.prototype.draw=function(...args){fn.apply(this,args);if(this.frame.original)window.current=this;};step(16);
  const cast=current.sunShade,light=cast.draw,rail=cast.drawBench;
  if(!rail)return {bench:false};
  let active,full,foot,shade,rows=[];
  const test=document.createElement('canvas');test.width=544;test.height=256;
  const g=test.getContext('2d',{willReadFrequently:true});g.scale(2,2);
  const sample=()=>{
   const data=g.getImageData(0,0,test.width,test.height).data;
   let air=0,total=0,over=0,max=0,reach=0,mid=0,mass=0,base=0;
   for(let i=3;i<data.length;i+=4){
    if(!data[i])continue;
    const x=Math.floor(i/4)%544/2-136,y=Math.floor(i/2176)/2-104;
    if(y<0)air++;
    max=Math.max(max,data[i]);total+=data[i];reach=Math.max(reach,y);
    if(y>2){mass+=data[i];mid+=x*data[i];}else base+=data[i];
   }
   return {air,max,reach,mid:+(mid/(mass||1)).toFixed(2),total,base};
  };
  cast.drawBench=function(...args){rail.apply(this,args);g.clearRect(0,0,272,128);rail.call(this,g,136,104,1,...args.slice(4));shade=sample();};
  cast.draw=function(...args){light.apply(this,args);g.clearRect(0,0,272,128);light.call(this,g,136,104,1,...args.slice(4));foot=sample();};
  const board=document.createElement('canvas');board.width=1000;board.height=4*248;
  const pen=board.getContext('2d');pen.imageSmoothingEnabled=false;
  for(let j=0;j<4;j++){
   el('[data-season="'+j+'"]').click();play(43,.45);
   const img=new Image();img.src=grab(555,409,202,110,5);await img.decode();
   pen.drawImage(img,0,200,1000,345,0,j*248,1000,248);
   rows.push({season:world.clock.index,foot,shade});
  }
  m.walk.x=354;play(.8,.03);const left=foot;
  m.walk.x=829;play(.8,.03);const right=foot;
  el('#four-view').click();play(4,.06);
  const panorama=foot;
  m.walk.x=640;play(1,.04);const bench4=shade;el('#four-view').click();play(4,.06);
  return {bench:true,rows,left,right,panorama,bench4,img:board.toDataURL()};
 });
 if(report.img){save('ground-light',report.img);delete report.img;}
 fs.writeFileSync(path.join(out,'ground-light.json'),JSON.stringify({report,errors},null,1));
 assert(report.bench,'the bench needs an independent cast shadow');
 console.log(JSON.stringify(report));
 assert(report.panorama.total>0&&report.bench4.total>0);
 assert(report.left.mid< -2 && report.right.mid>2);
 for(let i=0;i<4;i++){
  const {season,foot,shade}=report.rows[i];assert.equal(season,i);
  for(const a of [foot,shade])assert(!a.air&&a.max<89&&a.base>0&&a.total>0);
  assert(shade.mid>0&&shade.reach>3&&shade.reach<10);
 }
 for(const key of ['foot','shade']){
  const values=report.rows.map(r=>r[key].total);
  assert(new Set(values).size===4);assert(values[1]>values[2]&&values[3]<values[0]);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
