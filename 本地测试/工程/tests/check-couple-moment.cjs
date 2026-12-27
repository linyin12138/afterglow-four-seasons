const assert=require('node:assert/strict');
const {CoupleMoment}=require('../dist/companion.js');
assert.equal(typeof CoupleMoment,'function','couple interaction must be available');
const scene={present:true,seated:true,bench:678,sunX:610};
function ready(draw){const c=new CoupleMoment(()=>.5);c.random=()=>draw;c.spawnWait=0;return c;}
const no=ready(.35);no.step(.016,scene);assert.equal(no.tethered.length,0,'35% boundary must not spawn');
const yes=ready(.349999);yes.step(.016,scene);assert.equal(yes.tethered.length,8,'below 35% creates eight tied balloons');assert.equal(yes.tethered.filter(b=>b.heart).length,1,'one heart per bunch');
for(const b of yes.tethered){assert(b.anchorY-b.y<=90,'tied bunch uses moderately shortened strings');assert(b.y>=380,'balloons stay close to the seated couple');}
yes.releaseWait=0;yes.random=()=>.0521;yes.step(.016,scene);assert.equal(yes.flying.length,0,'5.21% boundary must not release');
const before=yes.sample(yes.tethered[0]),ropeBefore=yes.rope(yes.tethered[0]);yes.releaseWait=0;yes.random=()=>.052099;yes.step(.016,scene);assert.equal(yes.flying.length,1);assert.equal(yes.tethered.length,7);
const released=yes.sample(yes.flying[0]);assert(Math.hypot(before.x-released.x,before.y-released.y)<.1,'release cannot teleport');
const ropeAfter=yes.rope(yes.flying[0]);assert(Math.hypot(ropeBefore.x-ropeAfter.x,ropeBefore.y-ropeAfter.y)<.1,'released rope tail cannot jump or shorten instantly');
for(let i=0;i<240;i++)yes.step(.05,scene);
const distant=yes.sample(yes.flying[0]);assert(distant.y<released.y-20,'helium rises');assert(Math.abs(distant.x-released.x)<75&&distant.alpha>.95,'a drifting single stays visible through the first stretch of its journey');assert(distant.scale<released.scale,'perspective recedes');
const randomOne=ready(0);randomOne.step(.01,scene);const last=randomOne.tethered[7],heart=randomOne.tethered.find(b=>b.heart);let draws=[0,.999];randomOne.random=()=>draws.shift()??.5;randomOne.releaseWait=0;randomOne.step(.01,scene);assert.equal(randomOne.flying[0],last,'a high random index can release an ordinary balloon at the back');assert(randomOne.tethered.includes(heart),'heart is not forced to fly');draws=[0,0];randomOne.releaseWait=0;randomOne.step(.01,scene);assert(randomOne.flying.includes(heart),'heart can also be randomly released');
const rare=ready(0);for(let i=0;i<28800;i++){rare.step(.5,scene);assert(rare.tethered.length+rare.flying.length<=8,'four-hour simulation must remain bounded');}assert(rare.spawnEvents<500&&rare.releaseEvents<1500,'probabilities are interval events, not per-frame rolls');
for(let i=0;i<100;i++)yes.step(.05,scene);assert.equal(yes.embrace,0);for(let i=0;i<100;i++)yes.step(.05,{...scene,present:false,seated:false});assert.equal(yes.embrace,0);assert.equal(yes.tethered.length,0,'removed companion releases no anchored ghosts');
const never=ready(0);for(let i=0;i<500;i++)never.step(.1,{...scene,present:false});assert.equal(never.spawnEvents,0);assert.equal(never.embrace,0);
const cat=ready(0);cat.step(.01,scene);const starts=cat.tethered.map(b=>cat.sample(b));cat.cutByCat(610);assert.equal(cat.tethered.length,0);assert.equal(cat.flying.length,8,'cat cuts all remaining strings at once');const dx=[];for(let i=0;i<8;i++){const start=cat.sample(cat.flying[i]);assert(Math.hypot(start.x-starts[i].x,start.y-starts[i].y)<1e-8,'cat release preserves every knot position');}for(let i=0;i<100;i++)cat.step(.1,scene);for(let i=0;i<8;i++){const p=cat.sample(cat.flying[i]);assert(p.y<starts[i].y);dx.push(p.x-starts[i].x);}assert(dx.some(x=>x<-5)&&dx.some(x=>x>5),'cat incident scatters balloons left/right, not one shared path');
console.log('Passed: no hand action, appearance probability and timed release probability, continuous rising free flight, bounded four-hour lifecycle and removal.');
