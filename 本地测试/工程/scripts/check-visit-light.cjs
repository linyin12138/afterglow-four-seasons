'use strict';
// Compare exposure at both hand-offs, including the last walking frame.
// Re-run scripts/lap-meter.cjs with the same MOTION_PASS first.
const fs=require('node:fs'), assert=require('node:assert/strict');
const pass=process.env.MOTION_PASS||'final';
const read=n=>JSON.parse(fs.readFileSync('verification/motion/lap-'+n+'-'+pass+'.json'));
const report=read('metrics');
for(const shot of report){
 const {rows}=JSON.parse(fs.readFileSync('verification/motion/lap-'+pass+'-'+shot.width+'.json'));
 const a=rows.findIndex(r=>r.cel===0),z=rows.findLastIndex(r=>r.cel===0);
 const entry=rows.slice(a,rows.findIndex(r=>r.cel===15)+1);
 const seated=rows.filter(r=>r.lap===1&&!r.atRest);
 const max=entries=>Math.max(...entries.map(Math.abs));
 const handoff=max([rows[a].hair-rows[a-1].hair,rows[z].hair-rows[z+1].hair]);
 const outline=Math.max(Math.abs(1-rows[a].area/rows[a-1].area),Math.abs(1-rows[z].area/rows[z+1].area));
 const spread=max(entry.map(r=>r.hair-rows[a-1].hair));
 const change=max(rows.filter(r=>r.cel>=15&&r.cel!==64).map(r=>r.change));
 const sittingHair=seated.reduce((sum,r)=>sum+r.hair,0)/seated.length;
 console.log({width:shot.width,handoff,outline,spread,sittingHair,change,peak:shot.peak});
 assert(a>0&&z>a&&seated.length>0);
 assert(outline<.035,'side profile shrank at hand-off by '+outline);
 assert(handoff<=6&&spread<=11,'hair lightened or blacked out during a hand-off');
 assert(sittingHair>=47&&sittingHair<=67,'lost dark hair detail');
 assert(seated.every(r=>r.rim-r.shadow>74),'low contrast on the crown');
 assert.equal(shot.blank,0);
 assert.deepEqual(shot.entry,Array.from({length:16},(_,i)=>i));
 assert.deepEqual(shot.exit,shot.entry.slice().reverse());
 assert(shot.peak<5 && change<5,'abrupt exposure change');
}
assert.equal(report.length,4);
