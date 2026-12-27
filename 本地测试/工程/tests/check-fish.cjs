const assert=require('node:assert/strict'),FishLife=require('../dist/fish-life.js');let count=0;
for(let i=0;i<10000;i++){let n=0;const f=new FishLife(()=>[0,(i+.5)/10000,.5,.5,.5,.5][n++]??.5);f.wait=0;f.step(.01,{left:0,width:960,iceAt:()=>0});if(f.active)count++;}assert.equal(count,780);
const f=new FishLife(()=>0);f.wait=0;f.step(.01,{left:300,width:240,iceAt:()=>1});assert(!f.active);f.wait=0;f.step(.01,{left:300,width:240,iceAt:()=>0});assert(f.active);assert(f.active.x>=300&&f.active.x<=540);for(let i=0;i<30;i++)f.step(.1,{left:300,width:240,iceAt:()=>0});assert(!f.active);assert(f.wait>0);console.log('Passed: 7.8% fish per timed event, bounded life, visible water, no frozen-water jumps.');

const freezing=new FishLife(()=>0);freezing.wait=0;freezing.step(.01,{left:0,width:960,iceAt:()=>0});assert(freezing.active);freezing.step(.1,{left:0,width:960,iceAt:()=>.65});assert(!freezing.active,'actual maximum ice must cancel the jump');
