const assert=require('node:assert/strict'),{LyricCompanion}=require('../dist/companion.js');
const lines=['那些你很冒险的梦 我陪你去疯','有你爱我 永夜也是永昼……','地球毁灭了以后 我仍爱你爱……','缘分竟然默许你离去……','小酒窝长睫毛 是你最美的记号'];
for(let i=0;i<5;i++){const l=new LyricCompanion(()=>i/5+.01);l.setSource('jj');assert.equal(l.source,'jj');l.setEnabled(true);l.step(.5);assert.equal(l.text,lines[i]);const first=l.text;l.remaining=0;l.step(.5);l.wait=0;l.step(.5);assert.notEqual(l.text,first,'random picks cannot repeat immediately');l.setSource('xue');assert.equal(l.text,'');assert.notDeepEqual(l.lines,lines);}
console.log('Passed: exact five JJ fragments, random access, no immediate repeats and source reset.');
