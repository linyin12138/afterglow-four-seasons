'use strict';
const assert=require('node:assert/strict'),path=require('path'),fs=require('fs');
const collect=(base,hz)=>{
 const W=require(path.join(base,'interaction.js')),{PixelPose:P}=require(path.join(base,'pixel-rig.js'));
 const w=new W(),peak={speed:0,hair:0,head:0,hand:0};
 let last=null,previous=null,immediateFlip=false,maxAngle=0,intermediate=0;
 for(let i=0;i<8*hz;i++){
  const t=i/hz;
  const prev=w.heading;
  w.step(1/hz,t<2?1:t<4?-1:t<5?0:t<6?1:0,1+Math.floor(t/2));
  const pose=P.walk?P.walk(w):P.gait(w.phase,w.strength,w.turn,w.turn-w.trail);
  if(P.walk){maxAngle=Math.max(maxAngle,Math.abs(w.heading-prev));if(t>=2&&t<3&&Math.abs(w.heading)<.9)intermediate++;}
  const hand=pose.arms[0].palm;
  if(i===2*hz)immediateFlip=pose.facing===-1&&w.velocity<0;
  const data={speed:Math.abs(w.velocity),hair:pose.locks*75/112,head:pose.head.y*75/112,
   hand:hand.z*75/112};
  if(previous)for(const field of Object.keys(peak))
    peak[field]=Math.max(peak[field],Math.abs(previous[field]-2*last[field]+data[field]));
  previous=last;last=data;
 }
 for(const k of Object.keys(peak))peak[k]=+peak[k].toFixed(4);
 let residual=0,shoeLift=0;
 for(const delta of [-117,-48,-29,-8,-1.1,1,7,54,84]){
  const walk=new W();walk.x=walk.dock+delta;walk.sitDown();
  let pose,previous;
  for(let i=0;i<9*hz&&walk.state!=='sitting_down';i++){
   pose=P.walk?P.walk(walk):P.gait(walk.phase,walk.strength,walk.turn,walk.turn-walk.trail);previous=walk.strength;
   walk.step(1/hz);
  }
  assert.equal(walk.state,'sitting_down');
  residual=Math.max(residual,previous);shoeLift=Math.max(shoeLift,...pose.legs.map(l=>l.lift*75/112));
 }
 return {hz,peak,immediateFlip,maxAngle,intermediate,residual:+residual.toFixed(5),shoeLift:+shoeLift.toFixed(4)};
};
const report=[];
for(const hz of [30,60,90,120,144]){
 const row={current:collect(path.resolve(__dirname,'../dist'),hz)};
 if(process.env.POSE_BASELINE)row.previous=collect(path.resolve(process.env.POSE_BASELINE),hz);
 report.push(row);
 assert(!row.current.immediateFlip&&row.current.intermediate>.37*hz&&row.current.maxAngle<3.41/hz);assert(row.current.residual<.045&&row.current.shoeLift<.26);
}
const dir=path.resolve(__dirname,'../verification/motion-20261220/current');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'transfer.json'),JSON.stringify(report,null,2));
console.log(report[1]);
