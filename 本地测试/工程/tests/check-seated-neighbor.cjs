const assert=require('node:assert/strict'),{SeatedLean,PixelPose}=require('../dist/pixel-rig.js');
const lean=new SeatedLean();for(let i=0;i<120;i++)lean.step(1/30,false);assert.equal(lean.amount,0);
let before=0;for(let i=0;i<180;i++){lean.step(1/30,true);assert(lean.amount>=before);assert(lean.amount-before<=.07,'gradual leaning');before=lean.amount;}assert.equal(lean.amount,1);
const plain=PixelPose.seated(1),near=PixelPose.seated(1,75,lean.amount);assert(near.lean>plain.lean&&near.lean<.21);assert.equal(near.headShift,0);assert.deepEqual(near.hip,plain.hip);assert.deepEqual(near.ankles,plain.ankles);assert.equal(PixelPose.seated(0,75,1).lean,0);
for(let i=0;i<27;i++)lean.step(1/30,false);assert.equal(lean.amount,0,'head returns before standing transition ends');
console.log('Passed: gradual conditional head inclination, stable seat/feet, and prompt recovery for movement or removed companion.');
