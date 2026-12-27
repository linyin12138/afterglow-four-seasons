'use strict';
// Keep physics, weather masks and hit testing in the original 960 x 540 world.
// Restore the original painting's fine light variation only. One cached plane
// serves single view, the panorama, and all transition frames.
class SceneDetail {
 constructor(url,refresh){
  this.url=url;this.refresh=refresh;this.scale=1;this.revision=0;
  this.enabled=!window.afterglowStandard&&!navigator.connection?.saveData&&!(navigator.deviceMemory>0&&navigator.deviceMemory<4);
  document.body.dataset.quality='standard';
 }
 choose(w,h){
  const pixels=h*Math.min(2,window.devicePixelRatio||1);
  // A compact Windows frame also uses the fine plane. The compositor can
  // then average fine pixels before reducing to a small display rectangle.
  const wanted=this.enabled&&w*540/h<2161&&(window.afterglowDesktop===true||pixels>=(this.wanted?396:470));
  this.wanted=wanted;
  if(wanted&&!this.plane&&!this.pending&&!this.failed)this.load();
  const next=wanted&&this.plane?2:1;
  if(next!==this.scale){this.scale=next;document.body.dataset.quality=next===2?'detail':'standard';}
  return this.scale;
 }
 async load(){
  const token=++this.revision;
  this.pending=true;
  try{
   const master=new Image();master.decoding='async';master.src=this.url;
   await master.decode();
   if(token!==this.revision)return;
   // The build already computed the fine lighting against the 960×540
   // painting. Its transparent pixels leave every seasonal tint intact.
   if(master.naturalWidth!==1920||master.naturalHeight!==1080)throw Error('Detail dimensions');
   // Pin the premultiplied plane on one canvas. Repeated lazy WebP blits
   // otherwise change rounding after the browser switches readback paths.
   const plane=document.createElement('canvas');plane.width=1920;plane.height=1080;
   plane.getContext('2d').drawImage(master,0,0);
   this.plane=SceneSurface.watch(plane);
  }catch{if(token===this.revision)this.failed=true;}
  finally{if(token===this.revision){this.pending=false;if(this.plane&&this.wanted)this.refresh();}}
 }
 retry(){
  if(!this.failed||this.pending||!this.wanted||this.plane)return;
  this.failed=false;this.load();
 }
 restore(){
  this.revision++;this.pending=false;this.plane=null;this.failed=false;
 }
}
window.SceneDetail=SceneDetail;
