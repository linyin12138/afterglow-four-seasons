const assert=require('node:assert/strict'),{CoupleMoment}=require('../dist/companion.js'),scene={present:true,seated:true,bench:678,sunX:610};
function bunch(){const c=new CoupleMoment(()=>0);c.spawnWait=0;c.step(0,scene);return c;}
const c=bunch();assert(c.tethered.every(b=>b.anchorY-b.y>=36),'shortest strings must be modestly longer');
c.releaseWait=0;c.step(0,scene);const b=c.flying[0];const at=t=>{b.flightAge=t;return c.sample(b);};
const p0=at(0),p1=at(1),p4=at(4),p5=at(5),p12=at(12),p13=at(13);assert(p0.y-p1.y<1,'release starts gently');assert(p4.y-p5.y>(p0.y-p1.y)*2,'rise accelerates after the gentle start');assert(p12.y-p13.y>p4.y-p5.y,'rise continues accelerating instead of immediately settling to uniform speed');assert(at(45).alpha<at(15).alpha,'distance causes gradual fading');
const cats=bunch();cats.cutByCat(610);const lifts=cats.flying.map(x=>{x.flightAge=8;return x.startY-cats.sample(x).y;});assert(Math.max(...lifts)-Math.min(...lifts)>8,'cat releases must have visibly different speed profiles, even with a degenerate RNG');
console.log('Passed: moderate minimum rope length, gentle acceleration, distance fade and varied batch speed.');
