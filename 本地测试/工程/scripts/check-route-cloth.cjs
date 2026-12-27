'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.join(__dirname,'../verification/motion-20261220',process.env.STAGE||'current');fs.mkdirSync(out,{recursive:true});
const save=(name,data)=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
const report={errors:[],passes:{}};
try{
for(const [width,height]of [[1440,810]]){
 const p=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900,deviceScaleFactor:width<900?2:1});
 p.on('pageerror',e=>report.errors.push(e.message));
 await p.addInitScript(()=>{
  Date.prototype.getMonth=()=>9;Math.random=()=>.57;let t=3100,seq=0;const calls=new Map();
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
 const result=await p.evaluate(()=>{
   const real=PixelRig.prototype.draw;
   let rig; PixelRig.prototype.draw=function(...args){real.apply(this,args);if(this.frame.original)rig=this};
   stepScene(25);
   const stand=rig.stance,ct=document.createElement('canvas').getContext('2d');
   const follow=(parts,zoom=1)=>{
    const f=document.createElement('canvas');f.width=128*zoom;f.height=240*zoom;const ctx=f.getContext('2d');
    ctx.imageSmoothingEnabled=false;ctx.fillStyle='#745761';ctx.fillRect(0,0,f.width,f.height);ctx.fillStyle='#4e3947';ctx.fillRect(0,f.height-7*zoom,f.width,7*zoom);
    ctx.drawImage(parts,48,11,128,240,0,0,f.width,f.height);return f;
   };
   const plot=k=>{real.call(rig,ct,0,0,75,k);return follow(rig.parts)};
   const route=new BenchWalk(),frames={},metrics=[];
   const mark=()=>PixelPose.gait(route.phase,route.strength,route.turn,route.turn-route.trail);
   const shot=(name,frame)=>{(frames[name]||=[]).push(frame)};
   const samples=[];
   for(let j=0;j<360;j++){
    route.step(1/60,j<108?1:j<258?-1:0,j<108?1:2);
    const pose=mark();
    if(j<32&&j%2===0)shot('push',plot(pose));
    if(j>=40&&j<120&&j%5===0)shot('right',plot(pose));
    if(j>=108&&j<156&&j%3===0)shot('about',plot(pose));
    if(j>=242&&j<338&&(j-242)%6===0)shot('halt',plot(pose));
    samples.push([route.x,route.turn,...[pose.head,...pose.ankles,...pose.arms.map(a=>a.palm)].flatMap(p=>[p.x,p.y,p.z])]);
   }
   for(let j=0;j<16;j++)shot('swing',plot(PixelPose.gait(Math.PI*j/8,1,1,0)));
   return {pictures:Object.fromEntries(Object.entries(frames).map(([n,v])=>[n,story(v,8)])),samples};
  });
  for (const [name,src] of Object.entries(result.pictures))save('rig-'+name,src);
  report.route=result.samples;await p.close();
 }
 assert.deepEqual(report.errors,[]);
 fs.writeFileSync(path.join(out,'rig-anchors.json'),JSON.stringify(report));
} finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
