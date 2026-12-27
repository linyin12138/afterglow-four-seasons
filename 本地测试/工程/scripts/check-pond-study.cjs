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
 const p=await setup(5);
 const test=await p.evaluate(async()=>{
  const samples=[],sheet=document.createElement('canvas'),ctx=sheet.getContext('2d'),costs=[];
  sheet.width=134*4*2;sheet.height=81*4*3;ctx.imageSmoothingEnabled=false;
  const model=new SeasonGrowth(82641,{minX:509,maxX:509,spreadX:42}),e=world.ecology;
  e.model=model;e.repaint();const first=model.pads.find(p=>p.flower);
  const times=[9,first.openAt+3.6,first.openAt+6.25,first.openAt+8.75,50,100];
  const detail=async(t,n)=>{
   world.compose();step(16);
   const img=new Image();img.src=grab(model.patch.x-67,Math.round(model.patch.y)-47,134,81,4);
   await img.decode();ctx.drawImage(img,n%2*536,(n>>1)*324);
   samples.push({at:t,leaves:model.stats.leaves,lotus:model.stats.lotus});
  };
  let elapsed=0;
  for(let i=0;i<times.length;i++){
   while(elapsed<times[i]-1e-6){
    const a=performance.now(),dt=Math.min(.125,times[i]-elapsed);elapsed+=dt;
    e.step(dt,world.clock);const d=performance.now()-a;if(d>.05)costs.push(d);
   }
   await detail(elapsed,i);
  }
  const frame=grab(345,342,422,192,2);
  const pix=()=>e.contexts[2].getImageData(0,0,960,540).data;
  const f=pix(),list=model.pads.filter(p=>p.flower);
  const nearest=(x,y)=>list.reduce((a,b)=>Math.abs(b.x-x)<Math.abs(a.x-x)?b:a);
  const forms=list.map(plant=>{
   const cols=[],rows=[];
   let gold=0,pale=0,separated=0;
   for(let y=plant.y-39;y<=plant.y+1;y++)for(let x=plant.x-16;x<=plant.x+16;x++){
    if(nearest(x,y)!==plant)continue;
    const i=(y*960+x)*4,[r,g,b,a]=[f[i],f[i+1],f[i+2],f[i+3]];
    if(a<205||r<154||r<=g||r<b)continue;
    if(g>145&&r>222&&g>b+30)gold++;
    if(g>175&&r>223&&b>165)pale++;
    if(r>g+20&&b>g+1){rows.push(y);cols.push(x);}
   }
   const h=Math.max(...rows)-Math.min(...rows)+1,w=Math.max(...cols)-Math.min(...cols)+1;
   return {w,h,pixels:rows.length,above:plant.y-Math.max(...rows),gold,pale};
  });
  const res=e.layers.slice(1).map(c=>c.toDataURL());
  e.repaint();
  const stable=e.layers.slice(1).every((c,j)=>c.toDataURL()===res[j]);
  return {sheet:sheet.toDataURL(),frame,forms,stable,samples,p95:costs.sort((a,b)=>a-b)[Math.floor(costs.length*.95)]};
 });
 for(const n of ['sheet','frame']){save('lotus-'+n,test[n]);delete test[n];}
 fs.writeFileSync(path.join(out,'lotus-shape.json'),JSON.stringify({errors,...test},null,2));console.log(JSON.stringify(test.forms));
 assert.deepEqual(errors,[]);assert(test.stable);
 const [large,medium,young]=test.forms;
 assert(large.w>medium.w&&medium.w>young.w&&large.w>=17&&large.h>=10,'three distinguishable lotus silhouettes');
 assert(large.gold>=3&&large.pale>=12,'lit centre and warm petal bases');
 assert(large.above>=13&&large.above>medium.above&&young.h/young.w>.84,'separate stems at different heights');
 assert(test.samples[0].lotus===0&&test.samples.at(-1).lotus===3);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
