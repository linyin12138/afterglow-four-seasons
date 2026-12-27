const assert=require('node:assert/strict'),Cycle=require('../dist/season-cycle.js');
for(const [i,index] of [3,3,0,0,0,1,1,1,2,2,2,3].entries()){
 const date=new Date(2026,i,1,0,0,0), c=new Cycle(Cycle.localSeason(date));
 assert.equal(c.index,index);assert.equal(c.targetIndex,index);assert.equal(c.temperature,[15,28,11,-5][index]);
 assert.equal(c.leaves,Number(index===2));assert.equal(c.snow,Number(index===3));assert.equal(c.ice,index===3?.65:0);
 assert.equal(c.summer,Number(index===1));assert.equal(c.bloom,Number(index===0));
 c.select((index+1)%4);assert.equal(c.index,index);for(let j=0;j<80;j++)c.step(.25);assert.equal(c.index,(index+1)%4);
}
console.log('Calendar: 12 local month boundaries and first-frame weather, including manual overrides, passed.');
