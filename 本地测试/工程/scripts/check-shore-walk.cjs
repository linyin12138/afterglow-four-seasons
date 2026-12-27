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
 const result=await p.evaluate(async()=>{
  const frames=[],actions=[],s=3;
  const take=(group,x=m.walk.x)=>{
   frames.push(grab(x-28,416,56,94,s));actions.push([group,m.walk.state,m.walk.turn,m.walk.distance,m.walk.heading,m.walk.intent]);
  };
  function input(key,down=true){window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key,bubbles:true}));}
  take('idle'); input('ArrowLeft');
  for(let j=0;j<78;j++){step(1000/60);if([19,28,37,47,56,67,77].includes(j))take('walk')}
  input('ArrowLeft',false);input('ArrowRight');
  for(let j=0;j<64;j++){step(1000/60);if(j%8===0)take('turn')}
  input('ArrowRight',false);m.walk.sitDown();
  let i=0;while(m.walk.state!=='sitting_down'&&i++<295)step(1000/60);
  for(let j=0;j<64;j++){if(j%8===0)take('seat');step(1000/60)}
  const c=document.createElement('canvas');c.width=56*s*8;c.height=94*s*3;
  const ctx=c.getContext('2d');
  for(const [i,uri] of frames.entries()){const img=new Image();img.src=uri;await img.decode();
   ctx.drawImage(img,(i%8)*56*s,(i/8|0)*94*s);
  }
  return {actions,board:c.toDataURL()};
 });
 save('walk-on-shore',result.board);
 fs.writeFileSync(path.join(out,'shore-walk.json'),JSON.stringify({actions:result.actions,errors}));
 const a=result.actions;assert(a[7][4]===-1&&a[8][5]===1&&a[8][4]>-1&&a[8][4]<-.8,'begin turning at keydown');
 assert(a.slice(8,16).some(f=>Math.abs(f[4])<.33)&&a[15][4]===1,'pass the lake heading before walking right');
 assert(a[23][1]==='seated');
 assert.deepEqual(errors,[]);
 console.log('Full-scene walk and continuous change of heading',a.length);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
