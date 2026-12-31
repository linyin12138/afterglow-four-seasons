'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const FX=require('../dist/fireworks');
const view={W:960,s:1,ox:0,oy:0};
test('low fan tips leave falling grains with reflected light, then clear',()=>{
 const fx=new FX();fx.start(2529);fx.intensity=1;
 fx.halo=fx.smoke=()=>{};
 const jets=fx.jets;
 for(const cue of jets.filter(c=>c.mode==='fan')){
  fx.jets=[cue];let d,e,h;
  fx.dot=(x,y,r,g,b)=>{
   assert(Number.isFinite(x+y+r+g+b)&&y<=cue.bank&&r>=0&&g>=0&&b>=0);
   d+=r;h+=r*y;
  };
  fx.deposit=(x,y,r)=>{e+=r};
  const at=t=>{
   fx.elapsed=cue.start+t;d=e=h=0;fx.lights.length=0;
   fx.fans(null,view,{});
   return {d,e,y:h/(d||1)};
  };
  const before=at(2),after=at(2.2);
  assert(before.d>80&&before.e>10,'missing falling sparks '+JSON.stringify(before));
  assert(after.d>0&&after.d<before.d&&after.y>before.y,'grains should fall while cooling '+JSON.stringify([before,after]));
  assert.equal(at(3.3).d,0);assert.deepEqual(at(2),before);
  fx.stopping=true;fx.stopTime=cue.start-.01;assert.equal(at(2).d,0);fx.stopping=false;
 }
});
test('each side of a smoke bank picks up its own light and respects depth',()=>{
 const fx=new FX();fx.range=1;
 fx.lights=[{x:380,y:141,z:1,strength:2,color:[255,7,18],radius:201},
            {x:580,y:141,z:1,strength:2,color:[0,193,255],radius:201}];
 const read=x=>fx.smokeLight(x,141,1.24,FX.gold);
 const left=read(400),right=read(560);
 assert(left.r>1.8*left.b&&right.b>1.8*right.r);
 fx.lights.reverse();assert.deepEqual(left,read(400));
 fx.range=2.2;assert(read(400).r<left.r*.8);
});
