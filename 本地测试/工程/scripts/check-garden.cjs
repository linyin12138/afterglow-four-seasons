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
 const report={errors};
 for(const month of [2,5]){
  const p=await setup(month);
  const result=await p.evaluate(async month=>{
   const summer=month===5,r=summer?1:0,model=new SeasonGrowth(82641,{minX:498,maxX:531,spreadX:42});
   const plants=world.ecology;plants.model=model;plants.repaint();
   const b=world.clock;
   const pts=summer?[4,14,21,27,33,42,53,76]:[4,22,43,68,85,110];
   const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
   const panel=document.createElement('canvas'),q=panel.getContext('2d');
   const w=summer?128:470,h=summer?69:85,scale=summer?3:1.5;
   const left=summer?Math.round(model.patch.x)-64:263,top=summer?Math.round(model.patch.y)-40:455;
   const dw=w*scale,dh=Math.floor(h*scale);panel.width=2*dw;panel.height=Math.ceil(pts.length/2)*dh;
   c.width=128;c.height=74;q.imageSmoothingEnabled=false;
   const snapshots=[],steps=[],variety=new Set(),cover=[],cost=[];
   let t=0,chrono=0;
   for(const [j,to]of pts.entries()){
    while(t<to-1e-6){
     const dt=Math.min(to-t,summer?.125:.25);
     const start=performance.now();plants.step(dt,b);const cpu=performance.now()-start;
     if(cpu>.05)cost.push(cpu);t+=dt;
     if(summer&&t<68){
      ctx.clearRect(0,0,128,74);ctx.drawImage(plants.layers[1],-left,-top);ctx.drawImage(plants.layers[2],-left,-top);
      let hash=0;for(const p of new Uint32Array(ctx.getImageData(0,0,128,74).data.buffer))hash=Math.imul(31,hash)^p;
      variety.add(hash);
     }
    }
    world.compose();step(16);
    const src=grab(left,top,w,h,summer?3:2),img=new Image();img.src=src;await img.decode();
    q.drawImage(img,(j%2)*dw,(j>>1)*dh,dw,dh);
    if(!summer){
     const a=plants.contexts[0].getImageData(0,454,960,86).data;let far=0,near=0,center=0,road=0;
     const uses=Array.from({length:12},()=>[0,0,0]);
     for(let i=0;i<a.length;i+=4){
      const x=(i/4)%960,y=454+Math.floor(i/4/960);
      if(a[i+3]<20)continue;if(y>485&&y<503)center++;
      if(a[i]>139||a[i+2]>135){
       const row=y<485?0:y<505?1:2;
       if(!row)far++;else if(row===1)road++;else near++;
       uses[Math.floor(x/80)][row]++;
      }
     }
     cover.push({t:to,far,near,center,minFar:Math.min(...uses.map(z=>z[0])),road,minRoad:Math.min(...uses.map(z=>z[1])),minNear:Math.min(...uses.map(z=>z[2]))});
    }
    snapshots.push(model.stats);
   }
   ctx.clearRect(0,0,128,74);ctx.drawImage(plants.layers[2],-left,-top);
   let pink=0,lit=0;
   const a=ctx.getImageData(0,0,128,74).data;
   for(let i=0;i<a.length;i+=4){
    if(a[i+3]>210&&a[i]>160&&a[i]-a[i+1]>21&&a[i+2]>a[i+1])pink++;
    if(a[i+3]>210&&a[i]>225&&a[i+1]>165)lit++;
   }
   const ordered=cost.sort((a,b)=>a-b);
   return {pic:panel.toDataURL(),atRest:grab(summer?367:100,380,summer?408:790,160,summer?3:1.5),
    cover,snapshots,variety:variety.size,pink,lit,flowers:model.meadow?.length,
    species:new Set((model.meadow||model.flowers).map(p=>p.species)).size,
    p95:ordered[Math.floor(ordered.length*.95)],repaints:cost.length};
  },month);
  const which=month===5?'summer':'spring';save(which+'-progress',result.pic);save(which+'-view',result.atRest);
  delete result.pic;delete result.atRest;report[which]=result;
  console.log(which,result.variety,result.pink,result.lit,result.cover.at(-1),result.species,result.p95);await p.close();
 }
 fs.writeFileSync(path.join(out,'garden.json'),JSON.stringify(report,null,2));
 const {summer:s,spring:f}=report,full=f.cover.at(-1);
 assert.deepEqual(errors,[]);
 assert(f.species===16&&f.flowers>=552&&f.flowers<=671,'various flower forms without carpeting every pixel');
 assert(full.minNear>35&&full.minFar>5&&full.near>full.far,'spring flowers visible on both edges');
 assert(full.road>75&&full.road<670&&full.center<1780&&full.center>110,'low flowers on the walk leave at least 89% of its centre open');
 assert(full.near>f.cover[2].near*1.55&&f.cover[1].near<full.near*.35,'no instant flower field');
 assert(s.variety>235&&s.pink>77&&s.lit>35,'unfurl, form buds, then show pink tips and lit petals');
 assert.equal(s.snapshots.at(-1).lotus,3);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
