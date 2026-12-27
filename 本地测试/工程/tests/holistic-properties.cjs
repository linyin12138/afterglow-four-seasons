'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const original=process.env.CLOCK_REFERENCE;
const moduleAt=name=>require(path.resolve(original||path.join(__dirname,'../dist'),name));
const {SeatedLean,LapVisit,PixelRest}=moduleAt('pixel-rig');
const {CoupleMoment,LyricCompanion}=moduleAt('companion');
const {SeasonGrowth}=moduleAt('season-growth'),Cycle=moduleAt('season-cycle');
const {SeasonPanorama}=moduleAt('season-panorama');
const Flight=moduleAt('butterflies'),Cat=moduleAt('cat-life'),Fish=moduleAt('fish-life');
const seed=Number(process.env.PROP_SEED||20261227);let state=seed;
const rng=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
const failures=[];let checks=0;
const invariant=(name,ok,example)=>{checks++;if(!ok&&!failures.some(f=>f.name===name))failures.push({name,example})};
const fixed=()=>.43,view={present:true,bench:678,sunX:598,ground:501,left:200,width:600,iceAt:()=>0,quad:0,spring:1};
const builds={
 lean:()=>[new SeatedLean(),true],visit:()=>[new LapVisit(1,fixed),false],
 rest:()=>[new PixelRest(fixed),true],couple:()=>[new CoupleMoment(fixed),view],
 lyrics:()=>{const l=new LyricCompanion(fixed);l.accompany('jj');return[l]},
 fish:()=>[new Fish(fixed),view],cat:()=>[new Cat(fixed),{}],butterflies:()=>[new Flight(fixed),view],
 year:()=>[new Cycle(0,fixed)],flora:()=>[new SeasonGrowth(123),[1,0,0,0]],
 shoal:()=>[new SeasonGrowth(135).shoal]
};
for(const [name,create] of Object.entries(builds)){
 for(const dt of [NaN,Infinity,-Infinity,-.5]){
  // The legacy shoal's while(Infinity) cannot terminate. Never run that in this process.
  if(original&&dt===Infinity&&name==='shoal')continue;
  const [model,arg]=create();
  const capture=()=>JSON.stringify(model,(k,v)=>typeof v==='number'&&!Number.isFinite(v)?String(v):v);
  try{const before=capture();model.step(dt,arg);invariant('invalid time '+name,capture()===before,String(dt))}
  catch(e){invariant('invalid time '+name,false,e.message)}
 }
}
// Sample the two representable neighbours of every feather edge and rounding boundary.
const bits=new Float64Array(1),word=new BigUint64Array(bits.buffer);
for(let b=0;b<3;b++)for(let bucket=0;bucket<255;bucket++){
 const half=SeasonPanorama.featherHalf[b],center=(b+1)/4;
 let lo=center-half,hi=center+half;
 for(let n=0;n<54;n++){
  const x=(lo+hi)/2;
  if(SeasonPanorama.weights(x)[b+1]*255<bucket+.5)lo=x;else hi=x;
 }
 bits[0]=lo;word[0]-=2n;
 for(let n=0;n<7;n++,word[0]++){
  const x=bits[0],w=SeasonPanorama.weights(x);let remain=255;
  for(const weight of w)remain-=Math.min(remain,Math.round(weight*255));
  invariant('conserve all alpha',remain===0,{x,remain});
 }
}
// Relabelling the origin by full years may not change the shortest route.
for(let j=0;j<1280;j++){
 const a=new Cycle(j%4,fixed),b=new Cycle(j%4,fixed),target=rng()*3,k=Math.floor(rng()*501)-250;
 a.phase=rng()*4;b.phase=a.phase+k*4;
 a.select(target);b.select(target);
 invariant('year relabelling',Math.abs(b.target-k*4-a.target)<1e-10,{j,target,k});
 const time=rng()*175;a.seekTour(time);b.seekTour(Math.min(time,90));
 invariant('journey holds winter',a.phase===b.phase&&a.phase===Math.min(3,time/30),time);
}
// Exact millisecond partitions, with interruptions. A failed roll must not
// erase the residual fraction, a tap must not carry idle time into the next run.
for(let i=0;i<220;i++){
 let calls=0,ms=0,expected=0;const r=new PixelRest(()=>{calls++;return .91});
 for(let j=0;j<100;j++){
  const active=rng()>.18,t=Math.floor(rng()*501);
  if(active){ms+=t;expected+=Math.floor(ms/1000);ms%=1000}else ms=0;
  r.step(t/1000,active);
  invariant('eligible clock',calls===expected&&!r.action,{i,j,calls,expected});
 }
}
console.log('Lifecycle and composition properties',JSON.stringify({seed,checks,failures}));
assert.deepEqual(failures,[]);
