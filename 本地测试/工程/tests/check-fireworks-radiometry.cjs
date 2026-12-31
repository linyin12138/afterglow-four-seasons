'use strict';
// Each receiver must respond to *all* incident directions. Use synthetic
// lights in addition to the choreography: a tiny real shell hid the bug.
const assert=require('node:assert/strict'),FX=require('../dist/fireworks');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.resolve(__dirname,'../dist/lake-surface.js'),'utf8');
const Lake=vm.runInNewContext(source+'\n;LakeSurface',{module:{exports:{}}});
global.LakeSurface=Lake;
const rx=new FX();
rx.light=new Uint8ClampedArray(960*472*4);
rx.field=new Float32Array(256*48*3);
rx.intensity=1;
const lake={field:Lake.prepare(),free:new Float32Array(320*128).fill(1),power:new Float64Array(320*128).fill(.95)};
const view={W:960,H:540,ox:0,oy:0,s:1,lake,time:8.17};
const point=(x,color,scale=1)=>({x,y:123,color,strength:.94*scale,radius:356,depth:462,z:1,bank:338});
const a=point(380,[255,40,0]),b=point(596,[0,35,255]),c=point(480,[15,238,50]);
const draw=(ls,box,src=[])=>{
 rx.x0=box[0];rx.x1=box[1];rx.field.fill(0);rx.light.fill(0);rx.lights=ls;
 for(const args of src)rx.deposit(...args);
 rx.reflection(view);
 return rx.light.slice(344*3840);
};
const diff=(p,q)=>{let total=0,peak=0;for(let i=0;i<p.length;i++){const d=Math.abs(p[i]-q[i]);total+=d;peak=Math.max(peak,d)}return {peak,total}};
const narrow=draw([c],[480,480]),full=draw([c],[0,960]);
const lost=diff(narrow,full);
assert(lost.peak<=1,'the bounds of a glint cut the wider illumination field '+JSON.stringify(lost));
const single=[a,b,c].map(s=>draw([s],[0,960]));
const combined=draw([a,b,c],[0,960]);
assert(diff(combined,draw([c,b,a],[0,960])).peak<=1,'source order affects the colour of the lake');
for(const ch of [0,1,2]){
 let region=0,loss=0;
 for(let y=23;y<109;y++)for(let x=452;x<517;x++){
  const i=y*3840+x*4+ch;region+=combined[i];
  if(combined[i]<Math.max(...single.map(p=>p[i]))-1)loss++;
 }
 assert(region>4100&&loss<5,'a colour disappeared in the overlap');
}
// A bright neighbour must not absorb another colour already reflected
// on the same crest. Inspect the narrow glints, not just the soft light.
for(const colours of [[0,1,2],[2,0,1],[1,2,0]]){
 const k=colours[0];
 const points=colours.map((ch,j)=>[428.51,103.58,...[0,1,2].map(i=>ch===i?2550*(j+1):0)]);
 draw([],[0,960],points.slice(0,1));const base=rx.sheen.slice();
 draw([],[0,960],points);const mixed=rx.sheen.slice();
 let loss=0,hit=0;
 for(let i=k;i<base.length;i+=4){loss=Math.max(loss,Math.abs(base[i]-mixed[i]));hit+=base[i]}
 assert(hit>300&&loss<=1,'wave crest cross-channel loss '+[k,hit,loss]);
 draw([],[0,960],points.reverse());
 assert(diff(mixed,rx.sheen).peak<=1);
}
const p0=draw([a,b,c],[0,960]);
const p1=draw([a,b,c],[0,960],[[466,162,6000,4000,8000],[512,126,1100,7900,3750]]);
assert(diff(p1,p0).peak>3,'fine light went missing');
for(let i=0;i<p1.length;i++)assert(p1[i]+1>=p0[i],'glint removed diffuse light');
for(let y=21;y<103;y++){
 let n=0;
 for(let x=409;x<550;x++)if(!p0[y*3840+x*4+1])n++;
 assert(n<2,'wave normal rejected neighbouring indirect light');
}
rx.lights=[a,b];const pair=rx.sampleLight(488);
assert(pair.left[0]>pair.left[2]*1.22&&pair.right[2]>pair.right[0]*1.22,'opposite lights collapsed to a central light');
rx.lights=[b,a];const rev=rx.sampleLight(488);
for(const side of ['left','right','up'])for(const i of [0,1,2])assert(Math.abs(rev[side][i]-pair[side][i])<1e-6);
// A fractional source position changes the light distribution, never
// the spectral energy or total power arriving in either receiver.
const bins=new FX();bins.intensity=1;
bins.field=new Float32Array(256*48*3);
bins.cloudLight=new Float32Array(81*31*3);
bins.skyBounce=new Float32Array(bins.cloudLight.length);
bins.flux=new Float32Array(81*46*9);
const sum=(field,ch)=>{let x=0;for(let i=ch;i<field.length;i+=3)x+=field[i];return x};
const rand=FX.random(613);
for(let n=0;n<100;n++){
 const x=1+rand()*957,y=2+rand()*335,colour=[rand()*999,rand()*1500,rand()*1240];
 bins.field.fill(0);bins.cloudLight.fill(0);
 bins.deposit(x,y,...colour);
 for(const target of [bins.cloudLight,bins.field])for(let i=0;i<3;i++){
  assert(Math.abs(sum(target,i)-colour[i])<.001,'spectral power changed at '+[x,y]+' channel='+i);
 }
}
bins.cloudLight.fill(0);bins.deposit(385.12,114.75,0,0,3960);
bins.scatterAir();
for(let i=0;i<bins.flux.length;i+=9)assert(!bins.flux[i]&&!bins.flux[i+1],'pure blue lifted red or green');
assert(bins.flux.some((n,i)=>i%9===2&&n>0),'blue never lit a cloud');
const sources=[[428.51,103.58,30132,1920,4201],[482.2,161.7,2371,28400,1523],[510,82,975,1148,26170]];
const glitter=(order,box,at)=>{
 view.time=at;
 draw(order,box,sources);
 return rx.sheen.slice();
};
const h0=glitter([a,b,c],[481,481],9.24);
assert(diff(h0,glitter([c,a,b],[0,960],9.24)).peak<=1,'a secondary light cut off the specular return');
assert(diff(h0,glitter([a,b,c],[0,960],9.240001)).peak<=2,'discontinuous specular return');
assert(diff(h0,glitter([a,b,c],[0,960],9.31)).peak>=10,'glitter frozen');
console.log('Independent left/right light, broad lake footprint, three overlapping colours, crest & diffuse continuity passed.');
