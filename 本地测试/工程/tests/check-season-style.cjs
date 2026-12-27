const assert=require('node:assert/strict'),SeasonCycle=require('../dist/season-cycle.js'),BenchWalk=require('../dist/interaction.js');
const autumn=new SeasonCycle(2);for(let i=0;i<2000;i++)autumn.step(.01);assert(autumn.rain>.25&&autumn.rain<.5,'autumn must have gentle rain, not summer clear weather');
assert.equal(new BenchWalk().bench,678,'the bench should move a little left, with the seat anchor kept consistent');
autumn.select(1);for(let i=0;i<2500;i++)autumn.step(.01);assert(autumn.rain<.03,'summer must clear after autumn rain');
console.log('Passed: gentle autumn rain, clear summer, consistent left-shifted bench anchor.');
