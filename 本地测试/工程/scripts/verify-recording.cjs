'use strict';
// HTML playback may discard a late frame. Decode the same assets at their
// original timestamps independently, without a wall-clock playback deadline.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const dir=path.resolve(__dirname,'../verification/motion');
const source=process.env.GALLERY_DIR?path.join(process.env.GALLERY_DIR,'工程/verification/motion/current'):path.join(dir,'current');
const json=filename=>JSON.parse(fs.readFileSync(path.join(dir,filename+'.json'),'utf8'));
const tag=process.env.MOTION_PASS||'isolated';
const {reports,errors}=json('play-'+tag);assert.deepEqual(errors,[]);
assert.equal(new Set(reports.map(r=>r.id)).size,15);
const out={total:0,files:[],playbackDrops:0,gaps:[]};
for(const record of reports){
 const {id,total}=record,trace=json('current/'+id);
 const result=execFileSync(process.env.FFMPEG_PATH||'ffmpeg',['-v','error','-xerror','-i',path.join(source,id+'.mp4'),'-map','0:v:0','-fps_mode','passthrough','-f','framecrc','-'],{encoding:'utf8',windowsHide:true});
 assert.match(result,/#tb 0: 1\/60\s/);
 const data=result.split(/\r?\n/).filter(r=>r.startsWith('0,'));
 assert.equal(data.length,trace.total);assert.equal(trace.total,total);
 data.forEach((row,i)=>{
  const [track,dts,pts,duration,size]=row.split(',').map(Number);
  assert.deepEqual([track,dts,pts,duration,size],[0,i,i,1,720*496*3/2],id+' at '+i);
 });
 out.files.push({id,frames:data.length});out.total+=data.length;
 out.playbackDrops+=record.dropped;
 for(const [i,j] of record.gaps||[]){
  const series=trace.all.slice(Math.max(0,i),j+1);
  out.gaps.push({id,i,j,poses:series.map(f=>f.cel),actions:series.map(f=>f.cat)});
 }
}
fs.writeFileSync(path.join(dir,'decoded-'+tag+'.json'),JSON.stringify(out,null,2));
console.log(out.total, 'time stamps verified, player drops',out.playbackDrops,JSON.stringify(out.gaps));
