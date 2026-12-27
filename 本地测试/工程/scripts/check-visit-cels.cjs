'use strict';
require('./scene-harness.cjs')(async({setup,assert,save})=>{
 const p=await setup(1440,810,2);
 const summary=await p.evaluate(async()=>{
  const atlas=new Image();atlas.src=window.PIXEL_ASSETS?.visit||'assets/lap.webp';await atlas.decode();
  const c=document.createElement('canvas');c.width=224;c.height=256;
  const g=c.getContext('2d',{willReadFrequently:true});
  const frames=[],seated=new Set(),motion=[],size=[];
  let base=null,differences=0;
  const cols=atlas.width/224,total=cols*atlas.height/256;
  for(let i=0;i<total;i++){
   g.clearRect(0,0,224,256);
   g.drawImage(atlas,i%cols*224,Math.floor(i/cols)*256,224,256,0,0,224,256);
   const shoe=g.getImageData(0,221,224,24).data,data=g.getImageData(0,0,224,256).data;
   if(i>=14){
    if(!base)base=shoe;
    if(!shoe.every((v,j)=>v===base[j]))differences++;
   }
   let minY=256,maxY=0,n=0;
   for(let j=3;j<data.length;j+=4)if(data[j]>98){
    const y=Math.floor(j/896);
    minY=Math.min(y,minY);maxY=Math.max(y,maxY);n++;
   }
   size.push({i,minY,maxY,n});frames[i]=data;
  }
  for(let j=0;j<6;j++){
   const ids=[];
   const v=new LapVisit(1,()=>.5);v.lap=1;v.cycle=3;v.style=j;
   for(let i=0;i<=600;i++){
    v.clock=i/600*v.duration;
    const k=LapDuet.pose(v,1);
    if(ids.at(-1)!==k)ids.push(k);seated.add(k);
   }
   motion.push(ids);
  }
  return {differences,frames:size,motion,used:seated.size};
 });
 assert.equal(summary.differences,0,'shoe pixels moved');
 assert(summary.used>=42);assert.equal(summary.frames.length,112);
 for(const {minY,maxY,n,i} of summary.frames){
  assert(n>6200&&Math.abs(maxY-243)<=1);
  if(i>=14)assert(minY>=100&&minY<=114,JSON.stringify({i,minY}));
 }
 for(const ids of summary.motion){
  assert.equal(ids[0],32);assert.equal(ids.at(-1),32);
  assert(new Set(ids).size>=7);
 }
 save('cel-audit',summary);console.log('112 cels, 98 matching foot regions, 6 timelines.');
}).catch(e=>{console.error(e);process.exitCode=1});
