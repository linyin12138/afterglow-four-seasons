'use strict';
const assert=require('node:assert/strict');
const {PixelRest,PixelPose}=require('../dist/pixel-rig.js');
const project=o=>(o.y+143)*460/(460+o.z)-143;
const dist=(a,b)=>Math.hypot(a.z-b.z,a.y-b.y);
const length=(a,b)=>Math.hypot(a.z-b.z,a.y-b.y,a.x-b.x);
const facing=(p)=>Math.atan2(p.neck.z-p.hip.z,p.hip.y-p.neck.y);
const stand=PixelPose.crouch(0),early=PixelPose.crouch(.12),mid=PixelPose.crouch(.5),low=PixelPose.crouch(1);
assert(stand.neck&&stand.belt,'A single rigid piece cannot show lumbar and neck flexion.');
assert(early.neck.z>8&&early.hip.z<-5&&early.knees[0].z>2,'load feet and hinge forward before most of the descent');
assert(facing(low)>.78&&facing(low)<1.25&&facing(mid)>.6,'chest should incline towards the lake');
assert(low.knees[0].z>mid.knees[0].z+4&&low.hip.z<0,'knees travel forwards, hips move back');
assert(project(stand.knees[0])>project(stand.hip)&&project(low.knees[0])<project(low.hip));
// Measure the projected change, not a shortened spine. Keep room above
// the collar for the same skull, at the same viewer angle, in both poses.
assert(project(stand.hip)-project(stand.neck)>project(low.hip)-project(low.neck)+8);
for(const p of [low,PixelPose.crouch(1,0,1)]){
 const height=143-((143+p.head.y)-p.head.radius)*460/(460+p.head.z);
 const cap=project(p.neck)+height;
 assert(height>60&&height<66&&cap>18&&cap<21);
}
assert(PixelPose.crouch(.5,1).neck.z>mid.neck.z+1,'the return needs its own transfer of weight');
for(const t of [.98,1])for(const load of [0,.4,1]){
 const p=PixelPose.crouch(t,0,load);
 const [left,right]=p.arms;
 assert(left.palm.x>0&&right.palm.x<0&&left.palm.y-right.palm.y>=4);
 for(const [i,a] of p.arms.entries()){
  // Hands wrap across the front of opposite shins, staggered in height.
  // Measure against the nearest point on the inclined, finite shin segment.
  const knee=p.knees[i],k=p.knees[1-i],sy=k.y+6;
  const u=Math.max(0,Math.min(1,((a.palm.y+6)*sy+a.palm.z*k.z)/(sy*sy+k.z*k.z)));
  const gap=Math.hypot(a.palm.x-k.x,a.palm.y+6-u*sy,a.palm.z-u*k.z);
  assert(gap>=7.5&&gap<=8.6&&a.palm.z>u*k.z);
  assert(Math.abs(a.elbow.x)>Math.abs(knee.x)+8&&Math.abs(a.wrist.x)<2);
  assert(Math.hypot(a.elbow.y-knee.y,a.elbow.z-knee.z)<5.2);
 }
}
for(const up of [0,.5,1])for(let k=0;k<=200;k++){
 const p=PixelPose.crouch(k/200,up);
 assert(Math.abs(dist(p.hip,p.belt)-15)<1e-8);
 assert.equal(p.head.radius,9.28);
 assert(Math.abs(dist(p.neck,p.head)-11.72)<1e-7);
 for(const [i,a] of p.arms.entries()){
  assert(Math.abs(length(a.elbow,a.shoulder)-17)<1e-7);
  assert(Math.abs(length(a.elbow,a.wrist)-18)<1e-7);
  assert(Math.abs(length(a.wrist,a.palm)-6)<1e-7);
  assert(Math.abs(dist(p.knees[i],p.hip)-24)<1e-7);
  assert(Math.abs(dist(p.knees[i],p.ankles[i])-22)<1e-7);
 }
 assert(Math.abs(dist(p.belt,{y:(p.arms[0].shoulder.y+p.arms[1].shoulder.y)/2,z:p.arms[1].shoulder.z})-18)<1e-8);
 assert(Math.abs(p.hip.x)+Math.abs(p.neck.x)+Math.abs(p.knees[0].x+p.knees[1].x)<1e-8);
}
// 120 Hz descent and ascent. Do not allow an IK singularity to make
// the arm jump just before the forearms wrap around the knees.
for(const up of [0,1]){
 const frames=up?132:168;
 let prev=PixelPose.crouch(0),vel=[];
 for(let n=1;n<=frames;n++){
  const p=PixelPose.crouch(PixelRest.load(n/frames),up);
  for(const [i,v] of p.arms.entries()){
   const q=prev.arms[i],step=length(q.wrist,v.wrist);
   if(vel[i]!=null)assert(Math.abs(vel[i]-step)<.09);
   vel[i]=step;
  }
  prev=p;
 }
}
// A new movement command must not restart an ascent already underway.
const a=new PixelRest(()=>0),b=new PixelRest(()=>0);
for(const r of [a,b]){r.wait=0;r.step(0,true);for(let k=0;k<681;k++)r.step(.01,true);}
for(let i=0;i<9;i++){
 a.step(.016,true);b.step(.016,false);
 assert.equal(a.bend,b.bend,'movement during automatic ascent should keep its velocity');
}
let longest=0;
for(const at of [.02,.18,.48,.79,1.26,1.44,1.99,3.23,6.37,6.54,6.87,7.16,7.46]){
 const rest=new PixelRest(()=>0);rest.step(0,true);rest.wait=0;rest.step(0,true);
 for(let t=0;t<at;t+=.01)rest.step(Math.min(at-t,.01),true);
 const pose=()=>PixelPose.crouch(rest.bend,rest.rise,rest.settle);
 const before=pose();
 rest.step(0,false);assert.deepEqual(before,pose(),'no switch on input at '+at);
 for(let i=0;i<160&&rest.action;i++){
  const a=pose();rest.step(1/120,false);const b=pose();
  assert(b.bend<=a.bend+1e-9);longest=Math.max(longest,dist(a.neck,b.neck));
 }
 assert.equal(rest.action,null);assert.deepEqual(pose(),stand);
}
assert(longest<2.6,'neck discontinuity on early release '+longest);
console.log('Stable foot loading, forward flexion, closed knees and continuous release at 13 input times. Largest neck step = '+longest.toFixed(2));
