'use strict';
const assert=require('node:assert/strict');
const Walk=require('../dist/interaction'),{PixelPose}=require('../dist/pixel-rig');
let count=0,longest=0,shortest=10,minLead=10,minLean=10,minClear=10,minShift=10,minAsym=10,skid=0,drift=0,hang=0;
for(const hz of [30,60,90,120,144])for(const d of [-1,1])for(const type of ['key','path','tap']){
 const w=new Walk();w.x=394;
 if(type==='path')w.walkTo(394+d*46);
 for(let t=0;t<(type==='path'?4.12:type==='tap'?.21:2.14);t+=1/hz){
  w.step(1/hz,type==='path'?0:d,2);
  if(type==='path'&&w.target===null&&!w.velocity)break;
 }
 let last,x,start=-1,end=-1,lead=0,lean=0,clear=[0,0],min=10,max=-10,asym=0,read=false;
 for(let i=0;i<4*hz;i++){
  w.step(1/hz,0,3);if(w.velocity||w.idleTime<.88)continue;
  x??=w.x;drift=Math.max(drift,Math.abs(w.x-x));
  const p=PixelPose.walk(w),yaw=p.yaw*d,head=p.look*d,shoulder=p.upperYaw*d;
  if(!read&&yaw>.994&&head<.95)read=true;
  if(start===-1&&yaw<.999)start=i;
  if(start>=0&&end===-1&&w.onAxis)end=i;
  if(end!==-1)continue;
  hang=Math.max(hang,Math.min(...p.legs.map(l=>l.above)));
  lead=Math.max(lead,yaw-head);lean=Math.max(lean,yaw-shoulder);
  const pos=p.hip.x*Math.cos(p.yaw*Math.PI/2)+p.hip.z*Math.sin(p.yaw*Math.PI/2);
  min=Math.min(min,pos);max=Math.max(max,pos);
  asym=Math.max(asym,Math.abs((p.legs[0].bearing??p.yaw)-(p.legs[1].bearing??p.yaw)));
  for(let j=0;j<2;j++){
   const b=w.boots[j];
   if(last&&b.lift<.0001&&last[j].lift<.0001)skid=Math.max(skid,Math.abs(last[j].pos-b.pos));
   clear[j]=Math.max(clear[j],b.lift);
  }
  last=w.boots.map(b=>({...b}));
 }
 const elapsed=(end-start)/hz;
 assert(start>0&&end>start&&w.onAxis,'did not finish looking back '+[type,d,hz]);
 longest=Math.max(longest,elapsed);shortest=Math.min(shortest,elapsed);
 minLead=Math.min(minLead,lead);minLean=Math.min(minLean,lean);
 minClear=Math.min(minClear,...clear);minShift=Math.min(minShift,max-min);minAsym=Math.min(minAsym,asym);
 if(read)count++;
}
const result={count,shortest,longest,minLead,minLean,minClear,minShift,minAsym,skid,drift,hang};
console.log(JSON.stringify(result));
assert(longest<.44&&shortest>=.39,'the last step needs time to land, without a slow tail');
assert(count===30&&minLead>.16&&minLean>.07,'head leads shoulders and shoulders lead pelvis');
assert(minClear>1&&minShift>1.7&&minAsym>.24,'two independent steps and a real transfer of support');
assert(hang<.0001&&drift<1e-6&&skid<.07,'ground contact and stable stop');

for(const hz of [30,60,90,120,144])for (const dir of [-1,1]) {
 const w=new Walk();w.x=395;
 for(const [name,sign,limit] of [['start',dir,6.1],['reverse',-dir,5.85],['settle',0,4.97]]){
  let previous=PixelPose.walk(w),peak=0,peakHip=0;
  const key=name==='start'?1:2;
  for(let j=0;j<(name==='settle'?3:2)*hz;j++){
   w.step(1/hz,sign,key);
   const p=PixelPose.walk(w);
   const metric=k=>Math.abs(p[k]-previous[k])*90*hz/60;
   peak=Math.max(peak,metric('look'),metric('upperYaw'));
   peakHip=Math.max(peakHip,metric('yaw'));
   previous=p;
  }
  assert(w.heading===sign,name+' must complete');
  assert(peak<limit&&peakHip<4.95,name+' rushed at '+hz+'Hz '+[peak,peakHip]);
 }
}
