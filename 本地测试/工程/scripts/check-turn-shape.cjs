'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.join(__dirname,'../verification/gesture-20261221',process.env.STAGE||'current');fs.mkdirSync(out,{recursive:true});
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
 });
 const raw=await p.evaluate(()=>{
  let actor;
  const draw=PixelRig.prototype.draw;
  PixelRig.prototype.draw=function(...args){draw.apply(this,args);if(this.frame.original)actor=this};stepScene(19);
  const chart=document.createElement('canvas'); chart.width=120*10;chart.height=120*4;
  const g=chart.getContext('2d');g.fillStyle='#865767';g.fillRect(0,0,chart.width,chart.height);
  const ctx=document.createElement('canvas').getContext('2d');
  const state={};
  const turns=document.createElement('canvas');turns.width=1440;turns.height=400;
  const spin=turns.getContext('2d');spin.fillStyle='#876777';spin.fillRect(0,0,1440,600);spin.imageSmoothingEnabled=false;
  const gait=document.createElement("canvas");gait.width=1560;gait.height=1000;
  const figures=gait.getContext("2d");figures.fillStyle="#704f62";figures.fillRect(0,0,gait.width,gait.height);figures.imageSmoothingEnabled=false;
  const steps=document.createElement('canvas');steps.width=1200;steps.height=480;
  const soles=steps.getContext('2d');soles.fillStyle='#846672';soles.fillRect(0,0,1200,480);
  for(const dir of [-1,1]){
   const a=state[dir]=[],u=new BenchWalk();u.x=475;
   let coreMin=1e5;
   for(let j=-120;j<66;j++){
    u.step(1/60,j<0?-dir:dir,j<0?1:2);
    if(j<0){
     if(j>=-72&&dir===-1&&j%6===0){
      const x=j/6+12;const day=PixelPose.walk(u);
      draw.call(actor,ctx,0,0,75,day);
      figures.drawImage(actor.parts,47,0,130,250,x%6*260,(x/6|0)*500,260,500);
     }
     continue;
    }
    const q=PixelPose.walk(u);
    draw.call(actor,ctx,0,0,75,q);
    const d=actor.parts.getContext('2d').getImageData(0,0,224,256).data;
    const edges=(min,max)=>{
     let l=223,r=0;
     for(let y=min;y<max;y++)for(let x=60;x<=164;x++)
      if(d[(y*224+x)*4+3]>=128){l=Math.min(l,x);r=Math.max(r,x)}
     return {width:r-l+1,x:(l+r)/2};
    };
    let y=10;while(y<78&&edges(y,y+1).width<4)y++;
    const h=edges(y+5,y+28),s=edges(y+43,y+57);
    if(q.facing!==Math.sign(u.heading)||j>51&&Math.abs(q.yaw-dir)>.012)throw Error('body does not follow the turn');
    if(j&&Math.abs(q.yaw-a[j-1].yaw)>.059)throw Error('direction jumped');
    const item={j,yaw:q.yaw,turn:+u.turn.toFixed(4),look:+q.look.toFixed(3),x:+u.x.toFixed(3),pace:+u.velocity.toFixed(3),
     head:h.width,coat:s.width,dx:h.x-s.x,dy:y,ground:+Math.max(...q.legs.map(v=>v.lift)).toFixed(2),gait:+u.strength.toFixed(3)};
    a.push(item);
    if(dir===1&&j<48&&j%3===0){
     const col=j/3%8,row=Math.floor(j/24);
     spin.drawImage(actor.parts,67,16,90,100,col*180,row*200,180,200);
    }
    if(dir===1&&j<40&&j%2===0){
     const col=j/2%10,row=Math.floor(j/20);
     soles.drawImage(actor.parts,52,10,120,240,col*120,row*240,120,240);
    }
    if(j%3===0&&j<60){
     const k=j/3+(dir<0?0:20),x=(k%10)*120,y=120*(k/10|0);
     g.drawImage(actor.parts,52,10,120,120,x,y,120,120);
    }
   }
  }
  return {gait:gait.toDataURL(),detail:turns.toDataURL(),steps:steps.toDataURL(),state,chart:chart.toDataURL()};
 });
 save('gait',raw.gait);save('turn-detail',raw.detail);save('turn-steps',raw.steps);report.state=raw.state;save('turn-proportions',raw.chart);
 report.summary=Object.keys(raw.state).map(id=>{
  const a=raw.state[id],head=a.map(v=>v.head),width=a.map(v=>v.coat);
  const diff=x=>Math.max(...x.slice(1).map((z,i)=>Math.abs(z-x[i])));
  const back=a;
  return {dir:id,head:[Math.min(...head),Math.max(...head)],neckDrift:Math.max(...back.map(v=>Math.abs(v.dx))),
   headChange:diff(head),coatChange:diff(width),wide:Math.max(...width),delay:a.filter(v=>Math.abs(v.pace)<2).length,
   weak:a.filter((v,i)=>v.gait<.15&&i&&Math.abs(v.yaw-a[i-1].yaw)<.01).length};
 });
 console.log(report.summary);
 fs.writeFileSync(path.join(out,'proportions.json'),JSON.stringify(report,null,2));
 assert.deepEqual(report.errors,[]);
 for(const s of report.summary){
  assert(s.head[0]>=29 && s.head[1]-s.head[0]<=6, 'skull pinches or stretches on a change of direction');
  assert(s.neckDrift<=7,'shoulder and neck centers separated');
  assert(s.headChange<=2&&s.coatChange<=4,'visible change of volume');
  assert(s.delay<=5&&s.weak<=5,'extra standing beat during direction change');
 }
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
