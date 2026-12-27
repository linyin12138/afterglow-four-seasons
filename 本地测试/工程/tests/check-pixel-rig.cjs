const assert=require('node:assert/strict');const {PixelRest,PixelPose}=require('../dist/pixel-rig.js');let n=0;const rest=new PixelRest(()=>[.01,.5,0][n++]??.5);rest.wait=0;rest.step(.01,true);assert.equal(rest.action,'crouch');for(let i=0;i<30;i++)rest.step(.1,true);assert(rest.bend>.95);rest.step(0,false);const bend=rest.bend;rest.step(.1,false);assert(rest.bend<=bend);for(let i=0;i<20;i++)rest.step(.1,false);assert(!rest.action);
let crouches=0;for(let i=0;i<10000;i++){let j=0;const p=new PixelRest(()=>[(i+.5)/10000,.5,.5][j++]??.5);p.wait=0;p.step(.01,true);if(p.action==='crouch')crouches++;}assert.equal(crouches,521);
const seat=PixelPose.seated(1);assert(seat.hip.y>PixelPose.seated(0).hip.y);assert(seat.knees[0].y<seat.hip.y,'thigh projects forward toward lake');assert(seat.ankles[0].y>seat.knees[0].y);assert(seat.ankles[0].y<-5,'shins alone hang below the seat, no floor-length columns');
const settled=PixelPose.onBench(seat);
assert(Math.abs(settled.sideLean)<.005,'solo seat must align head over the middle of the hips');
assert(settled.neck.z-settled.hip.z>10&&settled.bow>.12,'seated torso relaxes toward the lake');assert(seat.armRest>.8,'arms settle naturally onto lap');assert.equal(seat.torsoScale,1);assert.equal(PixelPose.seated(0).lean,0);
const adult=PixelPose.seated(1,86);assert(Math.abs(adult.hip.y*86/112+25)<.001,'larger companion must stay anchored at same seat height');
for(let i=0;i<=100;i++){const p=PixelPose.crouch(i/100);assert.equal(p.ankles[0].y,-6);assert(Math.abs(p.knees[1].x-p.knees[0].x)<=13);}
console.log('Passed: same-sprite joint poses, closed knees and planted feet, seated thighs/shins, 5.21% per idle second and smooth interruption.');
