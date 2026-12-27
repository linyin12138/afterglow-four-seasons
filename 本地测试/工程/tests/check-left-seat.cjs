const assert=require('node:assert/strict'),BenchWalk=require('../dist/interaction.js'),RenderBudget=require('../dist/render-budget.js'),{PixelRest}=require('../dist/pixel-rig.js');
const w=new BenchWalk();assert.equal(w.bench,678);assert.equal(w.dock,658);assert.equal(w.futureSeat,698);assert(w.futureSeat-w.dock>=36);
w.sitDown();for(let t=0;t<5;t+=.01)w.step(.01);assert.equal(w.state,'seated');assert.equal(w.x,658);const x=w.x;w.standUp();for(let t=0;t<.85;t+=.01){w.step(.01);assert.equal(w.x,x);}for(let t=0;t<1;t+=.01)w.step(.01);assert.equal(w.state,'idle');
for(const delta of [8,16,16.667]){const p=new RenderBudget();let paints=0;for(let t=0;t<10000;t+=delta)if(p.paintDue(t,30))paints++;assert(paints>=299&&paints<=302,'frame pacing must stay near 30fps on 60/120Hz instead of drifting to 20fps');}
function rng(a){let i=0;return ()=>a[i++]??.5;}
for(const roll of [0,.5,1]){const r=new PixelRest(rng([.01,roll,.1]));r.wait=0;r.step(.01,true);for(let t=0;t<1.4+5+roll*10-.05;t+=.01)r.step(.01,true);assert.equal(r.action,'crouch');assert(r.bend>.99);for(let t=0;t<1.4;t+=.01)r.step(.01,true);assert.equal(r.action,null);}
const r=new PixelRest(rng([.01,.5,.1]));r.wait=0;r.step(.01,true);r.step(.1,true);r.step(.01,false);for(let t=0;t<.4;t+=.01)r.step(.01,false);assert(!r.action,'a barely started action must not delay movement for a full recovery');
console.log('Passed: left seat with reserved right position, no seat sliding, 5/10/15s rest, short interrupted recovery and retained explicit30fps scheduling.');
