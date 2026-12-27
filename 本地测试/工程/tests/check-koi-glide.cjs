'use strict';
const assert=require('node:assert/strict');
const {SeasonGrowth}=require('../dist/season-growth');
const report={frames:0,nearStationary:0,sideways:0,maxYawRate:0,maxDepthRate:0,maxTurnAtRest:0,turns:0,shortest:1000,longest:0,smallestArc:1000,fastest:0,seedCount:0};
const dt=1/30;
for(let seed=1;seed<=24;seed++){
 const m=new SeasonGrowth(9981*seed,seed%2?undefined:{minX:313,maxX:335,spreadX:29});
 const hist=m.shoal.fish.map(f=>({x:f.x,y:f.y,z:f.depth,angle:f.angle,dir:0,mark:0,length:0}));
 report.seedCount++;
 for(let i=0;i<150/dt;i++){
  m.step(dt,[0,1,0,0]);
  for(const f of m.shoal.fish){
   const h=hist[f.id],dx=f.x-h.x,dy=(f.y-h.y)/.705,d=Math.hypot(dx,dy),v=d/dt;
   const rot=Math.abs(Math.atan2(Math.sin(f.angle-h.angle),Math.cos(f.angle-h.angle)))/dt;
   report.frames++;report.maxYawRate=Math.max(report.maxYawRate,rot);
   report.maxDepthRate=Math.max(report.maxDepthRate,Math.abs(h.z-f.depth)/dt);
   report.fastest=Math.max(report.fastest,v);
   if(v<1.5){report.maxTurnAtRest=Math.max(report.maxTurnAtRest,rot);if(rot>.44)report.nearStationary++;}
   if(dx*Math.cos(f.angle)+dy*Math.sin(f.angle)<.4*d)report.sideways++;
   const straight=Math.abs(Math.cos(f.angle))>.65;
   if(straight){
    const sign=Math.sign(Math.cos(f.angle));
    if(sign!==h.dir&&h.dir){
     report.turns++;report.shortest=Math.min(report.shortest,(i-h.mark)*dt);
     report.longest=Math.max(report.longest,(i-h.mark)*dt);
     report.smallestArc=Math.min(report.smallestArc,h.length);
    }
    h.mark=i;h.dir=sign;h.length=0;
   }else h.length+=d;
   h.x=f.x;h.y=f.y;h.z=f.depth;h.angle=f.angle;
  }
 }
}
console.log(JSON.stringify(report));
assert(report.maxYawRate<1.05 && !report.nearStationary,'heading must follow forward motion');
assert.equal(report.sideways,0);
assert(report.turns>260 && report.shortest>1.25 && report.smallestArc>9,'turns take water space and time');
assert(report.longest>report.shortest*1.4 && report.fastest<24);
