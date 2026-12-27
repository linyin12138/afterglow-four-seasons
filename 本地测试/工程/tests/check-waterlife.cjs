'use strict';
const assert=require('node:assert/strict'),Fish=require('../dist/fish-life.js'),{CoupleMoment}=require('../dist/companion.js');
const place={left:400,width:250,iceAt:x=>x>610?.65:0,bench:678,present:true,sunX:598};
let sd=78146;const random=()=>((sd=Math.imul(1664525,sd)+1013904223>>>0)/4294967296);
const model=new Fish(random);let prev,range=new Set();
for(let i=0;i<100;i++){
 assert(model.jump(place,{}));let p=model.active;assert(p.x>400&&p.x<610&&p.x+p.dx<610);assert(p.y>370&&p.y<455);
 if(prev)assert(Math.abs(prev.x-p.x)>22||Math.abs(prev.y-p.y)>13);
 range.add(Math.round(p.x/10));prev=p;
}
assert(range.size>=14);assert(!model.jump({...place,iceAt:()=>.65},{}));
const c=new CoupleMoment(random,random,random);c.lastPresent=true;c.visible=1;c.spawnBalloons(place);c.cutByCat(598);
const at=c.flying[0];at.popAt=3;
for(let i=0;i<180;i++)c.step(1/60,place);
assert.equal(c.bursts.length,1);assert.equal(c.flying.length,7);assert(!c.flying.includes(at));
for(let i=0;i<170;i++)c.step(1/60,place);
assert.equal(c.bursts.length,0);assert(new Set(c.flying.map(b=>b.driftPhase)).size>=5);
for(let i=0;i<200;i++)c.step(.5,place);
assert.equal(c.flying.length+c.bursts.length,0);
console.log('Passed varied fish locations, silent balloon pop and bounded lifetime.');
