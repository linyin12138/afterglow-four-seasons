'use strict';
const assert=require('node:assert/strict'),{SeasonGrowth}=require('../dist/season-growth');
let paths=0,changes=0,marks=0,peak=0,near=0,deep=0;
for(let seed=1;seed<=24;seed++){
 const m=new SeasonGrowth(171*seed,seed%2?undefined:{minX:313,maxX:335,spreadX:31});
 assert(m.shoal&&m.shoal.fish.length===3,'a trio belongs to each summer stand');
 const {fish}=m.shoal,patch=m.patch;
 assert.deepEqual(fish.map(f=>f.color).sort(),['gold','red','red']);
 const original=JSON.stringify(fish);m.step(42,[1,0,0,0]);assert.equal(JSON.stringify(fish),original);
 m.step(1,[0,1,0,0],1,.65);assert.equal(JSON.stringify(fish),original);
 const track=fish.map(f=>({x:f.x,y:f.y,d:f.depth,z:0,lo:1,hi:0,left:1500,right:0,under:0,speeds:new Set()}));
 for(let i=0;i<150*30;i++){
  m.step(1/30,[0,1,0,0]);
  for(const [j,f] of fish.entries()){
   const s=track[j];const speed=Math.hypot(f.x-s.x,f.y-s.y)*30;
   peak=Math.max(peak,speed);
   assert(Number.isFinite(f.x+f.y+f.depth+f.angle+f.swing));
   assert(Math.abs(f.x-patch.x)<=65&&Math.abs(f.y-patch.y)<=24&&f.y<465&&f.y>388,'out of the lily patch');
   assert(Math.abs(s.d-f.depth)<.018,'teleported to another depth');
   s.speeds.add(speed|0);
   s.x=f.x;s.y=f.y;s.d=f.depth;s.left=Math.min(f.x,s.left);s.right=Math.max(f.x,s.right);
   s.lo=Math.min(f.depth,s.lo);s.hi=Math.max(f.depth,s.hi);
   if(m.pads.some(p=>p.stage>9&&((f.x-p.x)/p.radius)**2+((f.y-p.y+p.lift)/(.28*p.radius))**2<.68))s.under++;
   if(f.depth<.21)near++;
   if(f.depth>.75)deep++;
   changes++;
  }
 }
 for(const s of track){
  assert(s.speeds.size>5);
  assert(s.right-s.left>45);
  assert(s.lo<.22&&s.hi>.73);
  assert(s.under>5,'needs real hiding beneath pads');
  paths++;marks+=s.under;
 }
}
console.log({paths,changes,marks,peak,near,deep});assert(peak<24);

// Fish on intersecting paths should use different depths. Also track
// the continuity of the curve that joins the tail to the spine.
{
 let near=0,nearSame=0,frames=0,tail=0;
 for(let i=1;i<=30;i++){
  const m=new SeasonGrowth(i*82230);
  for(let j=0;j<50*60;j++){
   const b=m.shoal.fish.map(f=>f.bend);
   m.step(.02,[0,1,0,0]);
   frames++;
   const fish=m.shoal.fish;
   for(const f of fish){
    tail=Math.max(tail,Math.abs(b[f.id]-f.bend));
    for(const h of fish){
     if(h.id<=f.id||Math.hypot(f.x-h.x,(f.y-h.y)*1.7)>=7)continue;
     near++;
     if(Math.abs(f.depth-h.depth)<.13)nearSame++;
    }
   }
  }
 }
 console.log({frames,near,nearSame,tail});
 assert(tail<.18,'tail bend must be continuous');
 assert(nearSame<near*.15,'fish sharing a spot should pass at different depths');
}
