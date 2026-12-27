'use strict';
const W=require('../dist/interaction.js'),assert=require('node:assert/strict');
let cases=0,hidden=0,hover=0,peak=0,jitter=0;
for(const fps of [24,30,48,60,75,90,100,120,144,165,240]) for(const d of [-1,1]) for(const r of [19,13,11,8,6,5.6,4.7,4.53,4.28,4,3.95,3.71,3.2,2,1,.27,.07,0]) for(const auto of [true,false]){
 const w=new W(),dt=1/fps;w.face=d;w.x=w.dock-50*d;
 if(auto)w.setAuto(true);else w.sitDown();
 for(let i=0;i<fps*6&&Math.abs(w.x-w.dock)>r;i++)w.step(dt);
 assert(Math.abs(w.x-w.dock)<=r+.0001&&(r===0?w.sit<.04:!w.sit));
 const start=w.x,heading=w.heading;let high=Math.abs(heading);
 const arrived=w.state==='sitting_down';
 w.setAuto(false);if(!auto||arrived)w.standUp();
 let prev=w.boots.map(b=>b.pos);
 for(let i=0;i<fps*4.5;i++){
  w.step(dt);
  if(w.sit>.04||w.wantSeat)hidden++;
  if(Math.min(...w.boots.map(b=>b.air))>.01)hover++;
  high=Math.max(high,Math.abs(w.heading));
  w.boots.forEach((b,i)=>{peak=Math.max(peak,Math.abs(b.pos-prev[i])*fps/60);prev[i]=b.pos;});
 }
 assert.equal(w.state,'idle','stop ignored near seat '+JSON.stringify({auto,fps,d,r,start}));
 assert(!w.auto && !w.wantSeat && !w.sit && w.onAxis);
 if(r<1)jitter=Math.max(jitter,high-Math.abs(heading));
 w.sitDown();for(let i=0;i<fps*6;i++)w.step(dt);
 assert(w.seated && w.x===w.dock,'manual seating must remain available');
 cases++;
}
console.log({cases,hidden,hover,peak,jitter});
assert.equal(hidden,0);assert.equal(hover,0);assert(peak<1.25);assert(jitter<.11);
