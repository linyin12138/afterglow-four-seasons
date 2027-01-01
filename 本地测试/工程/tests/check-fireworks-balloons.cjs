'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const {CoupleMoment}=require('../dist/companion');
const LakeFireworks=require('../dist/fireworks');

// Only the sprite's integer-pixel storage needs a canvas in Node.
global.ReferenceHeartSprite=vm.runInNewContext(
 fs.readFileSync(require.resolve('../dist/heart-balloon'),'utf8')+'\nReferenceHeartSprite');
global.document={createElement(){
 const data=new Uint8ClampedArray(32*36*4);
 const ctx={
  createImageData:()=>({data:new Uint8ClampedArray(data.length)}),
  getImageData:()=>({data:data.slice()}),
  putImageData:image=>data.set(image.data),
  fillRect(x,y,w,h){
   const rgb=parseInt(this.fillStyle.slice(1),16);
   for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++)
    data.set([rgb>>16,(rgb>>8)&255,rgb&255,255],(row*32+col)*4);
  }
 };
 return {data,getContext:()=>ctx};
}};

const scene={present:true,bench:429};
const fx=new LakeFireworks();
const light=(x,color,z=1,strength=2)=>({x,y:125,z,depth:462*z,radius:158,strength,color});

function createBunch(){
 const fixed=()=>.4;
 const couple=new CoupleMoment(fixed,fixed,fixed);
 couple.spawnBalloons(scene);
 couple.visible=1;
 for(const b of couple.tethered)b.age=3;
 return couple;
}

function draw(couple,dim,lights=[]){
 fx.dim=dim;
 fx.lights=lights;
 const sprites=[],paints=new Set();
 const g={
  save(){},restore(){},translate(){},scale(){},beginPath(){},moveTo(){},quadraticCurveTo(){},
  stroke(){paints.add(this.strokeStyle)},
  fillRect(){paints.add(this.fillStyle)},
  drawImage(image){sprites.push(image.data.slice())}
 };
 couple.draw(g,{ox:0,oy:0,s:1},dim===null?null:fx);
 return {sprites,paints:[...paints]};
}

function mean(pixels,channel,x0=0,x1=32){
 let sum=0,count=0;
 for(let y=0;y<36;y++)for(let x=x0;x<x1;x++){
  const i=(32*y+x)*4;
  if(!pixels[i+3])continue;
  sum+=channel==null?(pixels[i]+pixels[i+1]+pixels[i+2])/3:pixels[i+channel];
  count++;
 }
 return sum/count;
}

test('tied and flying balloons darken with their strings and restore the original sunset',()=>{
 const bunch=createBunch();
 for(const released of [false,true]){
  if(released)bunch.cutByCat(610);
  const day=draw(bunch,null),night=draw(bunch,1);
  assert.equal(night.sprites.length,8);
  night.sprites.forEach((pixels,i)=>{
   const original=day.sprites[i];
   assert(mean(pixels)<.55*mean(original),'balloon '+i+' kept sunset brightness');
   assert(mean(pixels)>24,'lost material detail in the dark');
   for(let k=3;k<pixels.length;k+=4)assert.equal(pixels[k],original[k]);
  });
  assert(!night.paints.includes('#d2baa3'),'string still sunlit');
  assert.deepEqual(draw(bunch,0),day);
  assert.deepEqual(draw(bunch,null),day);
 }
});

test('red and blue explosions illuminate opposite sides with depth falloff and bounded highlights',()=>{
 const bunch=createBunch();
 const left=light(120,[255,15,8]),right=light(840,[8,26,255]);
 const night=draw(bunch,1),both=draw(bunch,1,[left,right]);
 const far=draw(bunch,1,[light(120,left.color,2.6),light(840,right.color,2.6)]);
 const peak=draw(bunch,1,[light(480,[255,255,255],.84,80)]);
 for(let i=0;i<8;i++){
  const on=both.sprites[i],off=night.sprites[i];
  const gain=(channel,x0,x1)=>mean(on,channel,x0,x1)-mean(off,channel,x0,x1);
  assert(gain(0,0,16)>gain(0,16,32)+2,'missing red from the left');
  assert(gain(2,16,32)>gain(2,0,16)+2,'missing blue from the right');
  assert(mean(on)>mean(far.sprites[i])+3);
  assert(peak.sprites[i].every((c,j)=>j%4===3||c<218));
 }
 assert.deepEqual(draw(bunch,1,[right,left]),both);
 assert.deepEqual(draw(bunch,1),night);
});

test('a popped balloon and its trailing ribbon follow the same light change',()=>{
 const bunch=createBunch();
 bunch.cutByCat(610);
 bunch.burst(bunch.flying[0]);
 bunch.flying.length=0;
 const day=draw(bunch,null),night=draw(bunch,1);
 assert(day.paints.length>=3);
 assert(night.paints.every(c=>!day.paints.includes(c)));
 assert.notDeepEqual(draw(bunch,1,[light(510,[255,132,48])]),night);
});

test('a strong right-hand flash on blue latex replaces the baked left sunset highlight',()=>{
 const bunch=createBunch();
 const day=draw(bunch,null).sprites[1];
 const flash=draw(bunch,1,[light(920,[255,100,17],1,4)]).sprites[1];
 const left=(8*32+11)*4,right=(8*32+21)*4;
 assert(day[left]>day[right]+35);
 assert(flash[right]>flash[left]+9,'red glint stayed on the wrong lobe');
});

test('nightfall and return are continuous, including mid-transition reversal',()=>{
 const bunch=createBunch();
 const day=draw(bunch,null);
 let previous=day.sprites;
 for(let frame=1;frame<=120;frame++){
  const dim=1-Math.abs(1-frame/60);
  const current=draw(bunch,dim).sprites;
  current.forEach((sprite,i)=>{
   for(let j=0;j<sprite.length;j++){
    assert(Math.abs(previous[i][j]-sprite[j])<=4,'a jump in ambient light at '+frame);
   }
  });
  previous=current;
 }
 assert.deepEqual(previous,day.sprites);
 const half=draw(bunch,.5);
 draw(bunch,.9);
 assert.deepEqual(draw(bunch,.5),half);
});
