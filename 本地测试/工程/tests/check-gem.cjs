const assert=require('node:assert/strict'),{LyricCompanion}=require('../dist/companion.js');
const expected=['你真的懂 唯一的定理……','爱能克服远距离 多远都要……','缘分让我们相遇乱世以外……','阳光下的泡沫 是彩色的……'];
assert.deepEqual(LyricCompanion.gemLines,expected);
const lyric=new LyricCompanion(()=>0);lyric.setEnabled(true);lyric.step(.5);assert(LyricCompanion.lines.includes(lyric.text));
lyric.setSource('gem');assert.equal(lyric.text,'','changing source clears previous artist phrase');assert.equal(lyric.last,-1);lyric.step(.5);assert(expected.includes(lyric.text));
let last='';for(let i=0;i<30;i++){const next=lyric.pick();assert(expected.includes(next));assert.notEqual(next,last);last=next;}
const all=new Set();for(let i=0;i<4;i++){lyric.last=-1;lyric.random=()=> (i+.1)/4;all.add(lyric.pick());}assert.equal(all.size,4);
lyric.setEnabled(false);assert.equal(lyric.text,'');lyric.setSource('xue');assert.equal(lyric.source,'xue');assert.equal(lyric.lines,LyricCompanion.lines);
console.log('Passed: four supplied GEM fragments, immediate source reset, randomized nonrepeating phrases and retained original lyrics.');
