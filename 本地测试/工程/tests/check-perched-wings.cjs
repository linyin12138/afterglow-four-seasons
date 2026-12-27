'use strict';
const assert=require('node:assert/strict'),Flight=require('../dist/butterflies');
let seed=9913;const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const visits={1:0,2:0,3:0};let min=15,max=0;
for(let n=0;n<360;n++){
 const f=new Flight(rng),kind=n%2?'idle':'seated';
 const v={girl:{x:650,y:443,kind,tilt:kind==='idle'?-.1:n%4?.185:0},left:390,width:500,bench:678,quad:0,spring:1};
 const b=f.invite(v,kind,true);f.flock=[b];const land=b.arrive+b.stop+b.arc;
 assert(b.hold>=10&&b.hold<=15,'hair visit lasts ten to fifteen seconds');
 min=Math.min(min,b.hold);max=Math.max(max,b.hold);
 const spread=Flight.restingSpread(b,0);
 assert(spread>=.96&&spread<=1,'land with both wings open');
 assert.equal(Flight.restingSpread(b,b.hold),spread);
 let count=0,dipped=false,busy=0,atRest=0,prev=null;
 const hz=[30,60,90,120,144][n%5];
 for(let step=0;step/hz<b.hold-1e-5;step++){
  b.age=land+step/hz;f.guide(b,1/hz,v);
  assert.equal(b.state,'hair');assert.equal(b.x,v.girl.x);assert.equal(b.y,v.girl.y);
  const open=Flight.restingSpread(b,b.age-land);assert(open>=.49&&open<=1);
  if(prev!==null)assert(Math.abs(open-prev)*hz<2.9,'sudden change in span');
  prev=open;
  if(step/hz<.6||b.hold-step/hz<.6)assert.equal(open,spread);
  if(open<.79&&!dipped)count++;
  dipped=open<.79;
  if(dipped)busy++;if(open>=.956)atRest++;
 }
 assert([1,2,3].includes(count),'one to three small dips with a full return to open');
 assert(atRest>hz*b.hold*.755&&busy>hz*.24*count);
 visits[count]++;
 b.quiet=true;assert.equal(Flight.restingSpread(b,b.beats[0].center),spread);
 b.age=land+b.hold+.01;f.guide(b,.01,v);assert.equal(b.state,'leave');
}
assert(Object.values(visits).every(n=>n>=84));
console.log({visits,min,max});
