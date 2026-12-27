'use strict';
// For a step across the line of sight the unloaded ankle clears its
// partner before the new foot bears weight. Score only full pivots.
const path=require('node:path'),assert=require('node:assert/strict');
const W=require(path.resolve(process.env.STEP_ROOT||'dist','interaction.js'));
const result={pairs:0,low:0,floor:0,min:9,peak:0},values=[];
for(const fps of [60,120])for(const d of [1,-1])for(let n=0;n<78;n++){
 const w=new W();w.x=330;
 for(let j=0;j<(1.83+n*.02)*fps;j++)w.step(1/fps,d,1);
 const b=w.boots;
 if(b[0].pos-b[1].pos<9)continue;
 let up=0,mind=99;
 for(let k=0;k<Math.floor(.46*fps);k++){
  w.step(1/fps,-d,2);
  if(!w.pivot)break;
  const dist=Math.abs(b[0].pos-b[1].pos);
  if(dist<mind){mind=dist;up=Math.max(...b.map(s=>s.air));}
  if(b.every(s=>s.air>1e-6))result.floor++;
  result.peak=Math.max(result.peak,...b.map(s=>s.air));
 }
 if(mind<1){
  result.pairs++;
  values.push(up);
  if(up<1.24)result.low++;
  result.min=Math.min(up,result.min);
 }
}
values.sort((a,b)=>a-b);result.median=values[values.length>>1];
console.log(JSON.stringify(result));
assert(result.pairs>60&&result.median>=1.24&&result.peak<3.2&&result.floor===0);
