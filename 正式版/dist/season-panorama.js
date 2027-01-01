'use strict';
class SeasonReveal {
 constructor(){this.progress=0;this.target=false;this.duration=2.8;}
 set(value){this.target=Boolean(value);}
 step(dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  const p=this.progress+(this.target?1:-1)*Math.min(.5,dt)/this.duration;
  this.progress=p<1e-12?0:p>1-1e-12?1:p;
 }
 get value(){const p=this.progress;return p*p*(3-2*p);}
}
class SceneProjection {
 static follow(walk,width,leftPad=null,summer=0){
  const half=width/2;
  const yaw=walk.turn??walk.face;
  const weight=walk.sit>0?walk.sit*walk.sit*(3-2*walk.sit):0;
  // A little room for the colony on a tall phone, while retaining the
  // resting cat on the opposite edge. Fade the change with the seat pose.
  let seat=walk.bench-22;
  if(weight>0&&leftPad!=null&&summer>0){
   const nudge=Math.max(0,Math.min(15,seat-(leftPad-9+half)));
   seat-=nudge*summer;
  }
  let goal=(walk.x+yaw*12)*(1-weight)+seat*weight;
  if(width<352){
   // Frame the stationary cat on arrival, without chasing it as it walks.
   // Ease into the extra room over the final stretch of the path.
   const u=Math.max(0,Math.min(1,(walk.x-walk.bench+143)/75)),ease=u*u*(3-2*u);
   const breathingRoom=Math.max(18,Math.min(26,width*.079));
   const limit=Math.min(walk.x+width*.274,walk.bench+72+breathingRoom-half);
   goal+=Math.max(0,limit-goal)*ease;
  }
  return Math.max(half,Math.min(960-half,goal));
 }
 static clientPoint(x,y,rect,width,height,rotated=false){return rotated?{x:(y-rect.top)*width/rect.height,y:(rect.right-x)*height/rect.width}:{x:(x-rect.left)*width/rect.width,y:(y-rect.top)*height/rect.height};}
 constructor(width,height,cameraX){this.s=Math.max(height/540,width/960);this.ox=width/2-cameraX*this.s;this.oy=height-540*this.s;this.visibleWidth=Math.min(960,width/this.s);this.left=cameraX-this.visibleWidth/2;}
 worldToScreen(x,y){return {x:this.ox+x*this.s,y:this.oy+y*this.s};}
 screenToWorld(x,y){return {x:(x-this.ox)/this.s,y:(y-this.oy)/this.s};}
}
class SceneSurface {
 static generation=0;
 static watched=new WeakMap();
 static watch(canvas){let meta=this.watched.get(canvas);if(meta){meta.generation=this.generation;return canvas;}meta={generation:this.generation};this.watched.set(canvas,meta);if(canvas.addEventListener){canvas.addEventListener('contextlost',e=>{e.preventDefault();if(meta.generation===this.generation)window.dispatchEvent(new Event('afterglow-surface-lost'));});canvas.addEventListener('contextrestored',()=>{if(meta.generation===this.generation)window.dispatchEvent(new Event('afterglow-surface-restored'));});}return canvas;}
}
// Four seasons are an overlay on the existing camera, never a separate scene.
class SeasonPanorama {
 static featherHalf=Object.freeze([.019018125,.0198804375,.02436525]);
 static weights(x,w=[0,0,0,0]){w[0]=w[1]=w[2]=w[3]=0;for(let i=0;i<3;i++){const half=SeasonPanorama.featherHalf[i],edge=(i+1)/4;if(x<edge-half){w[i]=1;return w;}if(x<=edge+half){const t=Math.max(0,Math.min(1,(x-edge+half)/(half*2))),u=t*t*(3-2*t);w[i]=1-u;w[i+1]=u;return w;}}w[3]=1;return w;}
 constructor(worlds){
  const tints=['rgba(167,182,215,.10)','rgba(233,233,168,.025)','rgba(97,61,28,.10)','rgba(128,162,215,.11)'];worlds.forEach((world,i)=>{world.tint=tints[i];world.compose();});
  this.worlds=worlds;const make=()=>worlds[0].makeCanvas(true);
  this.canvas=worlds[0].makeCanvas(false);this.g=this.canvas.getContext('2d');this.seasonCanvas=make();this.seasonG=this.seasonCanvas.getContext('2d');
  this.scratch=make();this.scratchG=this.scratch.getContext('2d');this.weatherCanvas=make();this.weatherG=this.weatherCanvas.getContext('2d');
  this.benchCanvas=worlds[0].makeCanvas(true,true);this.benchCanvas.width=128;this.benchCanvas.height=64;this.benchG=this.benchCanvas.getContext('2d');this.benchG.imageSmoothingEnabled=false;
  this.winterBench=worlds[0].makeCanvas(true,true);this.winterBench.width=128;this.winterBench.height=64;this.winterBenchG=this.winterBench.getContext('2d');this.winterBenchG.imageSmoothingEnabled=false;
  this.benchMask=worlds[0].makeCanvas(true,true);this.benchMask.width=128;this.benchMask.height=1;
  this.clock={snow:0,ice:0};this.dock=678;this.base=null;this.amount=1;this.lastComposition='';this.lastSeason='';this.viewKey='';
  this.masks=worlds.map(()=>{const c=make();c.height=1;return c;});this.maskContexts=this.masks.map(c=>c.getContext('2d'));
  this.maskPixels=this.maskContexts.map(ctx=>{const im=ctx.createImageData(960,1);im.data.fill(255);return im;});
  this.capCtx=this.benchMask.getContext('2d');this.capPixels=this.capCtx.createImageData(128,1);this.capPixels.data.fill(255);
  this.setView(0,960);this.compose();
 }
 setView(left,width){left=Math.round(left/2)*2;width=Math.round(width);const key=left+':'+width+':'+this.dock;if(key===this.viewKey)return;this.viewKey=key;this.left=left;this.width=width;this.waterEnd=Math.max(0,Math.min(960,left+width*(.75-SeasonPanorama.featherHalf[2])));
  const summer=this.worlds[1];
  if(summer.ecology?.framePond){
   const first=!summer.ecology.framed;
   summer.ecology.framePond(left,width);
   if(first){summer.lastComposition='';summer.compose();}
  }
  // Keep the four render passes inside their visible bands, including feathers.
  this.bands=this.worlds.map((_,i)=>{
   const start=i===0?0:Math.max(0,Math.floor(left+width*(i/4-SeasonPanorama.featherHalf[i-1]))-1);
   const end=i===3?960:Math.min(960,Math.ceil(left+width*((i+1)/4+SeasonPanorama.featherHalf[i]))+1);
   return {x:start,w:end-start};
  });
  const contexts=this.maskContexts,images=this.maskPixels,weights=[0,0,0,0];
  for(let x=0;x<960;x++){SeasonPanorama.weights((x-left)/width,weights);const at=x*4+3;let leftAlpha=255;for(let i=0;i<4;i++){const a=Math.min(leftAlpha,Math.round(weights[i]*255));images[i].data[at]=a;leftAlpha-=a;}}for(let i=0;i<4;i++)contexts[i].putImageData(images[i],0,0);
  const ctx=this.capCtx,im=this.capPixels;
  for(let x=0;x<128;x++){
   const column=this.dock+x-64;
   im.data[4*x+3]=Number.isInteger(column)&&column>=0&&column<960?images[3].data[4*column+3]:
    Math.round(SeasonPanorama.weights((column-left)/width,weights)[3]*255);
  }
  ctx.putImageData(im,0,0);
 }
 sample(x){const weights=SeasonPanorama.weights((x-this.left)/this.width),result={};for(const key of ['snow','ice','rain']){const spatial=this.worlds.reduce((v,w,i)=>v+w.clock[key]*weights[i],0);result[key]=this.base?(this.base.clock[key]*(1-this.amount)+spatial*this.amount):spatial;}return result;}
 mask(i){const q=this.scratchG;q.globalCompositeOperation='destination-in';const {x,w}=this.bands[i];q.drawImage(this.masks[i],x,0,w,1,x,0,w,540);q.globalCompositeOperation='source-over';}
 compose(base=null,amount=1,projection=null){
  if(projection)this.setView(projection.left,projection.visibleWidth);this.base=base;this.amount=amount;
  const seasonKey=this.viewKey+'|'+this.worlds.map(w=>w.lastComposition).join(';');
  if(this.lastSeason!==seasonKey){this.lastSeason=seasonKey;const g=this.seasonG,q=this.scratchG;g.clearRect(0,0,960,540);g.globalCompositeOperation='lighter';for(let i=0;i<4;i++){const {x,w}=this.bands[i];q.clearRect(x,0,w,540);q.drawImage(this.worlds[i].canvas,x,0,w,540,x,0,w,540);if(i===1)this.worlds[i].ecology?.drawPond?.(q);this.mask(i);g.drawImage(this.scratch,x,0,w,540,x,0,w,540);}g.globalCompositeOperation='source-over';}
  const key=seasonKey+'|'+(base?.lastComposition||'')+'|'+amount.toFixed(4);if(this.lastComposition===key)return false;this.lastComposition=key;
  this.g.globalAlpha=1;this.g.clearRect(0,0,960,540);if(base)this.g.drawImage(base.canvas,0,0);this.g.globalAlpha=base?amount:1;this.g.drawImage(this.seasonCanvas,0,0);this.g.globalAlpha=1;return true;
 }
 benchSnow(g,ax,ground,s,sitting,partner=false){
  const key=[this.viewKey,this.amount.toFixed(4),this.base?.clock.snow.toFixed(3),this.worlds[3].clock.snow.toFixed(3),Math.round(sitting*256),this.base?.pressKey,this.worlds[3].pressKey,partner].join('|');
  if(key!==this.lastBenchComposition){
   this.lastBenchComposition=key;
   const b=this.benchG,w=this.winterBenchG,winter=this.worlds[3];
   b.clearRect(0,0,128,64);w.clearRect(0,0,128,64);
   const same=this.base&&this.base.benchThresholds===winter.benchThresholds&&
    this.base.pressKey===winter.pressKey&&this.base.clock.snow===winter.clock.snow;
   if(same){
    // Blend the spatial coverage once, then mask one copy of the snow.
    // Adding two pre-rounded copies caused one-level flicker at contact.
    this.base.benchSnow(b,64,56,1,sitting,partner);
    w.globalAlpha=1-this.amount;w.fillStyle='#fff';w.fillRect(0,0,128,64);
    w.globalAlpha=1;w.drawImage(this.benchMask,0,0,128,64);
    b.globalCompositeOperation='destination-in';b.drawImage(this.winterBench,0,0);
   }else{
    b.globalCompositeOperation='lighter';
    if(this.base){b.globalAlpha=1-this.amount;this.base.benchSnow(b,64,56,1,sitting,partner);}
    winter.benchSnow(w,64,56,1,sitting,partner);
    w.globalCompositeOperation='destination-in';w.drawImage(this.benchMask,0,0,128,64);
    w.globalCompositeOperation='source-over';b.globalAlpha=this.amount;b.drawImage(this.winterBench,0,0);
   }
   b.globalAlpha=1;b.globalCompositeOperation='source-over';
  }
  g.drawImage(this.benchCanvas,ax-64*s,ground-56*s,128*s,64*s);
 }
 drawKoi(g,v){
  if(this.base&&this.amount<1)this.base.drawKoi(g,v,1-this.amount);
  this.worlds[1].drawKoi(g,v,this.amount,this.masks[1]);
 }
 flowerTops(g,v){
  if(this.base&&this.amount<1)this.base.flowerTops(g,v,1-this.amount);
  this.worlds[0].flowerTops(g,v,this.amount,x=>SeasonPanorama.weights((x-this.left)/this.width)[0]);
 }
 weather(g,v){const weatherKey=this.viewKey+'|'+this.amount.toFixed(3)+'|'+Math.round(this.worlds[0].time*120)+'|'+(this.base?.clock.rain||0).toFixed(2);if(!v.show&&weatherKey===this.weatherKey){g.drawImage(this.weatherCanvas,v.ox,v.oy,960*v.s,540*v.s);return;}this.weatherKey=v.show?null:weatherKey;const out=this.weatherG,q=this.scratchG;out.clearRect(0,0,960,540);out.globalCompositeOperation='lighter';
  if(this.base&&this.amount<1){q.clearRect(0,0,960,540);this.base.weather(q,{W:960,H:540,ox:0,oy:0,s:1,show:v.show});out.globalAlpha=1-this.amount;out.drawImage(this.scratch,0,0);}
  out.globalAlpha=this.amount;for(let i=0;i<4;i++){const {x,w}=this.bands?.[i]||{x:0,w:960};q.clearRect(x,0,w,540);this.worlds[i].weather(q,{W:960,H:540,ox:0,oy:0,s:1,show:v.show});this.mask(i);out.drawImage(this.scratch,x,0,w,540,x,0,w,540);}out.globalAlpha=1;out.globalCompositeOperation='source-over';g.drawImage(this.weatherCanvas,v.ox,v.oy,960*v.s,540*v.s);
 }
}
if(typeof module!=='undefined')module.exports={SeasonPanorama,SeasonReveal,SceneProjection};else Object.assign(window,{SeasonPanorama,SeasonReveal,SceneProjection,SceneSurface});
