'use strict';
// Replay mixed controls that can arrive before the preceding stride finishes.
const assert = require('node:assert/strict'), path = require('node:path');
const src=process.env.STEP_ROOT||path.resolve(__dirname,'../dist');
const W=require(path.join(src,'interaction.js')), {PixelPose:P}=require(path.join(src,'pixel-rig.js'));
const peak={}, count={ticks:0,commands:0}, detail={};
for(const hz of [60,120])for(const mode of [3,5,7]){
 let seed=17724, cmd, dir, c=0, token=0;
 const random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 const w=new W();
 w.x=mode===3?411:637;
 let prev,old;
 for(let j=0;j<12000;j++){
  if(c<=0){
   count.commands++;
   token++;cmd=Math.floor(random()*mode);
   dir=cmd===0?-1:cmd===1?1:0;
   if(cmd===3)w.walkTo(w.x+(random()-.5)*48);
   if(cmd===4)w.walkTo((random()-.5)*148+w.dock);
   if(cmd===5){if(w.sit>0)w.standUp();else w.sitDown();}
   if(cmd===6)w.setAuto(!w.auto);
   c=Math.ceil((.025+random()**2*1.26)*hz);
  }
  c--;count.ticks++;w.step(1/hz,dir,token);
  const p=P.walk(w);
  if(prev){
   const diff=(key,x)=>{
    const delta=x*hz/60;
    assert(Number.isFinite(delta));
    if(delta>(peak[key]||0)){peak[key]=delta;detail[key]=[hz,mode,j];}
   };
   const v=w.boots.map((b,i)=>Math.abs(prev[i]-b.pos));
   diff('shoe',Math.max(...v));
   diff('hip',Math.abs(p.hip.y-old.hip.y));
   diff('head',Math.abs(p.head.y-old.head.y));
   for(let i=0;i<2;i++){
    diff('hand',Math.abs(p.arms[i].palm.z-old.arms[i].palm.z));
    diff('knee',Math.abs(p.knees[i].z-old.knees[i].z));
   }
   assert(Math.min(...w.boots.map(b=>b.air))<.00001);
   if(w.sit>0)assert.equal(w.x,w.dock);
  }
  prev=w.boots.map(b=>b.pos);old=p;
 }
}
console.log(JSON.stringify({count,peak,detail}));
assert(peak.shoe<2.7&&peak.hand<2.4,'old destination or arm swing popped into view');
assert(peak.hip<.87&&peak.head<.9&&peak.knee<4.1,'dropped a step during a command change');
