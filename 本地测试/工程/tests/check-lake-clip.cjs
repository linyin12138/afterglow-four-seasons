'use strict';
const assert=require('node:assert/strict');
const Lake=require('../dist/lake-surface.js'),Cycle=require('../dist/season-cycle.js');
global.SeasonPanorama=require('../dist/season-panorama.js').SeasonPanorama;
const palettes=Array.from({length:4},(_,i)=>Uint8ClampedArray.from({length:960*128*4},(_,x)=>((x*7)^((x+3)>>9)^i*37)&255));
const mock=()=>{
 const v=new Lake();v.frame={};v.fieldData={data:new Uint8ClampedArray(960*128*4)};
 v.f={putImageData(frame,x,y,left=0,top=0,width=960){v.uploaded=[left,width];}};return v;
};
const zoom=1.23,worlds=[0,1,2,3].map(s=>({lakePixels:palettes,clock:new Cycle(s),ecology:{model:{revision:s,pads:[]}}}));
const partial=mock(),ctx={drawImage(){}};
let compared=0;
for(const [view,x,span,t] of [[0,0,260,1],[0,300,310,1],[1,481,300,3],[3,575,369,5],[2,701,259,8],[4,160,270,17],[5,491,320,21],[2,0,960,25]]){
 const w=view===4?{base:worlds[0],worlds,viewKey:x+':'+span,left:x,width:span,amount:.85}:view===5?
  {...worlds[1],clock:{...worlds[1].clock,weights:[0,.37,.63,0],ice:0,wind:0,summer:.37}}:worlds[view];
 const full=mock();
 full.draw(ctx,w,null,0,0,1,t,960);
 partial.draw(ctx,w,null,-x*zoom,0,zoom,t,span*zoom);
 const [a,d]=partial.uploaded;
 assert(a<=x&&a+d>=x+span,'the whole viewport is fresh');
 assert(d<=span+36,'off-screen columns should be skipped');
 for(let y=1;y<127;y++){
  const offset=(y*960+x)*4,end=offset+span*4;
  const one=full.fieldData.data,two=partial.fieldData.data;
  for(let k=offset;k<end;k+=4){
   assert.equal(one[k+3],two[k+3]);
   if(one[k+3])for(let channel=0;channel<3;channel++)assert.equal(one[k+channel],two[k+channel]);
   compared++;
  }
 }
}
console.log('Compared '+compared+' projected water pixels at eight camera positions, including frozen water and a season transition.');
