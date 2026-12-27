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
 const p=await setup(3);
 const data=await p.evaluate(()=>{
  const face=el('#portrait-canvas');el('#detail').click();const full=face.toDataURL();face.click();
  const detail=face.toDataURL(),pixels=face.getContext('2d').getImageData(0,0,140,230).data;
  let changed=0,blocks=0;for(let y=34;y<68;y+=2)for(let x=56;x<90;x+=2){
   const i=(y*140+x)*4;
   if([4,560,564].some(d=>Math.abs(pixels[i]-pixels[i+d])+Math.abs(pixels[i+1]-pixels[i+1+d])>15))changed++;
   blocks++;
  }
  face.click();
  const restored=face.toDataURL()===full;
  el('#close').click();
  const c=document.createElement('canvas');c.width=96;c.height=96;
  const sheet=document.createElement('canvas');sheet.width=96*8;sheet.height=288;
  const g=c.getContext('2d'),q=sheet.getContext('2d');
  const holds=[];
  for(const [row,kind,seed,tilt] of [[0,'idle',.21,-.10],[1,'seated',.44,0],[2,'seated',.86,.185]]){
   const visitors=new ButterflyLife(()=>seed);
   const girl={x:610,y:441,kind,tilt};
   const view={girl,left:370,width:520,bench:678,quad:0,spring:1};
   const b=visitors.invite(view,kind,true);visitors.flock=[b];
   const pose=b.arrive+b.stop+b.arc;
   const spans=[],times=[0,...b.beats.flatMap(e=>[e.center-.07*e.length,e.center+e.length*.53]),b.hold-.04];
   if(row===0)times.splice(1,0,...[-.47,-.30,-.17,.05].map(f=>b.beats[0].center+f));
   if(row===1)times.splice(1,0,b.beats[0].center-.28,b.beats[1].center-.21);
   times.sort((a,c)=>a-c);
   let min=100,max=0,previous=null,movement=0,bright=0,gleam=0,cyan=0;
   for(let i=0;i/60<b.hold;i++){
    b.age=pose+i/60;visitors.guide(b,0,view);
    if(b.x!==girl.x||b.y!==girl.y||b.state!=='hair')throw Error('off the hair');
    g.fillStyle='#453035';g.fillRect(0,0,96,96);
    visitors.draw(g,{ox:48-girl.x*8,oy:48-girl.y*8,s:8,resolution:1});
    const tile=times.findIndex(sec=>Math.round(sec*60)===i);if(tile>=0)q.drawImage(c,tile*96,96*row);
    const arr=g.getImageData(0,0,96,96).data;
    let left=96,right=0;
    let n=0;
    for(let j=0;j<arr.length;j+=4)if(arr[j+1]>74||arr[j+2]>93){
     if(arr[j]>166&&arr[j+1]>104&&arr[j+2]>94&&arr[j]>arr[j+1]+15)n++;
     if(arr[j+2]-arr[j]>48||arr[j+1]-arr[j]>58)cyan++;
     const x=(j/4)%96;left=Math.min(left,x);right=Math.max(right,x)}
    bright=Math.max(n,bright);if(n>=6)gleam++;const span=right-left;
    spans.push(span);min=Math.min(min,span);max=Math.max(max,span);
    if(previous!==null)movement=Math.max(movement,Math.abs(previous-span));previous=span;
   }
   let folded=false,dips=0;
   for(const s of spans){
    if(s<max*.8&&!folded){folded=true;dips++;}
    if(s>max*.93)folded=false;
   }
   const expanded=spans.filter(s=>s>=max*.95).length/spans.length;
   b.age=pose+b.hold+.01;visitors.guide(b,.01,view);
   holds.push({kind,tilt,hold:b.hold,min,max,movement,bright,gleam,cyan,dips,expanded,
     first:spans[0],last:spans.at(-1),left:b.state==='leave'});
  }
  return {changed,blocks,full,detail,restored,holds,wings:sheet.toDataURL()};
 });
 for(const n of ['full','detail','wings']){save(n,data[n]);delete data[n];}
 fs.writeFileSync(path.join(out,'fine-detail.json'),JSON.stringify({...data,errors}));console.log(data);
 assert.deepEqual(errors,[]);assert(data.restored,'return to original character card');
 const digest=v=>require('crypto').createHash('sha256').update(v).digest('hex');
 // Both renderings stay pixel-identical to the local edition already in use.
 for(const n of ['full','detail']){
  const baseline=path.join(__dirname,'../verification/gesture-20261221/before',n+'.png');
  if(fs.existsSync(baseline))assert.equal(digest(fs.readFileSync(path.join(out,n+'.png'))),digest(fs.readFileSync(baseline)),n+' changed');
 }
 assert.deepEqual(data.holds.map(h=>h.dips),[1,2,3]);
 for(const h of data.holds){
  assert(h.expanded>.76&&h.first>=h.max*.95&&h.last>=h.max*.95&&h.left&&h.hold>=10&&h.hold<=15);
  assert(h.bright>=30&&h.gleam>=130&&h.cyan===0,'rose and warm shell highlights on hair, no cyan band');assert(h.max-h.min>7,'wings frozen while resting');assert(h.max<=81&&h.min>=18,'unreasonable wing scale');assert(h.movement<6,'wings jump');}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
