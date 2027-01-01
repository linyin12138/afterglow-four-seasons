'use strict';
// Small, finite journeys in world space. Camera pans do not pull insects
// along with the viewport. The rail is a fixed landing site, not a waypoint.
class ButterflyLife{
 static hues=[['#ffe7ab','#d59a65'],['#f2e5d9','#b29ab3'],['#ffe0c1','#cb887b']];
 static perchProbability=.025;
 static ease(n){return n<0?0:n>1?1:n*n*(3-2*n);}
 static chaseProbability=.065;
 static springAt(view,x){
  return view.spring*(1-view.quad)+view.quad*(1-ButterflyLife.ease(((x-view.left)/view.width-.216)/.069));
 }
 constructor(random=Math.random){
  this.random=random;this.flock=[];this.next=1.8;this.trips=0;this.perches=0;
  this.visitors=[];this.flowerIn=2.7;this.colour=0;
  this.posture='';this.visitIn=Infinity;this.visits=0;this.chases=0;
 }
 // The shoulder and head are projected by the character rig. A resting
 // butterfly inherits the exact anchor until the girl leaves that pose.
 invite(view,kind,manual){
  const r=this.random,girl=view.girl,cat=view.cat,rail=540*.928-35.7;
  const chase=kind==='chase',seated=kind==='seated',orbit=kind==='orbit';
  if(this.flock.length>=5||(!chase&&!girl))return null;
  if(!orbit&&this.flock.some(b=>b.kind&&b.state!=='leave'&&(chase===(b.kind==='chase'))))return null;
  if(chase&&(!cat||cat.petting||cat.surface!=='ground'||cat.state!=='rest'||cat.pending))return null;
  const x=chase?view.bench+cat.x:seated?view.bench-43:girl.x;
  const padding=chase?-10:2;
  if(x<view.left+padding||x>view.left+view.width-padding)return null;
  if(!manual&&ButterflyLife.springAt(view,x)<.54)return null;
  let dir=r()>.5?1:-1;
  if(x-view.left<65)dir=1;else if(view.left+view.width-x<65)dir=-1;
  if(chase){
   // Leave room for the nose and the lead of the butterfly in portrait.
   const right=Math.min(110,view.left+view.width-view.bench-18);
   const left=Math.max(60,view.left-view.bench+18);
   dir=(right-cat.x>cat.x-left)?1:-1;
   if((dir===1?right-cat.x:cat.x-left)<9)return null;
  }
  const arrive=seated?3.05+1.05*r():chase?1.35:orbit?4.45:4.75;
  const stop=seated?1.88+1.08*r():0,arc=seated?2.1+.67*r():0;
  const b={kind,manual,age:0,state:'approach',phase:r()*6.283,hue:seated?0:1,pulse:5.4+r()*1.1,
   arrive,stop,arc,hold:orbit?0:chase?5.6+r()*8.1:10+5*r(),scale:seated?1.92:orbit?1:chase?1.14:1.37,alpha:0,
   dir,x:x+(chase?-dir*25:dir*(42+21*r())),y:chase?460:seated?497:girl.y+39+24*r(),
   landX:x,landY:chase?484:rail,exit:6+r()*3};
  if(seated||kind==='idle'){
   // Plan the complete visit only once. The wings are spread on arrival
   // and again before departure. Brief dips are separated by long rests.
   const n=1+Math.min(2,Math.floor(b.phase*3/6.283));
   b.span=.978+.019*(.5+.5*Math.cos(b.phase));
   b.beats=Array.from({length:n},(_,i)=>{
    const seed=b.phase*5.3+4.401*i+b.pulse*3.1;
    return {center:b.hold*((i+.5+.156*Math.sin(seed))/n),
     length:.72+.154*(.5+.5*Math.sin(seed*1.77)),amount:.377+.041*Math.cos(seed*.937)};
   });
  }
  b.startX=b.x;b.startY=b.y;b.base=b.scale;
  if(chase){
   this.chases++;b.catX=cat.x;
   const lo=Math.max(60,view.left-view.bench+18),hi=Math.min(110,view.left+view.width-view.bench-18);
   b.finish=Math.max(lo,Math.min(hi,cat.x+dir*(24+10*r())));
  }
  else if(!orbit){this.visits++;this.posture=kind;this.visitIn=kind==='idle'?46+49*r():Infinity;}
  this.flock.push(b);
  if(kind==='idle'&&r()<.55)this.invite(view,'orbit',manual);
  return b;
 }
 static restingSpread(b,elapsed){
  const spread=b.span??.985;
  if(b.quiet||!b.beats)return spread;
  for(const e of b.beats){
   const t=(elapsed-e.center)/e.length+.5;
   if(t>0&&t<1)return spread-e.amount*ButterflyLife.ease(t<.43?t/.43:(1-t)/.57);
  }
  return spread;
 }
 lift(b){
  if(b.state==='leave')return;
  b.wasAtHair=b.state==='hair';b.state='leave';b.freeAt=b.age;b.fromX=b.x;b.fromY=b.y;
  b.dist=(this.random()<.5?-1:1)*(52+80*this.random());b.rise=80+50*this.random();
 }
 guide(b,dt,view){
  const t=b.age,p=b.phase,g=view.girl,ease=ButterflyLife.ease,cat=view.cat;
  if(g&&g.kind===b.kind)b.tilt=g.tilt||0;
  b.quiet=!!view.reduce;
  const chase=b.kind==='chase',seated=b.kind==='seated',orbit=b.kind==='orbit';
  const w=Math.sin(2.47*t+p),swing=Math.sin(4.1*t+p)+.5*Math.cos(7.91*t);
  if(!chase&&(!g||g.kind!==(orbit?'idle':b.kind)))this.lift(b);
  if(b.state==='leave'){
   const u=(t-b.freeAt)/b.exit;if(u>=1)return false;
   const q=u*u*(2-u),open=ease(u*6);
   b.x=b.fromX+b.dist*q+open*(6*w+5*Math.sin(1.12*t));
   b.y=b.fromY-b.rise*q+open*(3.2*Math.cos(1.9*t)+swing-13)-12*Math.sin(Math.PI*u);
   b.scale=b.base/(1+q*5.1);
  }else if(chase){
   // A short low sweep, one bounded run along the bank, and a climb
   // out of reach. Never interrupt a jump or drag the cat off the rail.
   if(!cat||cat.surface!=='ground')this.lift(b);
   else if(t<b.arrive){
    const s=ease(t/b.arrive);
    b.x=b.startX+(b.landX+b.dir*10-b.startX)*s;
    b.y=b.startY+(b.landY-b.startY)*s+Math.sin(Math.PI*s)*4*w;
   }else{
    if(!b.follow){
     if(cat.petting||cat.state!=='rest'||cat.pending||Math.abs(cat.x-b.catX)>1){this.lift(b);return true;}
     cat.start('pounce',{target:b.finish});
     b.follow=cat.duration;b.air=cat.air;b.run=cat.toX-cat.x;b.state='chase';
    }
    const since=t-b.arrive,u=(since-.24)/b.air;
    // The insect skirts the paws, then veers up just before contact.
    const travel=ease((u+.24)/1.36);
    b.x=b.landX+b.dir*10+b.run*travel+b.dir*2.2*Math.sin(Math.PI*travel);
    b.y=b.landY-2*Math.sin(since*6.28)-1.3*swing-26*ease((u+.14)/.91);
    if(since>=b.follow)this.lift(b);
   }
  }else if(seated&&t<b.arrive+b.stop+b.arc){
   if(t<b.arrive){
    const u=t/b.arrive,s=ease(u),lift=Math.sin(Math.PI*u)**1.55;
    b.x=b.startX+(b.landX-b.startX)*s+lift*6*w;
    b.y=b.startY+(b.landY-b.startY)*s+lift*(swing+3*w-39);
   }else if(t<b.arrive+b.stop){
    b.state='rail';b.x=b.landX;b.y=b.landY;
   }else{
    b.state='rise';
    const u=(t-b.arrive-b.stop)/b.arc,s=ease(u),lift=Math.sin(Math.PI*u)**1.46;
    b.x=b.landX+(g.x-b.landX)*s+lift*(w*3-7);
    b.y=b.landY+(g.y-b.landY)*s+lift*(1.6*swing-15);
   }
  }else if(!seated&&t<b.arrive){
   b.state='orbit';
   const u=t/b.arrive,s=ease(u*3),recede=orbit?1:1-ease((u-.68)/.32);
   const turn=(u*(orbit?2:1.32)+.13)*6.283+(orbit?2.98:0);
   b.x=b.startX*(1-s)+(g.x+recede*(b.dir*23*Math.cos(turn)+2*w))*s;
   b.y=b.startY*(1-s)+(g.y+recede*(9+17*Math.sin(turn)+2*w+swing))*s;
   b.behind=Math.sin(turn)<-.28&&recede>.36&&s>.84;
  }else if(orbit||t>=b.arrive+b.stop+b.arc+b.hold){
   this.lift(b);
  }else{
   b.state='hair';b.behind=false;b.x=g.x;b.y=g.y;b.tilt=g.tilt||0;
  }
  if(b.state==='leave')b.behind=false;
  b.alpha=ease(t/.75)*(b.state==='leave'?ease((b.freeAt+b.exit-t)/1.7):1)*(b.manual?1:ButterflyLife.springAt(view,b.x));
  return true;
 }
 schedule(dt,view){
  const g=view.girl,kind=g&&!view.reduce&&ButterflyLife.springAt(view,g.x)>.54?g.kind:'';
  if(kind!==this.posture){
   this.posture=kind;this.visitIn=kind==='seated'?.65+this.random()*1.33:kind==='idle'?4.6+this.random()*4.2:Infinity;
  }
  if(kind&&(this.visitIn-=dt)<=0&&!this.invite(view,kind,false))this.visitIn=1.6;
 }
 // A small pair of visitors belongs to the meadow. They never consume
 // the reserved hair, cat or bench slots, or occupy the same flower.
 visitFlowers(view,manual=''){
  const previous=manual&&this.visitors.find(v=>v.variant===manual);
  if(previous&&previous.state!=='leave'){previous.manual=true;return previous;}
  if(!previous&&this.visitors.length>=2)return null;
  const garden=view.garden,model=garden?.model,r=this.random;
  if(!model&&!manual)return null;
  const quad=view.quad>.5,left=Math.max(5,view.left+7),right=Math.min(955,view.left+view.width*(quad?.233:1)-7);
  if(right-left<26)return null;
  const options=[],preferred=[],center=left+(right-left)*.5;
  const focus=quad?center:Math.max(left+12,Math.min(right-12,view.bench-58));
  for(const p of model?.meadow||[]){
   if(!p.near||p.rear||p.variant<5||p.x<left+4||p.x>right-4||p.crown<502||p.crown>529)continue;
   if(this.visitors.some(v=>v!==previous&&Math.abs(v.landX-p.x)<Math.min(63,(right-left)*.3)))continue;
   if(p.birth+p.duration>model.ages[0])continue;
   options.push(p);
   if(Math.abs(p.x-focus)<Math.min(118,(right-left)*.39))preferred.push(p);
  }
  const places=manual&&preferred.length?preferred:options;
  const p=places.length?places[Math.floor(r()*places.length)]:null;
  if(!manual&&!p)return null;
  const variant=manual||(this.visitors.length?(this.visitors[0].variant==='blue'?'jade':'blue'):(this.colour++%2?'jade':'blue'));
  const x=p?p.x:center+(right-left)*(.52*r()-.26),y=p?p.crown-1.65:486+r()*10;
  let dir=r()>.5?1:-1;
  if(x-left<55)dir=1;else if(right-x<55)dir=-1;
  const far=manual||r()>.22;
  const f={manual:!!manual,variant,p,age:0,phase:r()*6.283,tempo:4.05+r()*.9,
   state:'arrive',x,y,landX:x,landY:y,startX:Math.min(right+15,Math.max(left-15,x+dir*(52+47*r()))),
   startY:469+28*r(),rise:14+r()*22,dir,arrive:4.2+r()*2.6,rest:p?4.1+r()*4.7:1.8,
   leave:6.5+r()*3.2,drift:-dir*(39+r()*90),climb:far?103+48*r():48+36*r(),far,
   size:.95+.15*r(),alpha:0,scale:1,posture:0,light:0};
  if(previous){
   // Recalling a departing colour must not occupy the other colour's slot.
   if(previous.alpha>.08&&previous.x>left-15&&previous.x<right+15){
    f.startX=previous.x;f.startY=previous.y;f.startScale=previous.scale;
    f.startAlpha=previous.alpha;f.size=previous.size;
    f.arrive=Math.max(f.arrive,Math.hypot(f.startX-x,f.startY-y)/24);
   }
   this.visitors[this.visitors.indexOf(previous)]=f;
  }else this.visitors.push(f);
  return f;
 }
 forage(dt,view){
  const ease=ButterflyLife.ease;
  const active=view.garden&&!view.reduce&&(view.quad>.56||view.spring>.52);
  if(active&&(this.flowerIn-=dt)<=0){
   const crowded=this.flock.filter(b=>b.alpha>.25).length>=4;
   const slot=this.visitors.length<(view.width<350||view.quad>.5?1:2);
   const visit=!crowded&&slot&&this.visitFlowers(view);
   this.flowerIn=visit?9.9+this.random()*7.2:1.55+this.random()*1.85;
  }
  for(let i=this.visitors.length-1;i>=0;i--){
   const f=this.visitors[i],t=f.age+=dt,at=f.arrive+f.rest,end=at+f.leave;
   if(t>=end){this.visitors.splice(i,1);continue;}
   const a=f.phase,u=ease(t/f.arrive);
   // The feet use the same moving point as the upper petals. Releasing
   // that point on takeoff keeps the first flutter continuous.
   const dx=f.p&&view.garden?view.garden.offset(f.p):0;
   let speed=1;
   if(t<f.arrive){
    const h=Math.sin(Math.PI*t/f.arrive)**1.72;
    f.x=f.startX+(f.landX+dx-f.startX)*u+h*(Math.sin(t*2.12+a)*6+2*Math.sin(t*4.5));
    f.y=f.startY+(f.landY-f.startY)*u+h*(Math.cos(t*2.73+a)*4+1.06*Math.sin(t*6.4)-f.rise);
    f.scale=1-(1-(f.startScale??.77))*(1-u);speed=1-ease((t-f.arrive+.67)/.67);
   }else if(t<at){
    f.state='nectar';f.scale=1;speed=0;
    f.x=f.landX+dx;f.y=f.landY;
    if(!f.p){f.x+=Math.sin(t*2.35+a)*1.1;f.y-=.67*Math.sin(t*4.2+a);speed=.65;}
   }else{
    if(f.state!=='leave'){f.off=f.x-f.landX;f.startLift=f.y-f.landY;f.state='leave';}
    const k=(t-at)/f.leave,v=k*k*(2-k),arc=Math.sin(Math.PI*k),release=ease((t-at)/1.1);
    f.x=f.landX+f.off+v*f.drift+arc*(Math.sin(t*1.69+a)*6+f.dir*8);
    f.y=f.landY+f.startLift-f.climb*v-26*arc+release*(3.4*Math.sin(t*2.56+a)+.85*Math.sin(t*5.4));
    f.scale=1/(1+v*(f.far?3.8:1.28));speed=ease((t-at)/.45);
   }
   const quiet=f.manual&&view.reduce;
   f.roll=quiet?0:Math.sin(a+t*2.7)*.20*speed+(1-speed)*(.18*f.dir+.054*Math.sin(t*1.54+a));
   const beat=.5+.5*Math.sin(t*6.283*f.tempo+a+.79*Math.sin(t*3.08));
   const bask=quiet?.95:.63+.34*Math.sin((t-f.arrive)*2.08+a+.4*Math.sin(t*1.64));
   f.spread=bask*(1-speed)+(.21+.79*beat)*speed;
   // Broad satin reflection on the wing bands, never a screen-space flare.
   const normal=Math.cos(t*1.47+a+f.roll)*.29+.67*f.spread;
   f.light=quiet?.8:ease((normal+.02)/.98);
   f.alpha=(1-(1-(f.startAlpha||0))*(1-ease(t/.85)))*ease((end-t)/1.42)*(f.manual?1:ButterflyLife.springAt(view,f.x));
  }
 }
 // Each half is eleven cells. The two deep scallops lead into a single
 // tapered hindwing tail. Silvery blue or emerald scales form the band.
 static wingPixels=[
  '.......0110',
  '.....012330',
  '....0123440',
  '...01224420',
  '..012234410',
  '.0123343210',
  '0123443210.',
  '0134432110.',
  '013322100..',
  '012343210..',
  '0123431210.',
  '.012323210.',
  '.02152130..',
  '..0101310..',
  '....0130...',
  '.....130...',
  '......31...',
  '......11...'
 ];
 static emerald=[
  '.......0100',
  '.....011110',
  '...01231110',
  '..012343110',
  '.0123443110',
  '0123443210.',
  '0134432110.',
  '024431110..',
  '02321100...',
  '013443100..',
  '012211210..',
  '.01152310..',
  '.02121210..',
  '..010130...',
  '....0130...',
  '.....130...',
  '.....131...',
  '......10...'
 ];
 static atlasRow={blue:0,jade:1,rose:2,pearl:3};
 static iridescence={
  blue:[['#2b2037','#39375a','#4d69a0','#74bbe5','#bcf2fb','#f8a484'],
        ['#29243e','#2f396a','#307aac','#61cdeb','#cefcf5','#ffbd80']],
  jade:[['#30243b','#30354e','#357767','#59c790','#b7ffac','#e7a376'],
        ['#232439','#2c4c58','#248a85','#4de9bf','#cbffbd','#ffbe77']],
  // Rose silk and apricot reflect the coat and sunset, with a chestnut
  // edge against dark hair. Keep the full blue-green flash in the garden.
  rose:[['#452e35','#654046','#92545a','#bb7776','#e5a28a','#b98262'],
        ['#573642','#83484d','#bc6c6f','#e29a8c','#ffe0bb','#e7b47a']],
  pearl:[['#432b31','#60393e','#8c5353','#c27e78','#dd9d85','#b77755'],
        ['#56363c','#724146','#a75c5c','#d78b83','#f8c7a5','#f1b17b']]
 };
 static wingArt(){
  if(this.atlas)return this.atlas;
  const a=document.createElement('canvas');
  a.width=16*12;a.height=20*Object.keys(this.atlasRow).length;
  const g=a.getContext('2d');
  for(const [j,[low,high]]of Object.values(this.iridescence).entries()){
   for(let k=0;k<16;k++){
    const colors=low.map((c,i)=>{
     const components=[1,3,5].map(z=>{
      const a=parseInt(c.slice(z,z+2),16),b=parseInt(high[i].slice(z,z+2),16);
      return Math.round(a+(b-a)*k/15);
     });
     return 'rgb('+components.join(',')+')';
    });
    (j%2?this.emerald:this.wingPixels).forEach((row,v)=>{
     for(let x=0;x<row.length;x++)if(row[x]!=='.'){
      g.fillStyle=colors[row[x]];g.fillRect(k*12+x,j*20+v,1,1);
     }
    });
   }
  }
  a.addEventListener('contextrestored',()=>{if(this.atlas===a)this.atlas=null;});
  this.atlas=a;return a;
 }
 static paintWings(g,variant,light,roll,spread,lift=0){
   // Keep a sharp pixel edge when open. At a distance the changing wing
   // angle is anti-aliased so a narrow tail cannot flash on and off.
   g.imageSmoothingEnabled=true;
   const atlas=ButterflyLife.wingArt();
   for(const side of [-1,1]){
    const n=Math.round(Math.max(0,Math.min(1,light+side*roll*.5))*15);
    g.save();
    const forward=side>0?lift:0;
    g.transform(side*spread*(1-.08*forward),-.50*(1-spread)-.105*forward,0,1,0,0);
    g.drawImage(atlas,12*n,20*this.atlasRow[variant],11,18,0,-9,11,18);
    g.restore();
   }
   g.fillStyle='#302338';g.fillRect(-.78,-3.3,1.56,7.2);
   g.fillRect(-1,-3,2,1.4);g.fillStyle='#d6c2a8';g.fillRect(-.56,-3.1,.75,1.2);
 }
 drawVisitors(g,{ox,oy,s,show},front=false){
  if(!this.visitors.length)return;
  for(const f of this.visitors){
   if(f.alpha<.015||(front&&f.y<503))continue;
   const px=ox+s*f.x,py=oy+s*f.y,scale=s*f.scale*f.size*.495;
   g.save();
   if(front){
    g.beginPath();g.rect(ox,oy+510*s,960*s,30*s);g.clip();
   }
   g.globalAlpha=f.alpha*.99*(show?show.detailExposure(f.x):1);
   g.translate(px,py);g.rotate(f.roll);g.scale(scale,scale);
   ButterflyLife.paintWings(g,f.variant,f.light,f.roll,f.spread);
   g.restore();
  }
 }
 spawn(view,mode='auto'){
  if(mode==='blue'||mode==='jade')return this.visitFlowers(view,mode);
  if(mode==='hair')return view.girl?this.invite(view,view.girl.kind,true):null;
  if(mode==='chase')return this.invite(view,mode,true);
  if(mode==='auto'&&view.cat&&this.random()<ButterflyLife.chaseProbability){
   const chase=this.invite(view,'chase',false);if(chase)return chase;
  }
  const r=this.random,manual=mode!=='auto',edge=view.bench-43,rail=540*.928-35.7;
  const left=view.left,width=view.width*(view.quad>.5&&!manual?.25:1),right=left+width;
  const available=edge>left+5&&edge<right-5&&!this.flock.some(f=>f.perch&&f.state!=='leave');
  const perch=available&&(mode==='perch'||(!manual&&r()<ButterflyLife.perchProbability));
  if(mode==='perch'&&!perch)return null;
  if(this.flock.length>=5||this.flock.reduce((n,b)=>n+(!b.kind?1:0),0)>=3){
   if(!manual)return null;
   const which=this.flock.findIndex(f=>!f.kind&&f.state!=='rest'&&!f.perch);
   if(which===-1)return null;
   this.flock.splice(which,1);
  }
  const far=mode==='far'||r()<.65,sign=r()<.5?-1:1;
  const start=perch?Math.min(right-7,Math.max(left+7,edge-(64+r()*55)*(edge>left+80?1:-1))):left+width*(.1+.8*r());
  const x=perch?edge:Math.max(left+5,Math.min(right-5,start+sign*(35+r()*93)));
  const y=perch?rail:432+r()*58;
  const destX=far?x+sign*(65+r()*119):x<(left+right)/2?left-22:right+22;
  const destY=far?315+55*r():343+83*r(),distance=Math.hypot(destX-x,destY-y);
  const f={manual,perch,far,age:0,state:'approach',phase:r()*6.2832,hue:Math.floor(r()*3),pulse:5.2+r()*2.9,
   x:start,y:482+r()*32,scale:1,alpha:0,landX:x,landY:y,endX:destX,endY:destY,
   approach:perch?4.6+2.4*r():5+r()*4,hold:perch?2.6+r()*3:0,exit:Math.max(5,distance/(18+8*r())),
   sign,bow:r()*38+16,drift:13+r()*18};
  f.startX=f.x;f.startY=f.y;this.trips++;if(perch)this.perches++;this.flock.push(f);
  return f;
 }
 step(dt,view){if(!Number.isFinite(dt)||dt<0)return;
  const ease=ButterflyLife.ease;
  this.schedule(dt,view);this.forage(dt,view);
  const density=view.spring*(1-view.quad)+view.quad;
  if(density>.5&&!view.reduce){
   this.next-=dt;
   if(this.next<=0){this.spawn(view);this.next=4.4+this.random()*6.8;}
  }else this.next=Math.min(this.next,2);
  for(let i=this.flock.length-1;i>=0;i--){
   const b=this.flock[i];b.age+=dt;const t=b.age,p=b.phase;
   if(b.kind){if(!this.guide(b,dt,view))this.flock.splice(i,1);continue;}
   const departure=b.approach+b.hold;
   if(t>=departure+b.exit){this.flock.splice(i,1);continue;}
   const w=Math.sin(1.75*t+p),flutter=Math.sin(t*4.2+p)*1.12+.51*Math.sin(t*8.34+p);
   if(t<b.approach){
    const u=t/b.approach,s=ease(u),envelope=Math.sin(u*Math.PI)**1.55;
    b.x=b.startX+(b.landX-b.startX)*s+envelope*(w*7+Math.sin(t*2.43+p)*3);
    b.y=b.startY+(b.landY-b.startY)*s+envelope*(Math.sin(t*2.2+p)*5+flutter-b.bow);
    b.scale=1-.12*envelope;
   }else if(t<departure){
    b.state='rest';b.x=b.landX;b.y=b.landY;b.scale=1;
   }else{
    b.state='leave';
    const u=(t-departure)/b.exit,travel=u*u*(2-u),envelope=ease((t-departure)/1.2);
    b.x=b.landX+(b.endX-b.landX)*travel+envelope*(6*w+Math.sin(t*.96+p)*b.drift*.58);
    b.y=b.landY+(b.endY-b.landY)*travel+envelope*(5*Math.cos(t*1.96+p)+flutter-10)-11*Math.sin(Math.PI*u);
    // Perspective, not a uniform opacity fade at a constant size.
    b.scale=b.far?1/(1+travel*4.5):1-.28*travel;
   }
   const edge=(b.x-view.left)/view.width;
   const spring=view.spring*(1-view.quad)+view.quad*(1-ease((edge-.216)/.069));
   b.alpha=ease(t/.8)*ease((departure+b.exit-t)/1.8)*(b.manual?1:spring);
  }
 }
 draw(g,{ox,oy,s,resolution=1,show},behind=false){
  if(!this.flock.length)return;
  for(const b of this.flock){
   if(b.alpha<.02||!!b.behind!==behind)continue;const t=b.age,atRest=b.state==='rest'||b.state==='rail';
   const flap=.54+.43*Math.sin(6.283*b.pulse*t+b.phase+Math.sin(t*4));
   const [light,shadow]=ButterflyLife.hues[b.hue],size=s*b.scale;
   const x=Math.round((ox+b.x*s)*resolution)/resolution,y=Math.round((oy+b.y*s)*resolution)/resolution;
   const exposure=show?show.detailExposure(b.x):1;
   g.save();g.translate(x,y);g.scale(size,size);g.globalAlpha=b.alpha*.92*exposure;
   if(b.kind==='idle'||b.kind==='seated'){
    // The same insect coasts in, perches and leaves. Its feet stay put
    // while the wrist of each wing flexes independently about the thorax.
    const k=(b.arrive||0)+(b.stop||0)+(b.arc||0),p=b.phase;
    const ease=ButterflyLife.ease;
    const near=b.state==='leave'?(b.wasAtHair?1-ease((t-b.freeAt)/.39):0):ease((t-k+.47)/.47);
    const phase=t*(3.53+.19*Math.cos(p))+.59*Math.sin(t*1.28+p)+p;
    const rested=ButterflyLife.restingSpread(b,(b.wasAtHair?b.freeAt:t)-k);
    const open=(.2+.8*flap)*(1-near)+rested*near;
    const tilt=near*((b.tilt||0)+.036*((b.span??.985)-rested))+(1-near)*.24*Math.cos(3.9*t+p);
    // Keep the same forewing, iridescent band and hindwing tails from
    // approach to rail, hair and release. Only the span and angle change.
    const seat=b.kind==='seated';
    const rail=seat?ease((t-b.arrive+.35)/.36)*(1-ease((t-b.arrive-b.stop)/.34)):0;
    const spread=open*(1-rail)+rail*(.45+.15*Math.cos(phase));
    const turn=tilt*(1-rail)+rail*b.dir*.26;
    const light=b.quiet?.73:ease(.14+.76*spread+(1-near)*.13*Math.cos(t*1.49+p+turn));
    g.globalAlpha=b.alpha*.89*exposure;
    g.translate(0,-1.13*rail);g.rotate(turn);g.scale(.192,.181);
    ButterflyLife.paintWings(g,seat?'pearl':'rose',light,turn,spread,seat?0:near);
    g.restore();continue;
   }
   if(atRest){
    // Folded wings in profile, feet on the rail. A brief opening reveals
    // the pale underside without matching the rapid beat of flight.
    const tip=.34*Math.pow(Math.max(0,Math.sin(2.2*t+b.phase)),3);
    g.fillStyle='#503947';g.fillRect(-.45,-1.7,.87,2);g.fillRect(.3,-2.34,.5,1.1);
    g.fillStyle=shadow;g.fillRect(-1.9-tip,-2.9,1.7+tip,2);g.fillRect(-1.5,-1.35,1.35,1);
    g.fillRect(.25,-2.68,1.12+tip,1.8);
    g.fillStyle=light;g.fillRect(-1.86-tip,-3.15,1.22+tip,1.25);g.fillRect(.48,-2.98,1+tip,1.3);
    g.fillStyle='#ffcf86';g.fillRect(-1.34,-1.88,1,1);
    g.restore();continue;
   }
   g.rotate(Math.cos(3.9*t+b.phase)*.24);
   for(const sign of [-1,1]){
    g.save();g.scale(sign*(.16+.84*flap),1);
    g.fillStyle=shadow;g.fillRect(.2,-1.8,2.6,1.9);g.fillRect(.15,-.3,1.8,1.1);
    g.fillStyle=light;g.fillRect(.45,-2.14,1.9,1.5);g.fillRect(.3,-.95,1.4,.8);
    g.restore();
   }
   g.fillStyle='#634756';g.fillRect(-.31,-1,.62,1.8);g.restore();
  }
 }
}
if(typeof module!=='undefined')module.exports=ButterflyLife;else window.ButterflyLife=ButterflyLife;
