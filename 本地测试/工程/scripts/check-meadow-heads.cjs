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
 const result=await p.evaluate(()=>{
  const e=world.ecology,bank=e.verge;
  const stats=[];
  for(let n=0;n<36;n++){
   const plants=(new SeasonGrowth((n+1)*71539)).meadow;
   stats.push({total:plants.length,forms:new Set(plants.map(f=>f.species)).size,
    fore:plants.filter(f=>f.near&&f.crown<539).length,road:plants.filter(f=>f.road).length,
    tips:plants.filter(f=>f.slot!==undefined).length});
  }
  const first=world.ecology.model;
  first.step(108,[1,0,0,0]);e.repaint();world.lastComposition='';world.compose();step();
  const natural=grab(183,450,610,90,2),detail=grab(460,495,235,45,5);
  const c=document.createElement('canvas'),g=c.getContext('2d');
  c.width=928;c.height=528;g.imageSmoothingEnabled=false;
  g.fillStyle='#353934';g.fillRect(0,0,c.width,c.height);
  // Compare the actual final screen with and without the foreground
  // stems. An opaque grass pass used to erase everything below y=510.
  const full=bank.tips.slice(),lower=full.filter(j=>!first.meadow[j].near);
  const snap=()=>{
   const h=canvas.height,scale=h/540;
   return canvas.getContext('2d').getImageData(0,Math.ceil(514*scale),canvas.width,Math.floor(23*scale)).data;
  };
  step(20);
  bank.tips=lower;step(18);const base=snap();
  bank.tips=full;step(18);const shown=snap();
  let onScreen=0;const strips=new Set();
  for(let k=0;k<shown.length;k+=4){
   if(shown[k]-base[k]>41&&shown[k]>126&&shown[k]>shown[k+1]+17){
    onScreen++;strips.add(Math.floor((k/4%canvas.width)*12/canvas.width));
   }
  }
  const visible={onScreen,strips:strips.size};
  const tile=bank.cell,sw=tile.width,sh=tile.height,profile=[];
  for(let species=0;species<16;species++){
   const f={x:50,y:540,mirror:1,slot:0,variant:8,species};
   bank.fillSlot(f,18);
   const ink=tile.data;
   let hits=0,blocks=0,refined=0,colors=new Set(),min=sw,max=-1;
   for(let y=0;y<sh;y+=2)for(let x=0;x<sw;x+=2){
    const k=4*(y*sw+x);
    const set=new Set();
    for(const j of [k,k+4,k+4*sw,k+4*sw+4]){
     const bloom=ink[j+3]>95&&(ink[j]>147||ink[j+2]>118);
     if(bloom){
      hits++;colors.add(ink[j]*65536+ink[j+1]*256+ink[j+2]);min=Math.min(x,min);max=Math.max(x,max);
     }
     set.add(bloom?ink[j]*65536+ink[j+1]*256+ink[j+2]:-1);
    }
    if(set.size>1)refined++;
    if(set.size>1||!set.has(-1))blocks++;
   }
   profile.push({species,hits,hues:colors.size,width:max-min+2,refined,blocks});
   const dx=species%8*116,dy=(species>>3)*264;
   g.drawImage(bank.atlas,0,0,sw,sh,dx+10,dy+8,sw*2,sh*2);
  }
  return {stats,profile,visible,natural,detail,img:c.toDataURL()};
 });
 for(const k of ['img','natural','detail']){save('meadow-heads-'+k,result[k]);delete result[k];}
 const {stats,profile}=result,min=Math.min(...stats.map(s=>s.total)),max=Math.max(...stats.map(s=>s.total));
 const median=a=>a.sort((a,b)=>a-b)[a.length>>1];
 const summary={...result.visible,min,max,medianForeground:median(stats.map(s=>s.fore)),medianWidth:median(profile.map(p=>p.width)),refined:median(profile.map(p=>p.refined)),varieties:Math.min(...stats.map(s=>s.forms))};
 fs.writeFileSync(path.join(out,'meadow-heads.json'),JSON.stringify({summary,...result,errors}));
 console.log(summary);assert.deepEqual(errors,[]);
 assert(summary.onScreen>650&&summary.strips>=10,'animated petals must survive compositing on the lower bank');
 assert(min>=552&&max<=671&&summary.medianForeground>=322,'extra foreground flowers without blanket coverage');
 assert(stats.every(s=>s.road>=30&&s.road<=74&&s.forms===16),'path and variety');
 assert(summary.refined>=19&&summary.medianWidth>=19,'petals have real half-pixel detail');
 assert(profile.every(f=>f.hits>=54&&f.hues>=3),'lit rim and normal petals');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
