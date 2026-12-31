'use strict';
const assert=require('node:assert/strict'),FX=require('../dist/fireworks'),S=require('../dist/firework-sound');
let checked=0;
// A carrier's delay and split are both in the shell's local clock.
const probe=new FX();probe.start(2529);
probe.shots=[{...probe.shots[0],at:2.56,stretch:1.36,splits:[
 {x:.1,y:.3,z:.05,delay:.125,split:2}
]}];
const spark=S.plan(probe).find(c=>c.type==='stars');
assert(Math.abs(spark.emitted-5.45)<1e-8,'split must coincide with the slow-motion flash');
// A distant pair can arrive between two near shells. The quieter of two
// simultaneous reports should open more softly without moving either cue.
function opening(levels){
 const fx=new FX();fx.start(2529);
 fx.shots=levels.map(([at,r],i)=>({...fx.shots[0],seed:8731+i,at,r,solo:false,type:'spray',
  start:at-2,up:2,splits:[]}));
 return S.plan(fx).filter(q=>q.type==='break');
}
const single=opening([[3,93]]),pair=opening([[3,93],[3.042,143]]);
assert.equal(single[0].at,pair[0].at);
assert(pair[0].onset<single[0].onset*.80&&pair[1].onset>pair[0].onset,'preserve the dominant report without a double thump');
const hold=new FX();hold.start(2529);hold.jets=[];
hold.shots=[{...hold.shots[0],start:25.1,up:2,at:27.1,splits:[]},
 {...hold.shots[0],start:32,up:2.5,wait:2,at:36.5,solo:false,type:'ring',splits:[]}];
function checkHolds(plan){
 for(const [start,end] of [[28,32],[34.5,36.5]]){
  const audible=plan.filter(c=>c.at<end&&c.at+c.len/c.pitch>start);
  assert(audible.length>0&&audible.every(q=>q.type==='water'),'only the lake from '+start+' to '+end);
 }
 const lift=plan.find(c=>c.type==='rise'&&c.emitted===32);
 assert(lift&&lift.at+lift.len/lift.pitch>34.39,'rise reaches the end of the flight');
 assert(plan.some(c=>c.type==='break'&&c.emitted===36.5&&c.at>36.5),'report follows the delayed flash');
}
checkHolds(S.plan(hold));
for(let seed=0;seed<42;seed++){
 const f=new FX(seed%2);f.start(seed*3571);
 const before=JSON.stringify(f.shots),plan=S.plan(f);
 checkHolds(plan);
 assert.equal(JSON.stringify(f.shots),before,'audio should not change shot, wind, or seed');
 assert.deepEqual(plan,S.plan(f));
 const reports=plan.filter(c=>c.type==='break');
 assert.equal(reports.length,f.shots.length);
 assert(new Set(reports.map(c=>c.offset)).size>=6,'distinct pressure fronts across the display');
 for(let i=1;i<reports.length;i++)if(reports[i].at-reports[i-1].at<1.5)
  assert.notEqual(reports[i].offset,reports[i-1].offset,'successive audible reports use different takes');
 const solos=f.shots.filter(s=>s.solo).map(s=>reports.find(c=>c.emitted===s.at));
 assert.equal(new Set(solos.map(s=>s.offset)).size,solos.length,'a distinct voice for the reprise');
 const rises=plan.filter(c=>c.type==='rise'),tails=plan.filter(c=>c.type==='return');
 assert.equal(rises.length,f.shots.length);
 assert.equal(tails.length,f.shots.length);
 assert.equal(plan.filter(c=>c.type==='bank').length,f.jets.reduce((n,j)=>n+j.n,0));
 const water=plan.filter(c=>c.type==='water');
 assert(water.some(c=>c.pan<-.7)&&water.some(c=>c.pan>.7));
 assert(water.every(c=>c.level<.04));
 for(const sh of f.shots){
  const lift=rises.find(c=>c.emitted===sh.start);
  const main=plan.find(c=>c.type==='break'&&c.emitted===sh.at);
  const tail=tails.find(c=>c.emitted===sh.at);
  assert(lift&&main&&tail);
  assert(Math.abs(main.at-sh.at-S.travel(sh.z,sh.x,(1-sh.y)*.76))<1e-8,'sound travels from the visible break');
  assert.equal(lift.at,sh.start+S.travel(sh.z,sh.x+sh.dx));
  assert.equal(lift.pan,S.direction(sh.x+sh.dx));
  assert.equal(lift.panEnd,main.pan);
  const gap=(sh.wait?sh.start+sh.up:main.at)-(lift.at+lift.len/lift.pitch);
  assert(gap>=0&&gap<.06,'burn must reach the airborne break');
  assert(tail.at>main.at+.12&&tail.at<main.at+.42);
  assert(tail.pan*main.pan<=0&&tail.level<main.level*.25);
  assert(lift.level<main.level*.54);
  const time=lift.at+.55*lift.len/lift.pitch;
  const part=S.remainder(lift,time);
  assert(part&&part.at===time&&part.offset>lift.offset);
  assert(Math.abs(part.pan-(lift.pan*.45+lift.panEnd*.55))<1e-9);
  assert(Math.abs(part.at+part.len/part.pitch-(lift.at+lift.len/lift.pitch))<1e-9);
  assert.equal(S.remainder(lift,main.at),null);
 }
 const first=plan.find(c=>c.type==='break');
 assert(first.at>f.shots[0].at+.39&&first.at<f.shots[0].at+.82);
 assert(plan.some(c=>c.pan<-.3)&&plan.some(c=>c.pan>.3));
 assert(plan.filter(c=>c.type==='stars').length>28);
 for(const [i,c] of plan.entries()){
  const {at,level,emitted,len,pan,frequency,pitch,offset}=c;
  assert(at>=0&&(!i||at>=plan[i-1].at));
  assert(at>emitted+.27&&at<emitted+1.7);
  assert(at+len/pitch<FX.duration+.05,'no cut during decay');
  assert(level>0&&level<1.12&&Math.abs(pan)<.95);
  assert(frequency>200&&frequency<19000);
  assert(offset>=0&&len>0&&offset+len<15.001);
  checked++;
 }
 const pops=plan.filter(c=>c.type==='stars');
 const groups=f.shots.flatMap(s=>FX.stars(s).filter(p=>p.branches).map(p=>{
  const emitted=(p.split+p.delay)*(s.stretch??1)+s.at,x=s.x+p.x*.22,z=s.z*(1-p.z*.116);
  const high=Math.max(.06,(1-s.y)*.76-p.y*.187);
  return {emitted,at:emitted+S.travel(z,x,high),pan:S.direction(x)};
 })).sort((a,b)=>a.at-b.at);
 assert.equal(pops.length,groups.length,'one sounding grain at every split, including the last willow');
 for(const [i,pop] of pops.entries()){
  const q=groups[i];
  assert(Math.abs(pop.emitted-q.emitted)<1e-6&&Math.abs(pop.at-q.at)<1e-6);
  assert(Math.abs(pop.pan-q.pan)<1e-6,'each grain follows its own distance and position');
 }
 const last=f.shots.find(s=>s.last);
 const trail=plan.filter(c=>c.type==='embers'&&c.emitted>last.at);
 assert(trail.length>=2&&trail.some(c=>c.at+c.len/c.pitch>pops.at(-1).at+.56),'a soft falling trail outlives the final pop');
 const finale=pops.filter(c=>c.emitted>last.at),levels=finale.map(c=>c.level);
 assert(Math.max(...levels)>1.85*Math.min(...levels),'last grains have varied attack strengths');
}
for(let z=.9;z<2.1;z+=.01){
 assert(S.travel(z,.3,.2)<S.travel(z+.01,.3,.2));
 assert(Math.abs(S.travel(z,.2,.4)-S.travel(z,.8,.4))<1e-8);
}
assert(S.level(true)/S.level(false)<.2);
console.log(checked,'sound events: ordered, full burns, stereo water, distance, resumed flight, softer returns, paired secondary flashes, clean tail and music priority passed.');
