'use strict';
const assert=require('node:assert/strict');
const {SceneProjection}=require('../dist/season-panorama.js'),Walk=require('../dist/interaction.js');
const walk=new Walk();
for(const w of [205,224,249,252,304,390,720,960]){
 for(const face of [-1,1]){
  walk.face=face;
  for(const sit of [0,.5,1]){
   walk.sit=sit;walk.x=sit?walk.dock:610;
   const center=SceneProjection.follow(walk,w),right=center+w/2;
   assert(right>=walk.bench+88,'keep the resting cat and grass beside it visible at '+w);
   assert(walk.x-center+w/2>=w*.21,'retain walking room');
   assert(right<=960&&center>=w/2);
  }
 }
 for(const face of [-1,1]){
  walk.face=face;walk.sit=0;let prev;
  for(let x=30;x<=930;x++){
   walk.x=x;const cur=SceneProjection.follow(walk,w);
   if(prev!==undefined)assert(Math.abs(prev-cur)<3,'smoothly leave bench framing');
   assert(cur>=w/2&&cur<=960-w/2);prev=cur;
  }
 }
}
console.log('Passed: pocket camera, both directions, chair and cat framing, continuous approach.');

