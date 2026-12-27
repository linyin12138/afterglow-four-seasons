'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.join(__dirname,'../verification/motion-20261220','controls-'+(process.env.STAGE||'current'));fs.mkdirSync(out,{recursive:true});
const save=(name,data)=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
const report={errors:[],passes:{}};
try{
for(const [width,height]of (process.env.FAST?[[1440,810]]:[[1440,810],[390,844],[320,568],[320,844],[844,390]])){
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
  const seat=document.querySelector('#seat-action'),log={minMargin:999,minY:999,blocked:0,maxJump:0,shadow:0};
  const box=id=>document.querySelector(id).getBoundingClientRect();
  log.cat=innerWidth-(box('#cat-interact').x+box('#cat-interact').width/2);
  let previous=null;
  const measure=()=>{
   const r=seat.getBoundingClientRect(),b=board.getBoundingClientRect(),projection=proj();
   const v=projection.worldToScreen(w.x,501.12-77);
   const x=b.left+b.width*v.x/(board.width/2),y=b.top+b.height*v.y/540;
   const headHalf=14*b.height/540;
   if(r.left<x+headHalf&&r.right>x-headHalf){
    log.minY=Math.min(log.minY,y-r.bottom);
    if(r.bottom>y)log.shadow++;
   }
   log.minMargin=Math.min(log.minMargin,r.left,innerWidth-r.right);
   if(previous)log.maxJump=Math.max(log.maxJump,Math.hypot(r.left+r.width/2-previous.x,r.bottom-previous.y));
   previous={x:r.left+r.width/2,y:r.bottom};
   const top=document.elementFromPoint(previous.x,r.y+r.height/2);
   if(top?.closest('button')!==seat){log.blocked++;
    log.reason??=[top?.id,top?.className,r.x,r.y,r.width,r.height,w.x,document.body.dataset.action];
   }
  };
  const take=n=>{for(let i=0;i<n;i++){stepScene(1000/30);if(i%2===0)measure();}};
  w.walkTo(752);take(154);seat.click();take(187);
  log.seat=w.state;seat.click();take(45);log.up=w.state;
  return log;
 });
 console.log(width,height,result);
 report.passes[width+'x'+height]=result;
 await p.screenshot({path:path.join(out,'return-'+width+'-'+height+'.png'),scale:'css'});
 await p.close();
}
assert.deepEqual(report.errors,[]);
if(!process.env.REVIEW)for(const state of Object.values(report.passes)){
 assert.equal(state.shadow,0);assert(state.minY>2);
 assert(state.maxJump<18&&state.minMargin>3&&state.cat>21);
 assert.equal(state.blocked,0);assert.equal(state.seat,'seated');assert.equal(state.up,'idle');
}
}finally{fs.writeFileSync(path.join(out,'controls.json'),JSON.stringify(report,null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
