'use strict';
// Daytime refraction leaves space around the whole reed clump. At night
// the open water between individual stalks should still reflect the sky.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {PNG}=require('pngjs');
const Fireworks=require('../dist/fireworks');
const Lake=require('../dist/lake-surface');
const painting=PNG.sync.read(fs.readFileSync(path.join(__dirname,'../dist/assets/dusk-ready.png')));
const fx=new Fireworks();
const surface=Fireworks.surface;
try {
 Fireworks.surface=()=>({
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData(){}
 });
 fx.materials({getContext:()=>({getImageData:()=>painting})});
} finally {Fireworks.surface=surface}
fx.field=new Float32Array(256*48*3);
fx.light=new Uint8ClampedArray(960*472*4);
fx.intensity=fx.dim=1;
const lake={field:Lake.prepare(),strength:new Float32Array(320).fill(.9),gap:new Float32Array(320)};
function render(x,t,colour){
 fx.lights=[{x,y:146,z:1,bank:338,depth:440,radius:196,strength:1.1,color:colour}];
 fx.reflection({lake,s:1,W:960,ox:0,time:t});
}
const value=(x,y,c=0)=>fx.light[4*(y*960+x)+c];
const sites=[[39,452],[237,451],[526,461],[896,449],[937,457]];
for(const [x,y] of sites){
 let gap=0,clear=0;
 for(let sample=0;sample<8;sample++){
  render(x,sample*.44,[255,188,145]);
  for(let i=x-5;i<=x+5;i++){
   gap+=value(i,y);
   clear+=value(i,y-13);
  }
 }
 assert(clear>1500&&gap>.59*clear&&gap<1.33*clear,
  'coarse reed shadow at '+[x,y]+' received '+gap+' vs '+clear);
}
// Same source and row, hand-picked from the original artwork. A narrow
// stem should block the bright return while the gaps remain luminous.
render(44,2,[250,66,12]);
const stem=value(44,459),water=value(37,459);
assert(stem>0&&stem<water*.78,'stem lost its silhouette or all bounce');
assert(value(17,459)>stem&&value(17,459)>value(17,459,2),'unlit reed tip');
render(44,2,[12,66,250]);
assert(value(17,459,2)>value(17,459),'reed tip ignored a blue source');
console.log('Five open channels, stem occlusion and coloured tip lighting passed.');

// Wings painted after the night pass used to remain at daylight exposure.
const Butterflies=require('../dist/butterflies');
function wingExposure(x,show){
 const ctx={save(){},translate(){},rotate(){},scale(){},restore(){},fillRect(){}};
 const butterfly={alpha:1,state:'rest',age:1,pulse:1,phase:0,hue:0,scale:1,x,y:456};
 Butterflies.prototype.draw.call({flock:[butterfly]},ctx,{ox:0,oy:0,s:1,show});
 return ctx.globalAlpha;
}
fx.cloudLight=new Float32Array(81*31*3);
fx.skyBounce=new Float32Array(fx.cloudLight.length);
fx.irradiance();
const day=wingExposure(44),nearby=wingExposure(44,fx),far=wingExposure(900,fx);
fx.lights=[];
const quiet=wingExposure(44,fx);
assert(quiet<day*.6&&nearby>far&&far>quiet,'butterfly ignored the changing bank light');
fx.dim=0;
assert.equal(wingExposure(44,fx),day,'daylight did not return');
