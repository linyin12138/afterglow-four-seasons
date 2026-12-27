'use strict';
// One simulation and one soundtrack remain in the source page. The external
// window only presents that canvas; its RAF keeps the source alive off-tab.
class FloatingDisplay{
 constructor({canvas,owner=window,overlays=[],getLayout=()=>({width:canvas.width,height:canvas.height}),onChange=()=>{},onBusy=()=>{},onPoint=()=>{},onKey=()=>{},onBlur=()=>{},onError=()=>{}}){Object.assign(this,{canvas,owner,overlays,getLayout,onChange,onBusy,onPoint,onKey,onBlur,onError});this.target=null;this.frameOwner=owner;this.pending=false;this.revision=0;this.disposed=false;owner.addEventListener('pagehide',e=>{this.disposed=!e.persisted;this.close();});owner.addEventListener('pageshow',()=>{this.disposed=false;});}
 get active(){return !!this.videoActive||!!this.target&&!this.target.closed;}
 // Standard video PiP presents only the scene pixels. It has no second
 // simulation, microphone, audio track, navigation, or screen capture.
 async openVideo(ticket){
  const doc=this.owner.document,video=doc.createElement('video');
  video.muted=true;video.playsInline=true;video.disableRemotePlayback=true;
  const stream=this.canvas.captureStream(120);
  this.video=video;video.srcObject=stream;
  const release=()=>{
   if(this.video!==video)return;
   const active=this.videoActive;this.video=null;this.videoActive=false;this.releaseVideo=null;
   video.removeEventListener('leavepictureinpicture',release);
   video.pause();for(const track of stream.getTracks())track.stop();video.srcObject=null;
   if(active){this.onBlur();this.onChange(false,'video');}
  };
  this.releaseVideo=release;
  video.addEventListener('leavepictureinpicture',release);
  try{
   await video.play();
   if(ticket!==this.revision||this.disposed||video!==this.video){release();return;}
   await video.requestPictureInPicture();
   if(ticket!==this.revision||this.disposed||video!==this.video||doc.pictureInPictureElement!==video){
    if(doc.pictureInPictureElement===video)doc.exitPictureInPicture().catch(()=>{});
    release();return;
   }
   this.videoActive=true;this.kind='video';this.onChange(true,this.kind);
  }catch(error){release();throw error;}
 }
 async toggle(interactive=false){
  if(this.active){this.close();return;}if(this.pending||this.disposed)return;this.pending=true;this.onBusy(true);const revision=this.pendingTicket=++this.revision;let opened;
  try{
   if(!interactive&&this.owner.top===this.owner&&this.owner.document?.pictureInPictureEnabled&&this.canvas.captureStream&&this.owner.HTMLVideoElement?.prototype.requestPictureInPicture){await this.openVideo(revision);return;}
   if(this.owner.top===this.owner&&this.owner.documentPictureInPicture?.requestWindow){opened=await this.owner.documentPictureInPicture.requestWindow({width:960,height:540});this.kind='picture-in-picture';}
   else{opened=this.owner.open('about:blank','afterglow-floating','popup=yes,width=960,height=540,resizable=yes,scrollbars=no');this.kind='popup';if(!opened)throw Error('popup-blocked');}
   if(this.disposed||revision!==this.revision||opened.closed){opened?.close();return;}this.attach(opened);this.onChange(true,this.kind);
  }catch{if(!this.disposed&&revision===this.revision)this.onError(interactive?'请允许打开独立窗口':'请允许画中画，或按住 Shift 再点');}
  finally{if(this.pendingTicket===revision){this.pending=false;this.onBusy(false);}}
 }
 attach(w){
  this.target=w;const d=w.document;d.title='余晖 · 悬浮展示';d.documentElement.lang='zh-CN';d.body.replaceChildren();const style=d.createElement('style');style.textContent=[...this.owner.document.querySelectorAll('style')].map(s=>s.textContent).join('\n')+'html,body{width:100%;height:100%;margin:0;overflow:hidden;background:#51415f}canvas{display:block;width:100vw;height:100dvh;image-rendering:pixelated;outline:none;touch-action:none}#floating-overlays{position:absolute;pointer-events:none;transform-origin:0 0}';d.head.append(style);
  this.mirror=d.createElement('canvas');this.mirror.tabIndex=0;this.mirror.setAttribute('aria-label','余晖悬浮展示，可用方向键或点击小路漫步');d.body.append(this.mirror);this.context=this.mirror.getContext('2d',{alpha:false});this.mirror.addEventListener('contextlost',e=>e.preventDefault());this.mirror.addEventListener('contextrestored',()=>{if(this.target===w){this.context=this.mirror.getContext('2d',{alpha:false});this.paint();}});
  this.layer=d.createElement('div');this.layer.id='floating-overlays';this.clones=this.overlays.filter(Boolean).map(source=>{const node=source.cloneNode(true);this.layer.append(node);return{source,node};});d.body.append(this.layer);
  this.mirror.addEventListener('pointerdown',e=>{if(e.defaultPrevented||e.button>0)return;const r=this.fit;if(!r)return;const bounds=this.mirror.getBoundingClientRect(),x=(e.clientX-bounds.left)*this.mirror.width/Math.max(1,bounds.width),y=(e.clientY-bounds.top)*this.mirror.height/Math.max(1,bounds.height);if(x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h){e.preventDefault();this.mirror.focus();this.onPoint((x-r.x)/r.w,(y-r.y)/r.h);}});
  for(const type of ['keydown','keyup'])w.addEventListener(type,e=>{if(type==='keydown'&&(e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey))return;if(['ArrowLeft','ArrowRight','a','A','d','D',' '].includes(e.key)){e.preventDefault();this.onKey(e);}});
  w.addEventListener('blur',()=>this.onBlur());w.addEventListener('resize',()=>this.paint());w.addEventListener('pagehide',()=>this.detach(w),{once:true});this.paint();this.mirror.focus();
 }
 paint(){
  if(!this.active||!this.context||!this.canvas.width||!this.canvas.height)return;const w=this.target,width=Math.max(1,Math.round(w.innerWidth)),height=Math.max(1,Math.round(w.innerHeight));if(this.mirror.width!==width)this.mirror.width=width;if(this.mirror.height!==height)this.mirror.height=height;
  const scale=Math.min(width/this.canvas.width,height/this.canvas.height),rw=this.canvas.width*scale,rh=this.canvas.height*scale,x=(width-rw)/2,y=(height-rh)/2;this.fit={x,y,w:rw,h:rh};const g=this.context;g.imageSmoothingEnabled=false;g.fillStyle='#51415f';g.fillRect(0,0,width,height);g.drawImage(this.canvas,x,y,rw,rh);
  const layout=this.getLayout(),key=[x,y,rw,layout.width,layout.height].join(':');if(this.layerKey!==key){this.layerKey=key;Object.assign(this.layer.style,{left:x+'px',top:y+'px',width:layout.width+'px',height:layout.height+'px',transform:'scale('+rw/Math.max(1,layout.width)+')'});}for(const {source,node}of this.clones){if(node.textContent!==source.textContent)node.textContent=source.textContent;if(node.style.cssText!==source.style.cssText)node.style.cssText=source.style.cssText;}
 }
 requestFrame(callback){
  const w=this.target&&!this.target.closed?this.target:this.owner;this.frameOwner=w;
  this.timerMode=!!(this.videoActive&&w.document?.hidden);
  if(this.timerMode)return w.setTimeout(()=>callback(w.performance.now()),16);
  if(w===this.owner)return w.requestAnimationFrame(callback);
  return w.requestAnimationFrame(ts=>{const offset=w.performance.timeOrigin-this.owner.performance.timeOrigin;callback(Number.isFinite(offset)?ts+offset:this.owner.performance.now());});
 }
 cancelFrame(id){try{if(this.timerMode)this.frameOwner.clearTimeout(id);else this.frameOwner.cancelAnimationFrame(id);}catch{}}
 detach(w){if(this.target!==w)return;this.target=null;this.mirror=null;this.context=null;this.fit=null;this.layer=null;this.layerKey='';this.clones=[];this.onBlur();this.onChange(false,this.kind);}
 close(){this.revision++;if(this.pending){this.pending=false;this.pendingTicket=null;this.onBusy(false);}
  if(this.video){const d=this.owner.document;if(d.pictureInPictureElement===this.video)d.exitPictureInPicture().catch(()=>{});this.releaseVideo();}
  const w=this.target;if(w){this.detach(w);try{w.close();}catch{}}}
}
if(typeof module!=='undefined')module.exports=FloatingDisplay;else window.FloatingDisplay=FloatingDisplay;
