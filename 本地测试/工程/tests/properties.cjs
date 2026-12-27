'use strict';
// PROP_SEED and PROP_CASE reproduce one independent family or the complete run.
const assert=require('node:assert/strict');
const {SeasonPanorama:Pan,SeasonReveal,SceneProjection}=require('../dist/season-panorama');
const Cycle=require('../dist/season-cycle'), Budget=require('../dist/render-budget');
const Lake=require('../dist/lake-surface'), Walk=require('../dist/interaction');
const families=[];
const property=(name,count,check)=>families.push({name,count,check});
const between=(v,a,b)=>assert(v>=a&&v<=b,v+' outside ['+a+', '+b+']');
const near=(v,w)=>between(v-w,-1e-9,1e-9);
const invalid=[NaN,-Infinity,Infinity];
function random(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
async function run(){
 let samples=0,groups=0;
 const seed=Number(process.env.PROP_SEED??20261226)>>>0;
 for(const {name,count,check} of families){
  if(process.env.PROP_CASE&&process.env.PROP_CASE!==name)continue;
  groups++;
  for(let i=0;i<count;i++){
   const key=(seed+Math.imul(i,0x9e3779b9))>>>0;
   try{await check(random(key),i);samples++;}
   catch(e){console.error(name,'seed='+seed,'index='+i,'caseKey='+key,e.stack.split('\n').slice(0,4).join(' '));process.exitCode=1;break;}
  }
 }
 assert(groups,'unknown PROP_CASE');
 console.log({seed,groups,samples});
}
property('reveal-endpoints',64,(r,i)=>{
 const s=new SeasonReveal(),n=i===0?168:6+Math.floor(r()*480);
 for(const on of [true,false]){
  s.set(on);
  for(let j=0;j<n;j++)s.step(s.duration/n);
  assert.equal(s.progress,+on);
 }
});
property('mask-conservation',64,(r,i)=>{
 const p=Object.create(Pan.prototype),ctx={putImageData(){}},mask=n=>({data:new Uint8ClampedArray(4*n)});
 Object.assign(p,{dock:678,worlds:[0,1,2,3],maskContexts:Array(4).fill(ctx),
  maskPixels:Array.from({length:4},()=>mask(960)),capCtx:ctx,capPixels:mask(128)});
 const width=i?180+Math.floor(780*r()):960;
 p.setView(r()*(960-width),width);
 for(let x=0;x<960;x++){
  const a=p.maskPixels.map(m=>m.data[4*x+3]);
  assert.equal(a.reduce((v,w)=>v+w),255,'x='+x+' masks '+a);
  const expected=Pan.weights((x-p.left)/p.width);
  a.forEach((v,j)=>between(Math.abs(expected[j]*255-v),0,.501));
  if(x>=614&&x<742)assert.equal(p.capPixels.data[4*(x-614)+3],a[3]);
 }
});
property('lake-pure-after-transition',8,(r,i)=>{
 const k=i%4,lake=new Lake(),w={clock:{weights:Cycle.weights(k+.012+r()*.015)},lakePixels:Array.from({length:4},()=>new Uint8Array(960*128*4))};
 lake.colours(w);w.clock.weights=Cycle.weights(k);lake.colours(w);
 assert(lake.ref===w.lakePixels[k],'wrong pure palette after transition');
});
property('lake-replace-layers',12,(_,i)=>{
 const lake=new Lake(),w={clock:{weights:Cycle.weights(i%4)},lakePixels:[1,2,3,4]};
 lake.colours(w);w.lakePixels=[5,6,7,8];lake.colours(w);
 assert.equal(lake.ref,w.lakePixels[i%4]);
});
property('invalid-phase',3,(_,i)=>{
 const c=new Cycle(i);c.select(invalid[i]);assert.equal(c.target,i);
});
property('invalid-movement',3,(_,i)=>{
 const w=new Walk();w.walkTo(invalid[i]);assert.equal(w.target,null);
 w.step(invalid[i],1);w.step(.01,invalid[i]);assert.equal(w.x,610);
});
property('invalid-clock',3,(_,i)=>{
 const b=new Budget();assert(!b.paintDue(invalid[i]));assert(!b.paintDue(8,0));assert(b.paintDue(9));
 b.record(invalid[i],.016);assert(Number.isFinite(b.average));
});
property('shortest-season-path',640,(r,i)=>{
 const c=new Cycle(i%4,r),p=i%3?r()*8-2:i%4;c.phase=(i-300)*4+(i%3?r()*4:(p+2)%4);
 let x=Math.max(0,Math.min(3,p));
 while(x-c.phase>2)x-=4;
 while(x-c.phase< -2)x+=4;
 c.select(p);near(c.target,x);between(Math.abs(c.target-c.phase),0,2);
});
property('weather-and-tour',96,(r,i)=>{
 const month=i%12,c=new Cycle(Cycle.localSeason(new Date(2024,month,1)),r);
 assert.equal(c.index,[3,3,0,0,0,1,1,1,2,2,2,3][month]);
 c.beginTour();
 for(let k=0;k<=4;k++){c.seekTour(30*k);assert.equal(c.index,Math.min(k,3));}
 for(let j=0;j<160;j++){
  if(r()<.12)c.select(r()*3);
  c.step(r());near(c.weights.reduce((x,y)=>x+y),1);
  for(const v of [...c.weights,c.snow,c.rain,c.fog,c.leaves,c.flakes,c.summer,c.bloom])between(v,0,1);
  between(c.ice,0,.65);
 }
});
property('projection-touch',500,r=>{
 const width=280+r()*2100,height=280+r()*1000,p=new SceneProjection(width,height,r()*960);
 const x=r()*960,y=r()*540,s=p.worldToScreen(x,y),q=p.screenToWorld(s.x,s.y);
 near(q.x,x);near(q.y,y);
 const rect={left:7,top:26,width:500,height:910,right:507};
 for(const turn of [true,false]){
  const a=turn?rect.right-s.y/height*rect.width:rect.left+s.x/width*rect.width;
  const b=rect.top+(turn?s.x/width:s.y/height)*rect.height;
  const hit=SceneProjection.clientPoint(a,b,rect,width,height,turn);near(hit.x,s.x);near(hit.y,s.y);
 }
});
const {PixelRest,PixelPose,SeatedLean,LapVisit}=require('../dist/pixel-rig');
const Debug=require('../dist/local-debug');
property('idle-second-boundary',80,(r,i)=>{
 let rolls=0;const rest=new PixelRest(()=>{rolls++;return .99;});
 const hz=[24,30,60,90,120,144,165,240][i%8];
 for(let j=1;j<=10*hz;j++){
  rest.step(1/hz,true);assert.equal(rolls,Math.floor(j/hz));
 }
 rest.step(.48,true);rest.step(.48,true);rest.step(.05,false);rest.step(.05,true);
 assert.equal(rolls,10);
 for(let j=0,t=.05;j<140;j++){
  const dt=r()*.49;t+=dt;rest.step(dt,true);assert.equal(rolls,10+Math.floor(t));
 }
});
property('idle-probability',256,(r,i)=>{
 const v=[.0521,.05209999999,0,.06][i]??r(),hold=r(),seq=[v,hold,.6];
 const rest=new PixelRest(()=>seq.shift()??1);
 const c=new Debug({rest});c.autoRest=true;
 rest.step(.5,c.restEligible(true));assert(!rest.action);
 rest.step(.5,c.restEligible(true));assert.equal(!!rest.action,v<.0521);
 if(rest.action){
  near(rest.hold,5+10*hold);
  for(let t=0;t<160;t++)rest.step(.01,true);
  assert.equal(rest.phrase,'累了');rest.step(0,false);assert.equal(rest.phrase,'');
  for(let j=0;j<110;j++)rest.step(.01,false);
  assert(!rest.action);
 }
});
const {SeasonGrowth}=require('../dist/season-growth');
const {LyricCompanion,CoupleMoment}=require('../dist/companion');
const Flight=require('../dist/butterflies'),Fish=require('../dist/fish-life'),Cat=require('../dist/cat-life');
const {SceneMusic}=require('../dist/scene-music');
const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function anatomy(p){
 assert(p.ankles[0]!==p.ankles[1]);
 for(const {shoulder,elbow,wrist,palm} of p.arms){
  near(length(shoulder,elbow),17);near(length(elbow,wrist),18);near(length(wrist,palm),6);
 }
 for(const v of [p.head,p.neck,...p.ankles,...p.knees])assert(Number.isFinite(v.x+v.y+v.z));
}
property('rest-seat-lean',1200,r=>{
 const t=r(),p=PixelPose.crouch(t,r(),r());
 anatomy(p);for(const a of p.ankles){near(a.y,-6);near(Math.abs(a.x),6.5);}
 const q=PixelPose.onBench(PixelPose.seated(t,75,r()));
 anatomy(q);assert(q.ankles[0].x<q.ankles[1].x);
 const lean=new SeatedLean();
 for(const on of [true,false]){
  for(let j=0;j<100;j++){
   const old=lean.amount;lean.step(.06+r()*.06,on);
   between(lean.amount,on?old:0,on?1:old);
  }
  assert.equal(lean.amount,+on);
 }
});
property('walk-stop-reverse-seat',100,(r,i)=>{
 const w=new Walk();let token=0;
 for(let n=0;n<30;n++){
  const k=Math.floor(r()*8),dir=k<2?2*k-1:0,dt=1/[24,30,60,90,120,144][i%6];
  if(k===2)w.sitDown();if(k===3)w.standUp();if(k===4)w.walkTo(r()*1100-50);
  if(k===5)w.setAuto(true);
  token++;
  for(let j=0,num=1+r()*70;j<num;j++){
   w.step(dt,dir,token);
   between(w.x,30,930);between(w.heading,-1,1);between(w.sit,0,1);
   if(w.sit>0)near(w.x,w.dock);
   else if(j%5===0)anatomy(PixelPose.walk(w));
  }
 }
});
property('calendar-budget',72,(r,i)=>{
 const b=new Budget(),hz=[30,60,90,120,144,240][i%6];
 let count=0;
 for(let j=0;j<hz*4;j++){
  const t=Math.round(10000*j/hz)/10;
  if(b.paintDue(t))count++;
  assert.equal(b.paintDue(t),false);
  b.record(r()*18,1/hz);between(b.detail,.65,1);
 }
 between(count,4*Math.min(hz,120)-1,4*Math.min(hz,120)+1);
});
property('growth-koi-reframe',24,(r,i)=>{
 const m=new SeasonGrowth(i*941+17,SeasonGrowth.beside(678,230+r()*730));
 assert(m.pads.every(a=>a.x+a.radius<628));
 const s=m.shoal,fish=s.fish;assert.equal(fish.length,3);
 assert.equal(fish.filter(f=>f.color==='gold').length,1);
 for(let n=0;n<300;n++){
  const h=.01+r()*.47,angles=fish.map(f=>f.angle);
  m.step(h,[0,1,0,0]);
  fish.forEach((f,k)=>{between(Math.abs(f.angle-angles[k]),0,.92*h+1e-8);between(f.depth,0,1);});
  for(const p of m.pads)if(p.flowerStage)assert.equal(p.stage,16);
  if(n%8===0){
   const w=200+Math.round(r()*760),left=Math.round((960-w)*r());
   const before=fish.map(f=>f.x-m.patch.x),age=m.ages[1];
   m.framePond(left,w);
   assert(Pan.weights((m.patch.x-left)/w)[1]===1);
   assert.equal(age,m.ages[1]);
   fish.forEach((f,k)=>near(f.x-m.patch.x,before[k]));
   assert(m.pads.filter(v=>v.flower).every(p=>Pan.weights((p.x-left)/w)[1]>.8));
  }
 }
 assert(m.pads.every(p=>p.stage===16&&(!p.flower||p.flowerStage===12)));
});
property('companion-release-cat',300,(r,i)=>{
 const c=new CoupleMoment(r,r,r),v={bench:678,present:true,sunX:598,seated:true};
 const roll=[.349999,.35][i]??r();c.random=()=>roll;c.step(0,v);
 assert.equal(c.tethered.length,roll<.35?8:0);
 if(!c.tethered.length)c.spawnBalloons(v);
 assert.equal(c.tethered.filter(b=>b.heart).length,1);
 const launch=i%2?.0521:.05209999;c.random=()=>launch;
 for(let j=0;j<59;j++)c.step(1/60,v);
 assert.equal(c.tethered.length,8);c.step(1/60,v);
 assert.equal(c.flying.length,i%2?0:1);c.cutByCat(598);c.cutByCat(598);
 assert.equal(c.tethered.length,0);assert.equal(new Set(c.flying).size,8);
 for(let n=0;n<60;n++){
  c.step(.05+r()*.45,v);assert.equal(c.embrace,0);
  for(const b of c.flying){
   const s=c.sample(b);between(s.alpha,0,1);assert(Number.isFinite(s.x+s.y+s.scale));
  }
 }
});
property('fish-cat-thresholds',400,(r,i)=>{
 const roll=[.05201,.0520099,.078,.0779999][i]??r();
 const cat=new Cat(r);cat.random=()=>roll;
 assert.equal(cat.choose({benchOccupied:false})==='jump-up',roll<.05201);
 assert.notEqual(cat.choose({benchOccupied:true}),'jump-up');
 for(const ice of [0,.2]){
  const f=new Fish(r);f.wait=0;f.random=()=>roll;
  f.step(.01,{width:960,left:0,iceAt:()=>ice});
  assert.equal(!!f.active,ice===0&&roll<.078);
 }
});
property('hair-visit',240,(r,i)=>{
 const kind=i%2?'idle':'seated',girl={x:650,y:440,kind,tilt:r()*.17};
 const b=new Flight(r).invite({girl,left:390,width:500,bench:678,quad:0,spring:1},kind,true);
 between(b.hold,10,15);between(b.beats.length,1,3);
 between(Flight.restingSpread(b,0),.95,1);
 for(const e of b.beats)between(e.center,0,b.hold);
});
property('lyric-memory',240,r=>{
 const m=new LyricCompanion(r),last={};
 for(let i=0;i<60;i++){
  const id=['xue','gem','jj','mystery'][Math.floor(4*r())];
  m.accompany(id);
  if(id==='mystery'){assert(!m.enabled);continue;}
  const line=m.pick();assert(m.lines.includes(line));assert.notEqual(line,last[id]);last[id]=line;
 }
});
property('late-audio-callback',80,async r=>{
 const pending=[],fail=[];
 const a={paused:true,play(){this.paused=false;return new Promise((ok,no)=>pending.push([ok,no]));},pause(){this.paused=true;},addEventListener(){}};
 const m=new SceneMusic(a,{src:'spring',onError:e=>fail.push(e)});
 const tasks=[];
 for(let i=0;i<8;i++){m.setSource('s'+i);tasks.push(m.toggle());}
 const on=r()>.5;if(!on)m.stop();
 while(pending.length){
  const k=Math.floor(r()*pending.length),last=k===pending.length-1&&pending.length===8;
  pending.splice(k,1)[0][last||r()<.5?0:1]();
 }
 await Promise.all(tasks);
 assert.equal(m.source,'s7');
 if(!on){assert(!m.playing&&!m.requested&&a.paused);assert.equal(a.currentTime,0);assert.equal(fail.length,0);}
 else assert(fail.length<=1&&m.playing===(fail.length===0));
});
property('lotus-tier-bud',48,(_,i)=>{
 const m=new SeasonGrowth(1337*i);
 const [high,low,bud]=[1,2,3].map(k=>m.pads.find(p=>p.rank===k));
 const y=p=>p.y-p.length;
 assert(y(high)+4<y(bud)&&y(bud)+4<y(low));
 assert.equal(bud.openForm,0);assert(high.openForm>low.openForm&&low.openForm>0);
});
property('cat-pounce',80,(r,i)=>{
 const cat=new Cat(r),flight=new Flight(r);
 cat.x=60+r()*50;cat.cooldown=Infinity;
 const v={spring:1,quad:0,left:510,width:320,bench:678,cat};
 const b=flight.spawn(v,'chase');assert(b);
 let peak=0,airborne=0,rel=0;
 const dt=1/[30,60,120,144][i%4];
 for(let t=0;t<3.2;t+=dt){
  flight.step(dt,v);cat.step(dt,v);
  assert.equal(cat.surface,'ground');between(cat.x,60,110);between(cat.y,-24,0);
  if(cat.y<0){
   airborne++;assert.equal(cat.action,'pounce');
   if(-cat.y>peak){peak=-cat.y;rel=b.x-678-cat.x;}
  }
 }
 assert(airborne*dt>.34&&peak>10&&rel*b.dir>0);
 assert.equal(cat.y,0);near(cat.x,b.finish);
});
property('pet-lap-loop',96,(r,i)=>{
 const rest=new PixelRest(r),sign=i%2?-1:1;
 rest.startPet(sign);
 // A complete pass can now include five genuine breaks of up to 6.8s.
 // Count a gesture only when it actually moves, not when queued at rest.
 const seen=new Set();
 let previous=-1,pauses=0,paused=false;
 for(let j=0;rest.visit.age<83&&rest.visit.cycle<6;j++){
  rest.step(.06+r()*.06,true);
  assert.equal(rest.action,'pet');assert.equal(rest.phrase,'');
  const k=rest.visit;
  between(k.lap,0,1);between(k.stroke,0,1);
  if(j>60){assert.equal(k.lap,1);assert.equal(rest.bend,1);}
  if(k.restLeft>0){
   assert.equal(k.stroke,0);
   if(!paused)pauses++;
   paused=true;
  }else if(k.cycle!==previous&&k.stroke>.5){
   assert.equal(k.cycle,previous+1);
   assert(!seen.has(k.style));seen.add(k.style);
   previous=k.cycle;paused=false;
  }
 }
 assert.equal(seen.size,6);assert.equal(pauses,6);
 for(let j=0;j<110;j++){
  rest.step(.02,false);
  if(rest.visit?.lap>0)assert.equal(rest.bend,1);
 }
 assert(!rest.action&&!rest.visit);
});
const Duet=require('../dist/lap-duet');
property('crossed-legs',300,(r,i)=>{
 const d=i%2?-1:1,v=new LapVisit(d,r),rest=new PixelRest(r);
 let last=0;
 for(let k=0;k<=100;k++){
  const index=Duet.pose(v,k/100);
  between(index,last,15);last=index;
  if(!k)assert.equal(index,0);if(k===100)assert.equal(index,15);
 }
 rest.startPet(d);
 const dt=1/[24,30,60,120][i%4];
 for(let j=0,end=r()*39;j<end;j+=dt)rest.step(dt,true);
 let jumping=rest.visit.lap>0&&rest.visit.lap<1;
 const phase=rest.visit.lap;
 let height=phase;
 for(let j=0;j<2.4/dt&&rest.visit;j++){
  rest.step(dt,false);
  if(!rest.visit)break;
  const cur=rest.visit.lap;
  if(jumping){assert(cur>=height);if(cur===1)jumping=false;}
  else assert(cur<=height);
  if(cur>0)assert.equal(rest.bend,1);
  if(cur===1)assert(Duet.together(Duet.pose(rest.visit,1)));
  height=cur;
 }
 assert(!rest.visit&&!jumping);
});
property('lap-stroke-rest-and-reach',120,(r,i)=>{
 const d=i%2?-1:1,v=new LapVisit(d,r);
 const count=[24,30,60,120][i%4];
 let previous=0,contact=0,pause=0;
 for(let j=0;j<18*count;j++){
  v.step(1/count,false);
  assert(v.lap>=previous);previous=v.lap;
  between(v.offset*d,8-1e-8,LapVisit.spread*224/75+1e-8);
  if(v.lap<1){assert.equal(v.stroke,0);continue;}
  near(v.offset,8*d);
  const phase=v.clock/v.duration;
  if(phase<.13||phase>.84){near(v.stroke,0);pause++;}
  if(phase>.32&&phase<.61){near(v.stroke,1);contact++;}
 }
 assert(contact>count*2&&pause>count*2);
});
run();
