const assert=require('node:assert/strict');const BenchWalk=require('../dist/interaction.js');
function advance(e,seconds,dir=0,token=0){for(let t=0;t<seconds;t+=.01)e.step(.01,dir,token)}
const a=new BenchWalk();advance(a,6,1,1);assert.equal(a.state,'seated');assert.equal(a.x,a.dock);assert.equal(a.sit,1);advance(a,1,1,1);assert.equal(a.state,'seated','same held approach input must not immediately stand');
const start=a.x;a.step(.01,-1,2);assert.equal(a.state,'standing_up');advance(a,.4,-1,2);assert.equal(a.x,start,'no walking until feet are standing');advance(a,.6,-1,2);assert.equal(a.sit,0);assert(a.x<start);advance(a,1,-1,2);assert.equal(a.state,'walking','moving away must not retrigger sit');
const b=new BenchWalk();b.sitDown();advance(b,6);assert.equal(b.state,'seated');b.walkTo(780);advance(b,.4);assert.equal(b.x,b.dock);advance(b,5);assert(b.x>750);assert.equal(b.sit,0);
const c=new BenchWalk();c.x=c.dock;c.sitDown();advance(c,.3);let p=c.sit;c.step(.01,-1,5);assert.equal(c.state,'standing_up');assert(c.sit<p);advance(c,1,-1,5);assert.equal(c.sit,0);assert(c.x<c.dock);
const d=new BenchWalk();d.setAuto(true);advance(d,7);assert.equal(d.state,'seated');assert.equal(d.auto,false);d.standUp();advance(d,1.1);assert.equal(d.state,'idle');advance(d,1);assert.equal(d.state,'idle','standing up stays standing until another command');d.sitDown();advance(d,1.2);assert.equal(d.state,'seated');
console.log('Passed: automatic seating, input latch, no sliding during rise, leave cooldown, click-to-move, interrupted transition, manual reseat.');

