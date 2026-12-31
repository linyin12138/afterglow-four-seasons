'use strict';
const assert=require('node:assert/strict');
const FX=require('../dist/fireworks');
const Lake=require('../dist/lake-surface');
const failures=[];
function check(name,ok,values){
 console.log(name,JSON.stringify(values));
 if(!ok)failures.push(name);
}
const view={W:1920,s:2,ox:0,oy:0};
const world={clock:{weights:[1,0,0,0]}};
const luma=(r,g,b)=>.28*r+.56*g+.16*b;
function show(at,high=true){
 const fx=new FX();fx.start(2529);fx.step(at,480);
 fx.fine=high;fx.filmScale=high?2:1;fx.intensity=1;
 fx.incident=new Float32Array(320*116*3);
 fx.cloudLight=new Float32Array(81*31*3);fx.field=new Float32Array(256*48*3);
 return fx;
}
// Let the normal show clock drive ascent, bursts and all three receivers.
// Observe their inputs before any canvas work. Both pauses keep the
// background dark while removing direct and reflected firework light.
{
 const fx=show(0),noop=()=>{};
 const g={save:noop,restore:noop,translate:noop,scale:noop,getTransform:()=>({a:1})};
 for(const key of ['prepare','materials','dusk','film','extinction','fuseMist','smoke','illuminate','occlude','metalRain'])fx[key]=noop;
 fx.words=new Uint32Array(1);fx.fine=false;
 let sky=0,lake=0,air=0;
 fx.dot=(x,y,r,g,b)=>{sky+=luma(r,g,b)};
 fx.deposit=(x,y,r,g,b)=>{lake+=luma(r,g,b)};
 fx.halo=(g,x,y,w,h,colour,a)=>{air+=a};
 fx.pondReceiver=()=>{
  for(const light of fx.lights)air+=light.strength;
  fx.lights.length=0;
 };
 const read=t=>{
  sky=lake=air=0;
  assert(!fx.step(t-fx.elapsed,480));
  fx.sky(g,view,world,null);
  if(fx.stopping)assert(Math.abs(fx.dim-fx.mix)<1e-7);
  else assert(fx.dim>.9);
  return [sky,lake,air].map(n=>n*fx.intensity);
 };
 const dark=(start,end)=>{
  let residual=0;
  for(let i=0;i<(end-start)*60;i++)residual=Math.max(residual,...read(start+i/60));
  return Math.max(residual,...read(end-.00001));
 };
 const first=dark(28,32);
 const rising=[32.25,33.25,34.12].map(read);
 const second=dark(34.5,36.5);
 const flash=read(36.5+.12);
 // A user cancelling a fraction of a second before the lift or break
 // must not trigger the next part of the show during the fade-out.
 for(const cut of [31.999,36.499]){
  fx.finish();fx.start(2529);fx.step(cut,480);fx.stop();
  for(const lag of [.025,.12,.37,.63])assert.deepEqual(read(cut+lag),[0,0,0]);
 }
 check('delayed break',rising.every(row=>row.every(n=>n>0))&&first===0&&second===0&&flash.every(n=>n>0),{first,rising,second,flash});
}
// A stop during slow motion must suppress a future split, including its
// reflected light. A split already ignited may complete its fade.
for(const at of [2.56,62.12])for(const offset of [-.01,.01]){
 const fx=show(at),s=fx.shots.find(sh=>sh.at===at),p=s.splits[0],geo=FX.geometry(s,view);
 const splitAt=s.at+(p.delay+p.split)*s.stretch;
 fx.step(splitAt+offset-fx.elapsed,480);
 fx.stop();fx.step(.06-offset,480);
 const age=(fx.elapsed-s.at)/s.stretch,sh={...s,stars:[p],splits:[p]};
 let handoffs=0;
 fx.setPlane(geo);
 fx.children=()=>handoffs++;
 fx.halo=fx.dot=fx.deposit=fx.cinder=fx.metalRain=()=>{};
 fx.source(null,sh,geo,age,FX.gold,FX.gold);
 fx.burst(null,sh,geo,age,FX.gold,FX.gold);
 assert.equal(handoffs,Number(offset>0));
 assert.equal(fx.lights.length,1+handoffs);
}
// Measure energy at the film input, before the camera rolls off highlights.
// Resampling an entire strand every time its length changes causes flashes.
for(const at of [2.56,62.12])for(const high of [true,false]){
 const fx=show(at+1,high),s=fx.shots.find(s=>s.at===at),geo=FX.geometry(s,view);
 assert(s.solo);
 const first=Math.ceil((s.at+1.44*s.stretch)*60),end=Math.floor((s.at+3.44*s.stretch)*60);
 const {r,carry,axisX,axisY,speed,scale,gravity}=geo;
 let energy=0,total=0,jumps=0;
 const deltas=[];
 fx.dot=(x,y,r,g,b)=>{energy+=luma(r,g,b)};
 fx.deposit=()=>{};
 for(const p of s.stars){
  if(!p.fibre)continue;
  const k=p.drag||speed,dz=r*p.z,dx=r*p.x+carry+dz*axisX,dy=r*p.y-3.8*scale+dz*axisY;
  const bend=(fx.wind+p.wobble*6)*scale,weight=gravity*(1+.22*p.wobble);
  let last=0;
  for(let tick=first;tick<=end;tick++){
   const age=(tick/60-s.at)/s.stretch-p.delay;
   energy=0;
   fx.fibre(p,geo,age,1-Math.exp(-age*k),k,dx,dy,dz,bend,weight);
   if(last>0&&energy>300){
    const delta=2*Math.abs(energy-last)/(energy+last);
    deltas.push(delta);total+=energy;
    if(delta>.5)jumps++;
   }
   last=energy;
  }
 }
 deltas.sort((a,b)=>a-b);
 const p99=deltas[Math.floor(deltas.length*.99)];
 check('stable fibres at '+at+' x'+fx.filmScale,deltas.length>29000&&p99<.18&&jumps<8&&total/deltas.length>(high?4700:2350),
  {n:deltas.length,p99,jumps,mean:total/deltas.length});
}
// Repeated star clusters must not flash the entire water field before
// the central flash. Preserve a strong peak after ignition.
for(const cue of [11.85,26.75]){
 const fx=show(0),sh=fx.shots.find(s=>s.cue===cue);
 fx.step(sh.at+.2*sh.stretch,480);
 const geo=FX.geometry(sh,view);
 fx.setPlane(geo);fx.dot=fx.halo=()=>{};
 const [tone,accent]=FX.spectra(sh,world,geo.x);
 const energy=[0,1/(60*sh.stretch),.19].map(t=>{
  fx.field.fill(0);fx.lights.length=0;fx.source(null,sh,geo,t,tone,accent);
  fx.launch(null,sh,geo,t);
  if(t>0)fx.burst(null,sh,geo,t,tone,accent);
  let result=0;
  for(let i=0;i<fx.field.length;i+=3)result+=luma(fx.field[i],fx.field[i+1],fx.field[i+2]);
  return result;
 });
 check('gradual light at '+sh.at,energy[1]<3*energy[0]&&energy[2]>50000,energy);
}
// Keep the emitter stationary. Static ice can receive new light but
// cannot carry a travelling ripple. The lead and open lake must move.
for(const [ice,X,moving] of [[.65,214,false],[.65,610,true],[0,214,true]]){
 const lake=new Lake(),fx=show(4);
 lake.profiles({clock:{ice,wind:.3}});
 fx.light=new Uint8ClampedArray(960*472*4);
 let first,soft,peak=0,delta=0,bounce=0;
 for(let i=0;i<=12;i++){
  fx.field.fill(0);fx.light.fill(0);fx.x0=960;fx.x1=-1;
  fx.deposit(X,160,25000,15000,2500);
  fx.reflection({lake,ox:0,W:960,s:1,time:8.17+i/12});
  first??=fx.sheen.slice();soft??=fx.light.slice();
  for(let x=X-89;x<X+89;x++)for(let y=0;y<256;y++){
   const p=4*(y*960+x),j=4*((344+(y>>1))*960+x);
   peak=Math.max(peak,fx.sheen[p]);
   delta=Math.max(delta,Math.abs(fx.sheen[p]-first[p]));
   bounce=Math.max(bounce,Math.abs(fx.light[j]-soft[j]));
  }
 }
 check('surface '+ice+'/'+X,peak>40&&(moving?delta>20:delta===0&&bounce===0),{peak,delta,bounce});
}
// Follow the luminous carrier and its daughters together. The carrier
// must hand off its old path at the split, without a black frame.
{
 const fx=show(4);let lum=0,water=0,splits=0,bright=0,lost=0,darkWater=0,cut=0;
 fx.dot=(x,y,r,g,b)=>{lum+=luma(r,g,b)*fx.air};
 fx.deposit=(x,y,r,g,b)=>{water+=luma(r,g,b)*fx.air};
 fx.halo=fx.metalRain=fx.pistil=fx.cinder=()=>{};
 let count=0,tailFlash=0,tailTotal=0;
 for(const s of fx.shots){
  s.camera=480;
  const geo=FX.geometry(s,view),[ink,accent]=FX.spectra(s,world,geo.x);
  fx.setPlane(geo);
  const stars=FX.stars(s);
  fx.lights.length=0;
  fx.source(null,{...s,stars},geo,s.life-.001,ink,accent);
  for(const light of fx.lights)cut=Math.max(cut,light.strength);
  if(s.at<15)continue;
  const frame=1/(60*s.stretch);
  for(const [j,p] of stars.entries()){
   if(p.branches){
    const sh={...s,stars:[...Array(j%4).fill({delay:999}),p]};
    const tick=Math.ceil((s.at+(p.delay+p.split)*s.stretch)*60);
    const first=(tick/60-s.at)/s.stretch;
    splits++;
    lum=water=0;fx.burst(null,sh,geo,first-frame,ink,accent);
    const before=lum,reflected=water;
    lum=water=0;fx.burst(null,sh,geo,first,ink,accent);
    if(before>3000){
     bright++;
     if(lum<before*.25)lost++;
     if(water<reflected*.25)darkWater++;
    }
   }else if([15.15,18.87,31.17,38.83,40.30,41.91].includes(s.cue)){
    const sh={...s,stars:[p]};
    let last=0;
    for(let i=Math.ceil((s.at+.4*s.stretch)*60);i<60*(s.at+(p.lifetime+p.delay)*s.stretch);i++){
     lum=0;fx.burst(null,sh,geo,((i+1)/60-s.at)/s.stretch,ink,accent);
     if(last>1500&&lum>1500){
      count++;tailTotal+=lum;
      if(2*Math.abs(lum-last)>.5*(lum+last))tailFlash++;
     }
     last=lum;
    }
   }
  }
 }
 check('split continuity',splits>=300&&bright>=100&&lost===0&&darkWater===0,{splits,bright,lost,darkWater});
 check('emission at expiry',cut<.001,{cut});
 check('slow descending tails',count>145000&&tailFlash===0&&tailTotal/count>14600,{count,tailFlash,mean:tailTotal/count});
}
assert.deepEqual(failures,[]);
