'use strict';
// Run both projection paths with identical timestamps, seeded shells and masks.
// Capture canvas calls too. A light must not illuminate a plume drawn earlier.
const assert=require('node:assert/strict');
const FX=require('../dist/fireworks.js');
const view={W:960,H:540,ox:0,oy:0,s:1};
const world={clock:{weights:[0,0,0,1]}};
function trace(fx,log){
 fx.halo=(_,x,y,w,h,c,a,k)=>{if(a>=.001)log.push([0,fx.range,fx.air,x,y,w,h,c,a,k])};
 fx.smoke=(_,x,y,r,t,life,spin,c,level,sh,geo)=>{
  if(t>=.07&&t<life)log.push([1,fx.range,fx.air,fx.lights.length,x,y,r,t,life,spin,c,level,fx.shots.indexOf(sh),geo]);
 };
 fx.fuseMist=(_,sh,geo,t)=>log.push([2,fx.range,fx.air,fx.lights.length,fx.shots.indexOf(sh),geo,t]);
}
function verify(scale){
 const seed=2529,sites=960*344*scale*scale;
 const skyline=new Float32Array(960).fill(296),canopy=new Float32Array(960).fill(321);
 const coverage=new Uint8Array(sites);
 coverage.fill(1,960*scale*scale*301);
 let packet,returned=null;
 global.self={postMessage:(value,transfer)=>{packet=structuredClone(value,{transfer})}};
 FX.projectionWorker();
 const send=data=>self.onmessage({data});
 send({setup:{seed,reduced:false,scale,coverage,skyline,canopy}});
 for(const at of [56.125,57.625,59.75,60.5]){
  const fx=new FX(false);fx.start(seed);fx.step(at,480);
  const words=new Uint32Array(960*344).fill(0xff000000);
  const high=new Uint32Array(scale===2?sites:0).fill(0xff000000);
  Object.assign(fx,{skyline,canopy,coverage,filmScale:scale,filmWidth:960*scale,fine:scale===2,
   words,negative32:scale===2?high:words,exposed:{},intensity:1,x0:960,x1:-1,
   radiance:new Float32Array(3*sites),workList:new Uint32Array(sites/32),
   cloudLight:new Float32Array(81*31*3),skyBounce:new Float32Array(81*31*3),
   opticalDepth:new Float32Array(160*58*3),field:new Float32Array(256*48*3),incident:new Float32Array(320*116*3)});
  const active=fx.activeShells(at,view,world);
  const items=active.map(({sh,geo,age,ink,accent})=>[fx.shots.indexOf(sh),geo,age,ink,accent]);
  const commands=[];trace(fx,commands);
  fx.project(null,view,world,active);fx.irradiance();fx.expose(0,960,0);
  send({at,items,view,intensity:1,cameras:fx.jets.map(c=>c.camera??480),buffers:returned});
  returned=packet.buffers;
  assert.deepEqual(packet.commands,commands);
  for(const prop of ['lights','exposed','x0','x1','glareLoad','nearSmoke'])assert.deepEqual(packet[prop],fx[prop],prop);
  const arrays=[words,high,fx.field,fx.incident,fx.flux,fx.opticalDepth];
  const target=[...returned,packet.opticalDepth];
  for(let i=0;i<target.length;i++)assert(Buffer.from(target[i].buffer).equals(Buffer.from(arrays[i].buffer)),
    'projection mismatch at '+at+'s, scale '+scale+', buffer '+i);
  const replay=[];fx.lights.length=0;trace(fx,replay);
  fx.loadFrame(packet);fx.applyFrame(null,packet);
  assert.deepEqual(replay,commands);
  assert.deepEqual(fx.lights,packet.lights);
 }
 delete global.self;
}
verify(1);verify(2);
console.log('Volley projection, smoke order and lighting match at both film scales.');
