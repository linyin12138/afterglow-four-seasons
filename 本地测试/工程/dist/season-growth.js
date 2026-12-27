'use strict';
// Birth times are sampled once. Only newly reached stages touch the cached layers.
class SeasonGrowth {
 // Keep the whole stand left of the rail, including the widest edges.
 // Choose once in world space so camera movement never shifts a plant.
 static beside(bench=678,width=960){
  const tight=Math.max(0,Math.min(1,(260-width)/23));
  return {minX:bench-115+11*tight,maxX:bench-99+5*tight,spreadX:38-9*tight};
 }
 constructor(seed=Math.floor(Math.random()*2147483647),region=SeasonGrowth.beside()){
  this.seed=seed;this.waterRevision=0;this.ages=[0,0,0];this.revision=0;this.cursors=[0,0];this.events=[[],[]];this.flowers=[];this.pads=[];
  let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  // Divide the length, not the picture, into uneven planting intervals.
  // Use the original bed schedule to pace growth on both banks and the path.
  for(const [near,count] of [[true,39],[false,25]])for(let i=0;i<count;i++){
   const x=Math.floor(7+(i+.08+.84*random())*946/count);
   const y=near?Math.round(517+random()*19+2.25*Math.sin(.044*x)):Math.round(473+random()*6);
   const birth=1.5+67*random()**1.13;
   const growth=3.42+random()*3.1;
   const p={x,y,near,birth,shade:Math.floor(random()*3),species:(Math.floor(random()*5)+i)%5,
    height:near?6+Math.floor(random()*6):3+Math.floor(random()*3),
    bend:random()>.5?1:-1,scatter:random(),tuft:random(),stage:0};
   this.flowers.push(p);
   for(let stage=1;stage<=5;stage++)this.events[0].push({at:birth+(stage-1)*growth,p,stage,kind:'sprout'});
  }
  // One small random colony, sampled once. Most of the lake always stays open.
  this.pondSeed=random();
  this.patch={x:region.minX+(region.maxX-region.minX)*this.pondSeed,y:400+random()*10};
  const count=12+Math.floor(random()*5);
  // Scatter a loose group over the water. A small back row lies flat.
  // Larger cupped leaves rise on petioles, leaving channels of light.
  const mirror=random()<.5?-1:1;
  const spread=region.spreadX||42;
  const positions=[
   [-.33,-.50,7.5,1.5],[-.54,-.46,7.2,0],[.025,.07,8.4,.25],
   [.15,-.76,6,1.1],[.39,-.06,11.5,6.8],[-.83,.27,7.7,0],
   [.38,.61,12.1,0],[-.53,.35,7.7,.18],[-.33,.72,11,.1],
   [.84,.25,6.7,0],[-.25,-.08,10.2,5.3],[.36,-.6,5.8,.8],
   [-.01,.30,6.4,0],[-.78,.52,7.2,0],[.63,.55,7.2,.1],[-.6,.83,6.7,.1]
  ];
  for(let i=0;i<count;i++){
   const rank=i===2?1:i===7?2:i===count-2?3:0;
   const anchor=rank===3?[.62,-.5,6,.85]:i===count-1?positions[10]:positions[i>=10?i+1:i];
   const x=Math.round(this.patch.x+mirror*(anchor[0]+.091*(random()-.5))*spread);
   const y=Math.round(this.patch.y+anchor[1]*13+(random()-.5)*2.2),depth=(y-350)/121;
   const p={x,y,radius:anchor[2]*(.95+random()*.26),depth,bend:mirror*(rank===2?-1:1),
    tip:x<598?-1:1,birth:1.25+i*1.92+random()*2.7,shade:i%4,stage:0,flower:!!rank,rank,flowerStage:0,
    slant:(random()-.5)*(anchor[3]>2?.54:.17),lip:random()*Math.PI*2,lift:anchor[3]+random()*.66,
    openForm:[0,8,5,0][rank],length:[0,24,12,9.5][rank]+random()*1.6};
   p.localX=p.x-Math.round(this.patch.x);
   this.pads.push(p);
   for(let stage=1;stage<=16;stage++)this.events[1].push({at:p.birth+(stage-1)*.8,p,stage,kind:'pad'});
   if(p.flower){
    const at=p.openAt=p.birth+17+random()*4;
    for(let stage=1;stage<=12;stage++)this.events[1].push({at:at+(stage-1)*.8,p,stage,kind:'lotus'});
   }
  }
  this.leftPad=Math.floor(Math.min(...this.pads.map(p=>p.x-p.radius)));
  this.pondEnd=Math.max(...this.pads.map(p=>Math.max(p.birth+12,(p.openAt||0)+8.8)));
  this.meadow=SpringVerge.plant(random,this.flowers);
  this.shoal=new KoiShoal(this);
  this.events.forEach(e=>e.sort((a,b)=>a.at-b.at));
 }
 // Pan the whole living patch together. Lane controls are already local to patch.
 framePond(left,width){
  const ratio=.375+(.03*this.pondSeed-.015)*Math.min(1,width/480);
  const dx=Math.round(left+ratio*width-this.patch.x),scale=Math.min(1,width/404);
  if(!dx&&scale===this.padScale)return false;
  const resize=this.padScale!==scale;
  this.padScale=scale;this.patch.x+=dx;
  this.leftPad=Infinity;
  for(const p of this.pads){
   p.x=Math.round(this.patch.x)+Math.round(p.localX*scale);
   this.leftPad=Math.min(this.leftPad,Math.floor(p.x-p.radius));
  }
  for(const f of this.shoal.fish){f.x+=dx;f.headX+=dx;}
  this.waterRevision++;
  return resize;
 }
 step(dt,weights,snow=0,ice=0,paint=()=>{},tour=false){if(!Number.isFinite(dt)||dt<0)return;
  const spring=weights[0]*(1-snow),summer=Math.max(0,weights[1]*(1-ice/.65));
  // Fit botanical milestones inside the musical passage, without speeding
  // up fish, butterflies, water, wind or the manual season controls.
  this.ages[0]+=Math.max(0,dt*spring)*(tour?6.6:1);
  this.ages[1]+=Math.max(0,dt*summer)*(tour?3.1:1);
  this.ages[2]+=Math.max(0,dt*weights[2])*(tour?4.4:1);
  this.shoal.step(dt*summer);
  let dirty=false;for(let i=0;i<2;i++){const events=this.events[i];while(this.cursors[i]<events.length&&events[this.cursors[i]].at<=this.ages[i]){const e=events[this.cursors[i]++];e.p[e.kind==='lotus'?'flowerStage':'stage']=e.stage;if(i===1)this.waterRevision++;paint(e);dirty=true;}}if(dirty)this.revision++;}
 get autumn(){return Math.min(1,this.ages[2]/72);}
 get stats(){return {flowers:this.flowers.filter(p=>p.stage===5).length,leaves:this.pads.filter(p=>p.stage>0).length,lotus:this.pads.filter(p=>p.flowerStage===12).length,autumn:Number(this.autumn.toFixed(2))};}
}
// Cosmos, poppies and low wildflowers share the same warm backlight.
// A drift has a broad colour, a changing height and a few flowers above it.
// Store root and crown positions once, so a rebuild never shuffles petals.
class SpringVerge {
 static heads=[
  ['rose', '7a394b b4405b e86a75 ffa88e e8875f'],
  ['tea rose', '894b5a c06a78 eea69e ffd7b0 e6988a'],
  ['narcissus','99533e d07751 f9c996 ffedc3 f9a444'],
  ['aster','6b395c a25185 d689ac ffbebe f4ae5a'],
  ['poppy','7d3a4c b64b54 ec7966 ffb074 f09952'],
  ['daisy','99573b d39278 f3cfad ffe8c8 f5ae43'],
  ['salvia','503351 824966 b66886 f4a3a2 d68b70'],
  ['bell','5b435d 84557b b083a3 f2adad d7837b'],
  ['tulip','7b414d b85567 e98080 ffb48c e58b6e'],
  ['chamomile','976965 bd8e80 e5b69e fed5ab e5ac74'],
  ['iris','513863 895383 bd8cb4 f5b5c7 fcbf65'],
  ['buttercup','914e38 c47b3e f8b353 ffdc90 ffcc72'],
  ['cosmos','804052 bf5978 e98b98 ffbaa2 f5b864'],
  ['gypsophila','895466 c78087 e4b29d ffd8ac eba68a'],
  ['cornflower','554568 776290 9b93c5 e0bed1 ffbf79'],
  ['corn cockle','713458 a44270 d76d99 ffacad f2a467'],
 ];
 // Far bank, near mist of flowers, isolated foreground sprays, low path.
 static lengths=[3,6,9,11,14,17,20,24,28,32,3,4,5];
 static plant(random,beds){
  const field=[],clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  const picks=[12,12,0,1,15,3,5,5,13,9,6,7,4,2,10,11,8,14];
  const pick=a=>a[Math.min(a.length-1,Math.floor(random()*a.length))];
  const folds=[random()*6.28,random()*6.28,random()*6.28];
  // Swaths of related hues. A handful of pale heads rise above the pink.
  const pink=[12,15,12,1,0,0,8,3],pale=[5,5,1,2,9,13],plum=[3,6,7,10,14],peach=[4,1,4,8,11,12];
  const groups=[pink,pale,pink,pink,plum,pink,peach,pink,pale,pink,pink];
  const colour=x=>groups[(Math.floor(Math.max(0,x+11*Math.sin(x*.087)+folds[2]*12)/75))%groups.length];
  const sun=x=>Math.exp(-(((x-607)/188)**2));
  const make=(x,y,variant,species,birth,alpha,mirror)=>{
   x=clamp(Math.round(x),0,959);
   const tiles=(1<<(Math.max(0,x-15)>>5))|(1<<(Math.min(959,x+15)>>5));
   const duration=15+random()*9.5;
   // Root stems in the bank rather than in the reflection. Small
   // changes in its height carry through to the flower line above.
   if(variant<3)y=Math.max(y,474+1.46*Math.cos(.051*x+folds[1]),this.lengths[variant]+467.3);
   const crown=Math.round(y)-this.lengths[variant]-2;
   field.push({x,y:Math.round(y),crown,tiles,road:variant>=10,near:variant>2&&variant<10,
    species,variant,birth:clamp(birth,1,74),duration,alpha,mirror});
  };
  // Each run of flowers bends as a group. Space is measured between
  // flower heads, so stems can cross while their silhouettes remain clear.
  for(const near of [true,false]){
   const roots=beds.filter(p=>p.near===near),heads=[];
   const phase=folds[+near];
   for(let i=0;i<(near?19:23);i++){
    const spacing=960/(near?19:23),cx=(i+.42+random()*.3)*spacing;
    const mass=.5+.32*Math.sin(cx*.026+phase)+.18*Math.cos(cx*.062+folds[2]);
    const dominant=colour(cx),species=pick(dominant);
    const n=Math.round(near?9+16*mass:5+7*mass);
    const start=roots[Math.floor(cx/960*roots.length)].birth;
    for(let k=0;k<n;k++){
     const key=k===0,tall=k===1||k===3;
     const x=cx+(random()-.5)*spacing*(key?.45:1.46);
     if(x<1||x>958)continue;
     const contour=.50+.29*Math.sin(x*.031+phase)+.16*Math.cos(x*.074+folds[2])+.05*Math.sin(x*.18+phase);
     const roll=random();
     const y=near?Math.round(524-16*contour+(key?-4:tall?-1:25*roll)+3*(random()-.5))
      :Math.round(473-7*contour+(key?-3:7*roll)+2*(random()-.5));
     const v=near?clamp(Math.round((key?8:tall?6.5:4+2*random())+(contour-.5)*3),3,9):key?2:roll<.5?1:0;
     const size=near?(key?5:v<5?2.8:3.9):1.6;
     if(heads.some(a=>(a.x-x)**2+((a.y-y)*1.31)**2<((size+a.size)*.84)**2))continue;
     heads.push({x,y,size});
     const s=key?pick([5,12,15,1,12,0]):random()<.34?species:random()<.75?pick(dominant):pick(picks);
     const light=near?(key?.99:tall?.92:.66+.24*random()):.62+.27*random();
     make(x,y+this.lengths[v],v,s,1.5+.74*start+random()*22,
       Math.min(1,light+sun(x)*.089),random()<.5?-1:1);
    }
   }
  }
  // Tiny rooted flowers in the track, with uninterrupted soil in between.
  for(let i=0;i<22;i++){
   const x=960*(i+.22+random()*.55)/22;
   const y=496+7.6*Math.sin(.027*x+folds[0])+3.9*Math.cos(.052*x+folds[1]);
   const s=pick(colour(x)),n=1+Math.floor(random()*3),t=3+56*random();
   for(let j=0;j<n;j++){
    make(x+j*(5+random()*4),y+random()*5-1+(j?3*(random()-.5):0),
     j?10:random()<.5?11:12,j&&random()<.3?pick(pale):s,
     t+random()*12,.69+.20*random()+sun(x)*.10,random()<.5?-1:1);
   }
  }
  // Receding swaths, painted behind the nearest stems. Their narrower
  // upper rims catch the evening light. No screen-wide tint or solid base.
  for(let i=0;i<11;i++){
   const cx=(i+.35+random()*.34)*960/11,fall=random()*5-2.5,tone=colour(cx),at=2+random()*54;
   for(let j=0;j<6;j++){
    const x=cx+8*(j-2.5)+(random()-.5)*4;
    const y=519+fall+4*Math.sin(x*.04+folds[1])+Math.abs(j-2.5)*1.7+random()*4;
    make(x,y+11,3,pick(tone),at+random()*16,.46+random()*.19,random()<.5?-1:1);
    field.at(-1).rear=true;
   }
  }
  // Infill the low spaces between the tall groups. A second, offset
  // run gathers related species without putting every crown at the
  // same height. Choose the lightest gaps in each neighbourhood.
  const fill=(near,n,spread)=>{
   const occupied=field.filter(f=>!f.road&&f.near===near);
   for(let i=0;i<n;i++){
    const cx=(i+.19+.62*random())*960/n,group=colour(cx),type=pick(group);
    const start=5+random()*51,arch=Math.sin(.031*cx+folds[+near]);
    const samples=occupied.filter(f=>Math.abs(f.x-cx)<42);
    for(let k=0;k<spread;k++){
     let best=-1,px=0,py=0;
     for(let attempt=0;attempt<7;attempt++){
      const x=clamp(cx+(random()-.5)*(near?44:35),4,955);
      const y=near?clamp((k===0?515:522+random()*15)-3.5*arch+random()*4,511,538)
       :clamp(470+8*random()-2*arch,468,478);
      let room=near?105:53;
      for(const f of samples){
       const dx=f.x-x,dy=(f.crown+2-y)*(near?1.26:1.4);
       room=Math.min(room,dx*dx+dy*dy);
      }
      if(room>best){best=room;px=x;py=y;}
     }
     const v=near?(k===0?7:k===1?5:k===2?6:4):2;
     const s=k===0?pick([0,1,2,5,5,8,12,12,15]):random()<.6?type:pick(group);
     make(px,py+this.lengths[v],v,s,start+random()*17,
      (near?k===0?.96:.77:.65)+.07*sun(px),random()<.5?-1:1);
     samples.push(field.at(-1));
    }
   }
  };
  fill(true,19,4);fill(false,16,2);
  for(let i=0;i<10;i++){
   const x=(i+.13+.72*random())*96;
   make(x,490+12*random(),12,pick(colour(x)),5+random()*58,.84,random()<.5?-1:1);
  }
  // Keep most low ground cover on the static layer. Each strip has a
  // handful of independently anchored stems on both sides of the path.
  // All randomness is assigned only once, including reloading the canvas.
  let slot=0;
  const link=p=>{
   p.slot=slot++;
   const h=this.lengths[p.variant];
   p.sway=(p.road?.30:p.near?Math.min(1.34,.36+h*.041):.24+h*.036)*(.91+random()*.17);
   p.delay=.32*random()+(p.near?.18:.86)+.006*(p.y-p.crown);
   p.flex=.92+random()*.21;
   p.windPhase=random()*Math.PI*2;
  };
  for(let i=0;i<24;i++){
   const strip=field.filter(p=>!p.rear&&p.x>=i*40&&p.x<i*40+40&&p.crown<=536);
   const bank=strip.filter(p=>p.near).sort((a,b)=>b.variant-a.variant);
   const shore=strip.filter(p=>!p.near&&!p.road).sort((a,b)=>b.variant-a.variant);
   for(const p of bank.slice(0,6))link(p);
   for(const p of shore.slice(0,2))link(p);
   const low=strip.find(p=>p.road&&p.variant>=11);
   if(low)link(low);
  }
  return field.sort((a,b)=>(b.rear||0)-(a.rear||0)||a.y-b.y||a.x-b.x);
 }
 // Paint small species at their actual output grid. Each sample belongs
 // to a petal, a calyx or a seed head. Inverse sampling keeps an opening
 // flower connected even at an odd width or in three-quarter profile.
 static petal(type,v,stage,scale,emit){
  const open=stage===16?.52:stage===17?.755:1;
  const slender=type===6||type===7||type===8||type===10;
  const width=[3,3.85,4.9,5.05,6.25,7.25,8.6,9.85,11.4,12.6,3,3.6,4.3][v];
  const slant=((type*3+v)%7-3)*.046;
  const lean=v>2&&v<10?((type*7+v)%5)*.044:0;
  const w=Math.max(2,Math.round(width*scale*open*(slender?.889:1)));
  const h=Math.max(2,Math.round(width*scale*(.64+.36*open)*(
   [ .70,.76,.9,.8,.69,.86,1.08,.9,.89,.76,.98,.76,.84,.72,.8,.8 ][type]-lean)));
  const hw=w*.5,hh=h*.5;
  // Golden centres of the white flowers, dark velvet centres of the
  // poppies. In large corollas a short vein runs out to the rolled rim.
  const count=[8,7,6,12,5,11,5,5,3,7,6,5,8,5,13,5][type];
  const angle=Math.PI*2/count;
  const phi=(type*1.09+v*.35)%angle;
  const set=(i,j,c)=>emit(i-Math.floor(hw),j-h+1+Math.round((i-hw)*slant),c);
  if(w<=4||h<=2){
   const cx=w>>1;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const dx=Math.abs(x+.5-hw)/hw;
    if(y===h-1&&dx>.56||w>3&&y===0&&(x+type)%4===1&&x!==cx||slender&&y===0&&Math.abs(x-cx)>1)continue;
    set(x,y,y===0?(x<cx?4:3):x===cx&&y===(h>>1)&&!slender?5:y===h-1?2:x<cx?3:2);
   }
   return;
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=(i+.5)/w,q=(j+.5)/h;
   const x=u*2-1,y=q*2-1;
   const ax=Math.abs(x),r=Math.sqrt(x*x+y*y);
   const az=Math.atan2(y,x)+phi;
   const along=Math.cos(az*count);
   const sun=-.31*x-.68*y;
   let color=0;
   if(type===0||type===1){
    // A layered rose, with a coiled centre and two broad lower petals.
    const a=Math.atan2(y+.15,x-.09);
    const z=Math.hypot(x-.09,y+.15);
    if(r>.948+.06*Math.cos(az*6)&&!(ax<.36&&y>.65))continue;
    const ring=z*2.13+a*.31831+.097*Math.sin(3*a)+.065*Math.sin(4*a)*z;
    const edge=ring-Math.floor(ring);
    color=edge<.17?1:edge<.48?2:edge<.89?3:4;
    if(r<.8&&r>.57&&x>.12&&y<.16)color=y<-.43?4:3;
    if(z<.15)color=1;
    if(y>.3-.36*x&&x>-.79)color=y>.76-.38*x?1:y>.47-.36*x?2:3;
    if(y>.21+.36*x&&x<.07)color=y>.54+.36*x?1:y>.35+.36*x?2:3;
    if(r>.805&&sun>.315)color=4;
   }else if(type===8||type===4){
    const pop=type===4,lim=pop?.99-.69*Math.pow(q,2.35):.94-.08*q-.64*Math.pow(q,4.2);
    const lip=pop?.12+.067*Math.cos(3*x+.1)+.037*Math.sin(10*x):.048+.235*Math.abs(Math.sin(3.9*x-.24));
    if(ax>lim||q<lip)continue;
    color=q<lip+.13?4:3;
    if(pop){
     if(x*x*3.1+(y+.04)**2*13<1)color=1;
     if(y>.13-.33*x)color=2;
     if(q>.79-.15*x||x>.71)color=1;
     if(x<-.28&&q>.4+.32*x)color=q>.59?2:3;
    }else{
     const ridge=.27+.54*x;
     if(q>ridge)color=q>ridge+.135?2:3;
     if(q>.45-.51*x)color=q>.79-.33*x?1:2;
     if(x>0&&Math.abs(q-.45+.51*x)<.12)color=3;
     if(x>.37&&q<.45)color=4;
     if(x<-.54&&q<.56)color=4;
    }
   }else if(type===6||type===7||type===9||type===13){
    // Salvia, bells and sprays. All blossoms are carried by their
    // own short pedicel, never a broken chain of coloured dots.
    const bells=type===7,spire=type===6;
    const n=spire?6:bells?3:4;
    for(let k=0;k<n;k++){
     const side=k%2?-1:1;
     const cx=spire?side*(.09+.046*k):bells?[.07,-.555,.522][k]:[.16,-.53,.62,-.21][k];
     const cy=spire?.12+.134*k:bells?[.18,.452,.647][k]:[.12,.353,.46,.687][k];
     const dx=(x-cx)/(spire?.285+.022*k:bells?.37:.32),dy=(q-cy)/(spire?.103:bells?.21:.176);
     if(!color&&q>cy&&q<.97&&Math.abs(x-cx*(1-(q-cy)/(1-cy)))<1.1/w)color=7;
     if(bells){
      if(Math.abs(dx)<.72+.25*dy&&dy>-1&&dy<.72+.24*Math.cos(7*dx))color=dy<-.43?4:dy<.09?3:dy>.53?1:2;
     }else if(dx*dx+dy*dy<1.06)color=dy<-.24?4:dy>.4?2:Math.abs(dx)<.39?5:3;
    }
   }else{
    const narrow=type===3||type===14||type===5;
    const lobe=type===2||type===10?.26:narrow?.174:.119;
    const edge=1-lobe+lobe*along+.03*Math.cos(3*az+.2);
    const heart=type===5?.315:type===2?.37:type===11?.255:.202;
    if(r>edge&&r>heart)continue;
    color=sun>.262||r>edge-.141&&sun>-.22?4:sun<-.46?2:3;
    if(along<-.256&&r<.77)color=2;
    if(y>.31&&r>edge-.115)color=1;
    if(type===10&&Math.cos(az*3)>.21&&r>.47)color=sun>.25?3:2;
    if(r<=heart)color=type===2&&r>heart*.63?6:y<0?5:1;
    if(type===2&&r<.205)color=y<0?5:2;
    if(r<.078&&narrow)color=6;
   }
   if(color)set(i,j,color);
  }
 }
 static compile(){
  // Share pixel runs across plants, seasons and canvas restores. Stem
  // curvature and petal orientation vary without scaling the whole sprite.
  const sprites=[],colors=new Map();let commands;
  // One extra grid for the wind layer, shared across seasons. Only
  // the open blossoms need it. Stem pixels keep their weighted roots.
  sprites.petals=[];
  const dot=(c,x,y,w=1)=>{
   let color=colors.get(c);
   if(!color){
    color=[parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4,6),16),c.length===8?parseInt(c.slice(6),16):255];
    colors.set(c,color);
   }
   for(let i=0;i<w;i++)commands.push(x+i,y,...color);
  };
  for(const [type,[,tint]] of this.heads.entries()){
   const palette=[null,...tint.split(' '),'ffdf95','696842'], [,ink,base,lit]=palette;
   for(let v=0;v<this.lengths.length;v++){
    const path=v>=10,far=v<3,small=far||path;
    const height=this.lengths[v],bend=height<=3?0:small?1:Math.round(height*(.042+(type%3)*.037));
    const leaf=path?'88594cd1':far?'9d6e57df':'686947bc';
    const curl=(type+v)%3-1;
    const direction=j=>Math.round(-bend*(1-(j/height)**1.47)+Math.sin(Math.PI*j/height)*curl*height*.037);
    const ox=-bend;
    for(let phase=1;phase<=18;phase++){
     commands=[];
     const h=Math.max(1,Math.round(height*Math.min(1,phase/14)));
     if(path){
      dot('532e4168',ox-2,1,4);dot('4528379a',ox-1,0,2);
     }
     for(let j=0;j<=h;j++){
      const x=direction(j);
      dot(path?'562f3cbf':far?'4b3644e6':j>height*.67?leaf:j>height*.31?'505943af':'464b4172',x,-j);
      if(far&&h>=5&&j===h-2)dot('d38b64c2',x+1,-j);
      if(j<2||j+1>h)continue;
      const r=j+type%3;
      if(j===2||(!small&&r%10===2&&j+4<h)){
       const sign=(j===2||r%20===2)?-1:1;
       dot(path?'86695296':far?'75574da4':'4f6044b1',x+sign,-j);
       dot(leaf,x+sign*2,-j-1);
       if(!small&&j+3<h){
        dot('727549bb',x+sign*3,-j-2);
        dot('8b714d77',x+sign*4,-j-2);
        dot('47533db6',x+sign*2,-j);
       }
      }
     }
     const x=direction(h),y=-h;
     if(phase<13)dot(leaf,x,y-1);
     if(phase>=13&&phase<16){
      dot(ink,x,y);dot(phase===13?leaf:base,x,y-1);
      if(phase===15&&!small){dot(lit,x+1,y-2);dot(base,x+1,y-1);}
     }
     const key=(v*18+phase-1)*16+type;
     if(phase>=16){
      const stem=commands.length;
      this.petal(type,v,phase,1,(i,j,c)=>dot(palette[c],x+i,y+j));
      sprites[key]=new Int16Array(commands);
      commands=[];
      this.petal(type,v,phase,2,(i,j,c)=>dot(palette[c],x*2+i,y*2+j));
      sprites.petals[key]={stem,head:new Int16Array(commands)};
     }else sprites[key]=new Int16Array(commands);
    }
   }
  }
  return sprites;
 }
 constructor(g,sprites){
  this.sprites=sprites||SpringVerge.compile();
  this.buf=g.createImageData(960,86);
  this.rows=new Uint32Array(this.buf.data.buffer);
  // One tiny 2x atlas. A single slot changes on a growth milestone, not
  // every frame. Lateral displacement is zero at the root of each stem.
  this.atlas=document.createElement('canvas');this.atlas.width=48*16;this.atlas.height=1;
  this.wind=document.createElement('canvas');this.wind.width=1;this.wind.height=1;
  if(window.SceneSurface)window.SceneSurface.watch(this.wind);
  this.windG=this.wind.getContext('2d');this.windG.setTransform(2,0,0,2,0,-904);
  if(window.SceneSurface)window.SceneSurface.watch(this.atlas);
  this.atlasG=this.atlas.getContext('2d');this.cell=this.atlasG.createImageData(48,100);
  this.tips=[];this.time=0;this.still=false;this.preview=null;
 }
 puff(x){
  if(this.preview&&this.time-this.preview.start<1.35)return;
  const previous=this.preview&&this.time-this.preview.start<14?this.preview:null;
  if(previous)previous.previous=null;
  this.preview={x,start:this.time,previous};
 }
 // Two broad currents travel at different rates, interrupted by lulls.
 // Neighbours share the moving pressure; stem length and stiffness set
 // their individual lag. No frame-to-frame random number or position snap.
 offset(p){
  if(this.still||p.slot===undefined)return 0;
  const x=p.x,t=this.time-p.delay;
  const a=(t-x*.026+.39*Math.sin(x*.032)+32.9)%10.9;
  const b=(t+x*.017-.5*Math.cos(x*.024)+16)%14.2;
  let d=.062*Math.sin(2.04*t+p.windPhase);
  if(a<6.7){
   const u=a/6.7;
   d+=Math.sin(Math.PI*u)**2*(.61+.54*Math.sin(2.12*Math.PI*u-.83));
  }
  if(b<6.1){
   const u=b/6.1;
   d-=Math.sin(Math.PI*u)**2*(.51+.315*Math.sin(2.47*Math.PI*u-.4));
  }
  for(let v=this.preview;v;v=v.previous){
   const distance=x-v.x;
   const lag=Math.abs(distance)*.0117+.18*Math.sin(distance*.026);
   const u=(t-v.start-lag+.06)/(5.24*p.flex);
   if(u<=0||u>=1)continue;
   const envelope=Math.sin(Math.PI*u)**2;
   const bias=Math.cos(distance*.006-.24);
   const gust=(1.27+.18*bias)*Math.sin(2.04*Math.PI*u-.56);
   d+=(gust-d)*envelope;
  }
  return p.sway*d;
 }
 fillSlot(p,phase){
  const data=this.cell.data;data.fill(0);
  const key=(p.variant*18+phase-1)*16+p.species;
  const sprite=this.sprites[key],petals=this.sprites.petals[key],n=petals?petals.stem:sprite.length;
  for(let k=0;k<n;k+=6){
   const x=12+sprite[k]*p.mirror,y=sprite[k+1]+47;
   const pos=(y*48+x)*8;
   for(let j=0;j<=192;j+=192){
    for(let q=0;q<4;q++)data[pos+j+4+q]=data[pos+j+q]=sprite[k+2+q];
   }
  }
  if(petals){
   const a=petals.head;
   for(let k=0;k<a.length;k+=6){
    const x=24+a[k]*p.mirror,y=94+a[k+1];
    if(x<0||x>=48||y<0||y>=100)continue;
    const pos=(y*48+x)*4;
    data[pos]=a[k+2];data[pos+1]=a[k+3];data[pos+2]=a[k+4];data[pos+3]=a[k+5];
   }
  }
  this.atlasG.putImageData(this.cell,(p.slot%16)*48,(p.slot>>4)*100);
 }
 drawTips(g,alpha,left,right,weight=null){
  if(!this.tips.length||alpha<.004)return;
  if(this.preview&&this.time-this.preview.start>18.5)this.preview=null;
  const lo=Math.max(0,Math.floor(left)-2),hi=Math.min(960,Math.ceil(right)+2);
  if(hi<=lo)return;
  g.save();g.imageSmoothingEnabled=true;
  // On a single-density canvas Skia can snap very small skews to one
  // texel. Integrate only the visible flower strip at 2x and resolve
  // it once. Keep the full scene and its cached terrain untouched.
  const sampled=g.getTransform().a<1.76;
  const ink=sampled?this.windG:g;
  if(sampled){
   if(this.wind.width===1){
    this.wind.width=1920;this.wind.height=176;ink.setTransform(2,0,0,2,0,-904);
   }
   ink.clearRect(lo,452,hi-lo,88);
  }
  const m=ink.getTransform(),A=m.a,D=m.d,X=m.e,Y=m.f;
  for(const j of this.tips){
   const p=this.model.meadow[j];
   if(!this.stages[j]||p.x<lo-13||p.x>hi+13)continue;
   const light=weight?weight(p.x):1;
   if(light<=.002)continue;
   const lean=this.offset(p)/(p.y-p.crown);
   ink.globalAlpha=alpha*light*p.alpha;
   ink.setTransform(A,0,-A*lean,D,X+A*p.x,Y+D*p.y);
   ink.drawImage(this.atlas,(p.slot%16)*48,(p.slot>>4)*100,48,100,-12,-47,24,50);
  }
  if(sampled){
   ink.setTransform(2,0,0,2,0,-904);ink.globalAlpha=1;
   g.globalAlpha=1;
   g.drawImage(this.wind,2*lo,0,(hi-lo)*2,176,lo,452,hi-lo,88);
  }
  g.restore();
 }
 draw(g,model,force){
  const age=model.ages[0],plants=model.meadow;
  if(model!==this.model){
   this.model=model;this.stages=new Uint8Array(plants.length);force=true;
   this.tips.length=0;for(let i=0;i<plants.length;i++)if(plants[i].slot!==undefined)this.tips.push(i);
  }
  if(age>0&&this.atlas.height<Math.ceil(this.tips.length/16)*100)this.atlas.height=Math.ceil(this.tips.length/16)*100;
  let dirty=force?0x3fffffff:0;
  for(let i=0;i<plants.length;i++){
   const p=plants[i];
   const phase=age<p.birth?0:1+Math.min(17,Math.floor((age-p.birth)*17/p.duration));
   if(!force&&this.stages[i]===phase)continue;
   this.stages[i]=phase;
   if(p.slot!==undefined){if(phase)this.fillSlot(p,phase);continue;}
   dirty|=p.tiles;
  }
  if(!dirty)return false;
  const data=this.buf.data;
  if(dirty===0x3fffffff)this.rows.fill(0);
  else for(let col=0;col<30;col++){
   if(!(dirty&1<<col))continue;
   for(let u=col*32;u<this.rows.length;u+=960)this.rows.fill(0,u,u+32);
  }
  // Repaint affected 32-pixel strips from back to front. Unchanged
  // neighbours still occlude the newly grown stem in the correct order.
  for(let i=0;i<plants.length;i++){
   const phase=this.stages[i],p=plants[i];
   if(!phase||p.slot!==undefined||!(p.tiles&dirty))continue;
   const sprite=this.sprites[(p.variant*18+phase-1)*16+p.species];
   for(let k=0;k<sprite.length;k+=6){
    const x=sprite[k]*p.mirror+p.x,y=sprite[k+1]+p.y-454;
    if(x<0||x>=960||y<0||y>=86||!(dirty&1<<(x>>5)))continue;
    const idx=(y*960+x)*4;
    const a=sprite[k+5]*p.alpha,old=data[idx+3]*(1-a/255),alpha=a+old;
    const w=a/alpha;
    for(let j=0;j<3;j++)data[idx+j]+=(sprite[k+2+j]-data[idx+j])*w;
    data[idx+3]=alpha;
   }
  }
  const lo=(31-Math.clz32(dirty&-dirty))*32,hi=(32-Math.clz32(dirty))*32;
  g.putImageData(this.buf,0,454,lo,0,hi-lo,86);
  return true;
 }
}
// Painter for the single stand of water lotus. The stem, unfurling leaf
// and successive whorls of petals use a common root on the lake surface.
class WaterLotus {
 // Hue shifts from violet-green in shadow to jade on the cupped surface.
 // Use broad areas of colour. Only the back rim catches direct sunlight.
 static leaves=[
  ['#373447','#3a575c','#528065','#7aa16b','#b7ac6f'],
  ['#413849','#35545b','#438479','#76a887','#b4bd8e'],
  ['#343747','#36575c','#41796d','#79ad77','#caba82'],
  ['#423e4a','#4b5d4e','#719252','#aab671','#d9ba7e']
 ];
 static ease(v){return v<=0?0:v>=1?1:v*v*(3-2*v);}
 static dot(g,c,x,y,w=1,a=1){
  g.fillStyle=c;g.globalAlpha=a;g.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),1);
 }
 static leaf(g,p,t){
  if(t<=0)return;
  const ease=this.ease,dot=this.dot;
  const [shadow,deep,jade,lime,warm]=this.leaves[p.shade];
  const appear=ease(t/.19),curl=1-ease((t-.14)/.67),open=ease((t-.09)/.91);
  const r=(.52+.48*appear)+open*(p.radius-1),up=p.lift*ease(t/.59);
  const tip=p.tip,tilt=p.slant,rise=p.bend*.27*up;
  // Contact on water and a reflected, interrupted silhouette below it.
  const reflected=.21+.21*up/6;
  dot(g,shadow,-r*.93,.31*r+up*.48,1.87*r,reflected*appear);
  dot(g,deep,-r*.67,.36*r+up*.58+1,1.29*r,reflected*appear*.78);
  dot(g,'#ffd092',-tip*r-1,1,.41*r,.45*appear);
  dot(g,'#ffe2b3',tip*(r+1),2,.25*r,.41*appear);
  if(up>1){
   for(let j=0;j<=up;j++)dot(g,deep,rise*j/up,-j,1,.83*appear);
   dot(g,shadow,-2,0,4,.58*appear);
  }
  // A rolled blade comes up above the water before it unfurls.
  if(curl>.05){
   const h=(3.25+2.2*appear)*curl;
   for(let j=0;j<h;j++){
    const offset=rise+p.bend*.032*j*j;
    dot(g,deep,offset,-up-j,1,appear);
    dot(g,j>h-2?warm:lime,offset+p.bend,-up-j,1,appear*.86);
   }
  }
  if(open<.012)return;
  const ax=r,ay=Math.max(1.02,r*(.16+.075*p.depth+.026*Math.sin(p.lip)+.115*ease(up/5)));
  const cupped=(.12+up*.28)*open+2.4*curl*open;
  const center=-up-.47*cupped;
  const relief=.1+.19*open+.26*ease(up/4);
  let last=0;
  for(let i=-Math.floor(ax);i<=ax;i++){
   const u=i/ax,c=Math.sqrt(Math.max(0,1-u*u));
   const f=center+tilt*i-cupped*u*u;
   const ripple=relief*Math.sin(u*5+p.lip)+.16*Math.cos(u*10+p.shade);
   const edge=Math.round(f-ay*c+ripple),front=Math.round(f+ay*c+.76*ripple);
   const v=i+rise;
   const sun=-u*tip>.05;
   for(let j=edge;j<=front;j++){
    const dy=(j-f)/ay;
    const side=(u*.64-dy*.34)*tip;
    const surface=dy>.76?deep:side>.44&&dy<-.1?lime:jade;
    dot(g,j===edge?(sun&&Math.abs(u)<.93?warm:lime):j===front?deep:surface,v,j,1,appear);
    if(j!==edge&&j!==front){
     const ray=Math.cos(Math.atan2(dy,u)*8+p.lip*.4);
     if(ray>.65)dot(g,lime,v,j,1,.56*appear);
     if(ray<-.67)dot(g,deep,v,j,1,.34*appear);
    }
   }
   if(i>-ax&&i<ax)dot(g,shadow,v,front+1,1,(.29+up*.043)*appear);
   if(i>-ax&&last-edge>1)dot(g,lime,v,edge+1,1,.76*appear);
   last=edge;
  }
  if(r>3.2){
   dot(g,deep,rise-1,center,3,.6);
   dot(g,lime,rise,center-1,1,.84);
   if(p.shade===2)dot(g,'#ffddb0',rise-2,center-1,1,.62);
  }
 }
 static palette={s:'#8b4059',r:'#b74166',p:'#da6180',b:'#ed8898',l:'#ffa9ac',a:'#ffcdc0',w:'#ffe2c9',y:'#ffdb75',g:'#eca042',h:'#9b7951',v:'#65774a'};
 // The petal ridges are drawn deliberately at the scene's native pixel
 // scale. Each row describes the tiers visible from the shore, from
 // the nearest guard petals at the bottom to the farthest tips above.
 static forms=[
  [
   '..p..',
   '.plp.',
   '.blb.',
   'pbalp',
   'lbabp',
   'pllbp',
   '.hph.',
   '..v..'
  ],[
   '...p...',
   '..plp..',
   '.pbabr.',
   '.bllbp.',
   'plabllp',
   'baballb',
   'pblblbp',
   '.pppph.',
   '..hvh..'
  ],[
   '....p....',
   '..p.bbr..',
   '.pblllbp.',
   '.blbalbl.',
   'plbaaalbp',
   'bpllwllbl',
   'plablbblp',
   '.blpblbp.',
   '..rbbpr..',
   '...hvh...'
  ],[
   '.......p...',
   '...p..lb.p.',
   '.p.lbbalbp.',
   '.blbaballl.',
   'pballawallp',
   'blpalygalab',
   'plblalblblp',
   '.palblalbp.',
   '..rpllbpr..',
   '....hhh....'
  ],[
   '....p...p....',
   '....lp.bb..p.',
   '.p..blpap.pb.',
   '.bl.alabl.al.',
   'pblbbawalllbp',
   'bbllalyyalllb',
   '.lbalwgglabp.',
   '.pblbllbbllp.',
   '..rpllalbpr..',
   '....pbbpp....',
   '......h......'
  ],[
   '..........p....',
   '.....p...bb....',
   '..p..lplbal..p.',
   '..lb.baaabl.bp.',
   'p.balbaawlbll.b',
   '.bllalwayaalblp',
   '.plblwaygywlbl.',
   '..baalgwgllabp.',
   '.rpbbblalblbpr.',
   '...ppblalbbp...',
   '.....rpbpp.....',
   '.......h.......'
  ],[
   '...........p.....',
   '.....p....plp....',
   '.....lp..bllb.p..',
   '..p..babplalpbl..',
   '...lblaabawlalb.p',
   'p..blalwawwllalb.',
   '.lpllawyyywallbp.',
   '..llblaygyalllp..',
   '..pallbgwgbbllbp.',
   '.rrpbbllallbpppr.',
   '....rpblalbpr....',
   '......ppbrp......'
  ],[
   '...........p.......',
   '......p...bl...p...',
   '......lb.pllp..b...',
   '...p..balblalbll...',
   '...lp.lalawalab..bp',
   'p..balawawwalblplp.',
   '.lblblawyyywalllb..',
   '..balalgywgallabp..',
   '...bllbpallbblbp...',
   '.rppbblbllallbbppr.',
   '...rrppllaallppr...',
   '......rpbbppr......'
  ],[
   '............p........',
   '.......p...pl...p....',
   '.......lb..alb..b....',
   '....p..bllplal.bl....',
   '....lp.laalwalbal..bp',
   'p...bllawawwalalp.ll.',
   '.llblbalwyyyaallllp..',
   '..pballagywygalalp...',
   '...palllbalblblabp...',
   '.pppbblblallallbpppr.',
   '...rppplbaaalbpprr...',
   '......rrpblbprr......'
  ]
 ];
 static head(g,p,t,cx,cy){
  if(t<=0)return;
  const ease=this.ease,dot=this.dot;
  // Outer petals reach to either side before the inner cup opens.
  const limit=p.openForm,level=ease((t-.23)/.77)*limit;
  const n=Math.floor(level),u=level-n;
  const lo=this.forms[n],hi=this.forms[Math.min(n+1,limit)];
  const w=Math.floor(lo[0].length/2),v=Math.floor(hi[0].length/2);
  const size=(.24+.76*ease(t/.38));
  const height=Math.max(1,Math.round(size*(lo.length*(1-u)+hi.length*u)));
  const radius=Math.round((w*(1-u)+v*u)*size);
  const tilt=p.bend*(p.rank===1?-.038:p.rank===2?.04:-.079);
  const alpha=ease(t/.19);
  const point=(stamp,d,j,f)=>{
   const y=Math.min(stamp.length-1,Math.round(j*(stamp.length-1)/Math.max(1,height-1)));
   return stamp[y][d+Math.round(f*d)];
  };
  for(let j=0;j<height;j++){
   const py=j+2-height,offset=Math.round(tilt*py*size);
   for(let i=-radius;i<=radius;i++){
    const f=i/Math.max(1,radius);
    const c=point(lo,w,j,f),d=point(hi,v,j,f);
    const x=cx+offset+p.bend*i,y=cy+py;
    if(c&&c!=='.')dot(g,this.palette[c],x,y,1,alpha*(d==='.'?1-u:1));
    if(d&&d!=='.'&&d!==c)dot(g,this.palette[d],x,y,1,alpha*u);
   }
  }
 }
 static blossom(g,p,t){
  const dot=this.dot,ease=this.ease,stem=ease(t/.65);
  const h=p.length*stem,lean=p.bend*(p.rank===1?2.2:p.rank===2?3.98:2.4)*stem;
  const a=ease(t/.15),bloom=ease((t-.155)/.845);
  const light=p.tip;
  // Keep the base of each flower stem just behind the lip of its leaf.
  const root=p.rank===2?2:3;
  for(let j=root;j<=Math.round(h);j++){
   const part=Math.min(1,j/h),x=lean*part*(1.62-.62*part);
   dot(g,'#405341',x,-j,1,a);
   dot(g,'#d7b375',x-light,-j,1,.36*a);
  }
  this.head(g,p,bloom,Math.round(lean),-Math.round(h));
 }
 static reflection(g,model,t,alpha){
  // Fragment the reflected corolla along the lake's ripples. Fragments
  // appear only below the leaves, never on the bank or on a leaf itself.
  for(const p of model.pads){
   if(!p.flowerStage)continue;
   const k=Math.min(1,(model.ages[1]-p.openAt)/8.8);
   const light=alpha*this.ease((k-.45)/.47);
   if(light<=.005)continue;
   const length=p.length*this.ease(k/.65);
   const x=p.x+p.bend*(p.rank===1?2.2:p.rank===2?3.98:2.4);
   const z=p.y+length;
   const h=p.rank===1?6.4:p.rank===2?4.18:1.9;
   for(let j=0;j<5;j++){
    const phase=p.lip+3.32*j;
    const y=Math.round(z-1+2*j+.7*Math.cos(phase));
    if(y>467||y<model.patch.y+14)continue;
    const wave=.5+.5*Math.sin(t*1.018+phase);
    const dx=Math.sin(2.6+j*1.42+t*.73)*2.1;
    const w=h*(.26+.68*wave)*(1-.078*j);
    const glow=(.055+.255*wave)*light;
    this.dot(g,j===1?'#feb8a2':'#ef88a1',x+dx-w,y,1+w*1.65,glow);
    if(j%2===0)this.dot(g,'#ffceb6',x+dx+w+1.4,y,1+.21*w,.69*glow);
   }
  }
  g.globalAlpha=1;
 }
}
// The nose travels along connected glides and round bends in the plane
// of the pond. Fish share neither a clock nor a fixed circuit. A bend is
// travelled in space, not a rotation performed at a waypoint.
class KoiShoal{
 constructor(model){
  this.center=model.patch;
  this.radius=Math.min(58,Math.max(...model.pads.map(p=>Math.abs(p.x-this.center.x)+p.radius))+14);
  this.cover=model.pads.filter(p=>p.lift<1.4&&p.radius>=6.2);
  this.fish=[];
  for(let id=0;id<3;id++){
   const f={id,color:id===1?'gold':'red',seed:(model.seed^Math.imul(193737,id+3))>>>0,
    progress:0,depth:0,dive:0,bend:0,rate:0,lanes:[0,0,0],speed:6,lap:0,angle:0};
   f.swing=6.28*this.rand(f);f.phase=6.28*this.rand(f);
   f.lane=this.gate(f,id===1?1:-1,(id===0?-1:1));
   f.baseDepth=f.depth=f.lane.depth;
   this.plan(f,id===2);
   f.progress=.075+.625*this.rand(f);
   this.advance(f,0);this.fish.push(f);
  }
 }
 rand(f){f.seed=(Math.imul(f.seed,1664525)+1013904223)>>>0;return f.seed/4294967296;}
 gate(f,side,bank){
  const wide=this.rand(f);
  // Vertical positions are expressed in unprojected water coordinates.
  const span=bank<0?Math.min(21.2,(this.center.y-391.25)/.705):24;
  return {side,bank,x:side*this.radius*(.413+wide*.198),
   y:bank*(10.8+this.rand(f)*(span-10.8)),depth:.04+.19*this.rand(f)};
 }
 plan(f,bend){
  const a=f.a=f.lane;
  const b=f.b=f.lane=this.gate(f,bend?a.side:-a.side,bend?-a.bank:(this.rand(f)<.656?a.bank:-a.bank));
  f.progress=0;f.arc=bend;
  const r=()=>this.rand(f);
  f.pace=bend?5.85+2.1*r():6.8+4.2*r();f.surge=.87+.21*r();
  if(bend){
   const half=Math.abs(b.y-a.y)*.5;
   f.radius=Math.min(this.radius-1-(Math.abs(a.x)+Math.abs(b.x))*.5,
    Math.max(13.6,Math.min(22.4,half*(.94+.32*r()))));
   b.depth=f.lap%3===1?.048+.081*r():.20+.38*r();
  }else{
   // Vary both the side and length of each pass. A passage beneath a
   // nearby pad is a gentle dive within the glide, never a stop.
   f.lap++;
   const pad=this.cover.length?this.cover[Math.floor(r()*this.cover.length)]:null;
   const through=pad&&((f.lap+f.id)%3!==0);
   const target=through?(pad.y-pad.lift-this.center.y)/.705+(r()-.5)*3:(r()-.5)*17;
   const low=Math.max(-20.7,(391.55-this.center.y)/.705);
   f.bow=Math.max(-16,Math.min(16,Math.max(low+2.25,Math.min(20,target))-(a.y+b.y)*.5));
   f.under=through?.83+.11*r():.24+.4*r();
   f.skew=(r()-.5)*3.7;
  }
 }
 advance(f,h){
  // Tangents match at both ends. Subdivide by actual distance, so a
  // small bend cannot cause a step change in heading at low frame rates.
  if(h){
   const next=f.progress+f.speed*h/f.metric;
   if(next>=1){
    this.plan(f,!f.arc);
    const inlet=f.arc?Math.PI*f.radius:Math.abs(f.b.x-f.a.x);
    f.progress=(next-1)*f.metric/inlet;
   }else f.progress=next;
  }
  const a=f.a,b=f.b,t=f.progress,q=1-t,e=t*t*(3-2*t),de=6*t*q;
  let x,y,dx,dy;
  if(f.arc){
   const s=Math.sin(Math.PI*t),c=Math.cos(Math.PI*t);
   x=a.x+(b.x-a.x)*e+a.side*f.radius*s;
   y=a.y+(b.y-a.y)*.5*(1-c);
   dx=(b.x-a.x)*de+a.side*f.radius*Math.PI*c;
   dy=(b.y-a.y)*Math.PI*.5*s;
  }else{
   const h0=16*t*t*q*q,r=f.bow+f.skew*(t-.5);
   x=a.x+(b.x-a.x)*t;
   y=a.y+(b.y-a.y)*e+r*h0;
   dx=b.x-a.x;dy=(b.y-a.y)*de+r*32*t*q*(1-2*t)+f.skew*h0;
  }
  const aim=Math.atan2(dy,dx),distance=Math.hypot(dx,dy);
  if(h===0)f.angle=aim;
  const err=Math.atan2(Math.sin(aim-f.angle),Math.cos(aim-f.angle));
  const pulse=.954+.114*Math.sin(f.phase)+.046*Math.cos(f.swing*.83);
  const wanted=f.pace*pulse/(1+.34*Math.abs(err));
  f.speed+=(wanted-f.speed)*(1-Math.exp(-h*1.8));
  // The gills trail the nose, and the spine turns progressively behind
  // them. Speed and duration are not functions of the display frame rate.
  const target=Math.max(-.92,Math.min(.92,err*f.speed/3.44));
  f.rate+=(target-f.rate)*(1-Math.exp(-h*6.75));
  f.angle+=h*f.rate;
  f.bend+=(Math.max(-1,Math.min(1,f.rate*1.71))-f.bend)*(1-Math.exp(-h*3.5));
  const lag=4.7-f.id*.15;
  f.headX=this.center.x+x;f.headY=this.center.y+y*.705;
  f.x=f.headX-lag*Math.cos(f.angle);f.y=f.headY-lag*.705*Math.sin(f.angle);
  const depth=a.depth+(b.depth-a.depth)*e;
  f.baseDepth=f.arc?depth:depth+(f.under-depth)*16*t*t*q*q;
  f.depth=f.baseDepth+f.dive;
  f.phase+=h*.82*f.surge;
  f.swing+=h*(2.54+f.speed*.38+Math.abs(f.rate)*1.45)*f.surge;
  f.metric=Math.max(1,distance);
 }
 step(dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  let span=dt;
  while(span>1e-8){
   const h=Math.min(.03334,span);span-=h;
   for(const f of this.fish){
    f.previousDepth=f.depth;
    this.advance(f,h);
   }
   // See an approaching neighbour in time to swim under it. A fixed
   // yielding order prevents two converging fish from swapping lanes.
   for(const f of this.fish){
    let target=f.baseDepth;
    for(const other of this.fish){
     if(other.id>=f.id)continue;
     const dx=f.x-other.x,dy=(f.y-other.y)*1.65;
     const distance=Math.sqrt(dx*dx+dy*dy);
     if(distance>24){f.lanes[other.id]=0;continue;}
     const t=Math.min(1,(24-distance)/15);
     // Choose once on approach. A deep fish must be passed above,
     // rather than forcing both swimmers against the bottom.
     if(!f.lanes[other.id]){
      const crossing=other.arc?other.b.depth:Math.max(other.under,other.depth);
      f.lanes[other.id]=other.depth>.645||crossing>.75&&other.progress<.61?-1:1;
     }
     const under=f.lanes[other.id]>0;
     const margin=.28*t*t*(3-2*t);
     const lane=other.depth+(under?margin:-margin);
     const move=(lane-target)*t*t*(3-2*t);
     if(under?move>0:move<0)target=Math.max(.03,Math.min(.98,target+move));
    }
    const diff=target-f.depth;
    f.dive+=Math.min(.54*h,Math.max(-.51*h,diff*(1-Math.exp(-h*5.8))));
    f.depth=Math.min(.98,f.previousDepth+.48*h,
     Math.max(f.previousDepth-.45*h,f.baseDepth+f.dive));
    f.dive=f.depth-f.baseDepth;
   }
  }
 }
}
// A small transparent tile lies between moving water and the actual leaf
// silhouettes. Draw the body along a curved spine, not as a rotated sprite.
class KoiWater {
 constructor(m){
  this.left=Math.round(m.patch.x)-84;this.top=Math.round(m.patch.y)-36;
  const c=document.createElement('canvas');c.width=336;c.height=144;
  this.canvas=window.SceneSurface?window.SceneSurface.watch(c):c;
  this.g=c.getContext('2d');this.g.imageSmoothingEnabled=false;
  this.image=this.g.createImageData(336,144);
  this.clear=new Uint32Array(this.image.data.buffer);
  this.wet=this.g.createImageData(336,144);
  this.wash=new Uint32Array(this.wet.data.buffer);
  this.accum=new Float32Array(336*144*4);
  this.depth=new Uint8Array(336*144);this.cells=new Uint32Array(336*144);
  this.used=new Uint32Array(336*144);this.count=0;
  this.order=[];
 }
 paint(f,age){
  const t0=Math.max(0,Math.min(1,(age-4-f.id*2.9)/5.3));
  const z=f.depth,a=t0*t0*(3-2*t0)*(.988-.105*z-.62*z*z);
  if(a<.012)return;
  const projection=.705,body=.80*(f.id===0?23.6:f.id===1?22.8:21.8)*(1-.36*z);
  const cx=(f.x-this.left)*2,cy=(f.y-this.top)*2;
  const ca=Math.cos(f.angle),sa=Math.sin(f.angle),scale=1/(body*2);
  const loX=Math.max(0,Math.floor(cx-body*1.60)),hiX=Math.min(335,Math.ceil(cx+body*1.60));
  const loY=Math.max(0,Math.floor(cy-body*1.24)),hiY=Math.min(143,Math.ceil(cy+body*1.24));
  const gold=f.color==='gold',data=this.image.data,second=f.id===2;
  const stroke=.5+.5*Math.cos(f.swing*.76+f.id),push=Math.sin(f.swing-.74);
  const swish=.084+.065*Math.min(1,f.speed/9);
  const sparkle=Math.sin(f.swing*.39+f.id);
  const water=.024+.53*z*z;
  // Articulate the tail about its base. The fork is cut perpendicular
  // to the last part of the spine even on a tight turn, keeping both
  // lobes the same length and preventing clipped, detached end pixels.
  const joint=.719;
  const tip=.005*push+joint*joint*(swish*Math.sin(f.swing-joint*5.8)+f.bend*.235);
  const dir=Math.atan2(.005*push+swish*Math.sin(f.swing-5.8)+f.bend*.235-tip,1-joint);
  const tx=Math.cos(dir),ty=Math.sin(dir);
  for(let j=loY;j<=hiY;j++){
   const dy=(j+.5-cy)*scale/projection;
   for(let i=loX;i<=hiX;i++){
    const dx=(i+.5-cx)*scale;
    const t=.396-(dx*ca+dy*sa);
    if(t<0||t>1.04)continue;
    // A quiet head and a travelling S-bend. The caudal fork trails
    // the narrow peduncle and the two breast fins feather independently.
    const phi=f.swing-t*5.8,bend=swish*Math.sin(phi)+f.bend*.235;
    const arc=.005*push+t*t*bend;
    const across=dy*ca-dx*sa-arc;
    if(Math.abs(across)>.265)continue;
    // Measure fin width across the curved spine rather than along
    // a screen row. Even the inside lobe stays joined at full bend.
    const slope=t*(2*bend-t*5.8*swish*Math.cos(phi));
    const v=across/Math.sqrt(1+slope*slope*.78),side=Math.abs(v);
    const width=t<.084?.012+.061*Math.sqrt(1-((t-.084)/.084)**2):
     t<.265?.073+.023*Math.sin((t-.084)*8.68):
     t<.469?.096-.022*((t-.265)/.204)**1.53:
     t<.68?.074-.042*(t-.469)/.211:
     t<.782?.032-.005*(t-.68)/.102:0;
    const rise=dy*ca-dx*sa-tip;
    const fan=((t-joint)*tx+rise*ty)/(1-joint);
    const lobe=Math.abs(rise*tx-(t-joint)*ty);
    const rim=.03+fan*(.075+.019*fan);
    const notch=Math.max(0,fan-.545)*.149;
    const tail=fan>-.033&&fan<=1&&lobe<rim&&lobe>=notch;
    const splay=.052+.039*stroke+Math.sign(v)*.017*f.bend;
    const fin=t>.19&&t<.444&&side>.058&&side<.087+splay&&
     ((t-.262-(side-.087)*1.08)/.070)**2+((side-.087)/splay)**2<1;
    const rear=t>.483&&t<.625&&side>.036&&side<.081&&
     ((t-.533-(side-.048)*1.12)/.045)**2+((side-.049)/.036)**2<1;
    const at=(j*336+i)*4;
    if(side>=width&&!tail&&!fin&&!rear){
     if(t>.02&&t<.755&&side-width<.044&&!data[at+3]){
      data[at]=56;data[at+1]=44;data[at+2]=75;
      data[at+3]=(1-(side-width)/.044)*103*a;
      if(data[at+3]){this.depth[at>>2]=z*255;this.cells[this.count++]=at;}
     }
     continue;
    }
    const shade=side/Math.max(.012,width);
    let r=250,green=gold?159:45,b=gold?18:34,alpha=a;
    let light=-46*shade*shade-170*v;
    if((fin||tail||rear)&&side>=width){
     // Fine translucent cream tips and darker fin rays.
     const ray=(lobe-notch)/Math.max(.012,rim-notch);
     const vein=tail?ray>.66||ray<.185:t<.272+side*.86;
     alpha*=tail?.76+.082*ray:rear?.56:.67;
     if(gold){r=252;green=vein?184:138;b=vein?55:10;}
     else if(second&&tail){r=246;green=vein?204:95;b=vein?151:69;}
     else{r=254;green=vein?211:161;b=vein?181:117;}
     light=tail?-19+16*ray:4;
     if(tail){
      // The outer fin rays pick up a thin crescent of the sky light.
      green-=14*(1-fan);b-=20*(1-fan);
      light+=9*Math.cos(ray*14.6)*fan;
     }
    }else{
     const gleam=shade<.31&&t>.12&&t<.61;
     if(gold){
      // The paired rows of scales glint at different points in the stroke.
      const scaleRow=Math.floor(shade*3);
      const fleck=Math.cos(t*103+scaleRow*2.65+v*10+sparkle*.67);
      green+=gleam?38:9;b+=gleam?48:7;
      if(t>.173&&t<.642&&shade<.79&&fleck>.18){green+=39;b+=67;light+=9;}
      if(t<.128){green+=25;b+=21;}
     }else{
      // Two individual patterns. The cheek, dorsal saddles and flanks
      // share soft-edged islands of pigment instead of transverse bands.
      const wave=v+.011*Math.sin(t*47+f.id)+.006*Math.sin(t*84-1.7);
      const lacquer=second?
       (t-.14)**2+1.19*(wave+.014)**2<.0094||
       (t-.352)**2+.87*(wave-.046)**2<.014||
       (t-.468)**2+2.09*(wave-.011)**2<.0082||
       (t-.666)**2+2.17*(wave+.028)**2<.0038:
       (t-.151)**2+.73*(wave+.01)**2<.0089||
       (t-.213)**2+1.92*(wave-.057)**2<.0042||
       (t-.379)**2+.98*(wave+.042)**2<.0097||
       (t-.523)**2+1.14*(wave-.061)**2<.0045||
       (t-.619)**2+1.86*(wave-.012)**2<.0049;
      if(!lacquer){r=255;green=239;b=211;}
      else if(second){r=241;green=48;b=48;}
      else{r=255;green=54;b=31;}
      if(second&&((t-.321)**2+(wave+.047)**2<.0015||(t-.534)**2+(wave-.014)**2<.00104)){r=74;green=43;b=49;}
      if(gleam){green+=17+11*sparkle;b+=19;}
     }
     // Round muzzle, paired eyes at the cheeks, narrow dorsal ridge.
     if(t>.074&&t<.122&&side>.047){r=49;green=28;b=39;light=0;}
     else if(t<.035)light-=16;
     else if(t>.311&&t<.626&&Math.abs(v+.008)<.01){light+=13;b+=17;}
    }
    if(!data[at+3])this.cells[this.count++]=at;
    this.depth[at>>2]=z*255;
    data[at]=(r+light)*(1-water)+78*water;
    data[at+1]=(green+light)*(1-water)+82*water;
    data[at+2]=(b+.70*light)*(1-water)+128*water;
    data[at+3]=alpha*255;
   }
  }
 }
 // Subsurface scattering. All kernels are normalised; no canvas readback,
 // CSS filter or copying of the full lake. Only occupied samples contribute.
 static blurTable(){
  if(this.taps)return this.taps;
  const bank=new Float32Array(13*16*7);
  for(let level=0;level<=12;level++)for(let shift=0;shift<16;shift++){
   const sigma=.465+1.05*level/12,offset=(level*16+shift)*7;
   let total=0;
   for(let k=0;k<7;k++){
    const d=k-3-(shift-8)/16;
    total+=bank[offset+k]=Math.exp(-.5*d*d/(sigma*sigma));
   }
   for(let k=0;k<7;k++)bank[offset+k]/=total;
  }
  return this.taps=bank;
 }
 refract(lake,t){
  const {table,sun}=lake.field,src=this.image.data,dst=this.wet.data;
  const accum=this.accum,used=this.used,taps=KoiWater.blurTable();
  const a=Math.cos(t*1.54),b=-Math.sin(t*1.54),c=Math.cos(t*2.12),d=Math.sin(t*2.12),
        e=Math.cos(t*2.83),f=-Math.sin(t*2.83),u=Math.cos(t*.82),v=-Math.sin(t*.82);
  let n=0;
  this.wash.fill(0);
  // Identical normals to LakeSurface.fieldAt, including the water right
  // beside a leaf. Leaf coverage is applied after light diffusion.
  for(let i=0;i<this.count;i++){
   const at=this.cells[i],p=at>>2,x=p%336,y=p/336|0,z=this.depth[p]/255;
   const row=this.top+(y>>1)-LakeSurface.top,col=Math.floor((this.left+(x>>1))/3);
   if(row<0||row>=128||col<0||col>=320)continue;
   const j=row*320+col,k=j*8;
   const first=table[k]*a+table[k+1]*b,second=table[k+2]*c+table[k+3]*d,
    third=table[k+4]*e+table[k+5]*f,fourth=table[k+6]*u+table[k+7]*v;
   const wave=first+second+third+fourth;
   const crest=wave*.83+(table[k+3]*c-table[k+2]*d)*.7+.26*fourth;
   const sx=(first-second+third*.77-fourth*1.45)*(.37+1.05*z);
   const sy=wave*(.73+1.85*z);
   const ix=Math.floor(sx+.5),iy=Math.floor(sy+.5);
   const base=(Math.round(z*12)*16+8);
   const xk=(base+Math.floor(16*(sx-ix)))*7,yk=(base+Math.floor(16*(sy-iy)))*7;
   const light=crest*(12+sun[j]*6),lum=Math.max(0,crest-.235)*sun[j];
   const alpha=src[at+3]*(.92-.235*z-.26*lum);
   // The surface pass reserves a generous margin around every leaf.
   // In that margin use the same reflected sky and ripple normal as the
   // open water. The real leaf silhouettes are cut out after scattering.
   const veil=(1-lake.free[j])*(.156+.061*sun[j]+.026*z);
   const sample=((row+Math.round(wave*1.9))*960+this.left+(x>>1)+Math.round(sx*2))*4;
   const r=src[at]+light+veil*(lake.ref[sample]-src[at]);
   const g=src[at+1]+light*.85+veil*(lake.ref[sample+1]-src[at+1]);
   const h=src[at+2]+light*.65+3+veil*(lake.ref[sample+2]-src[at+2]);
   const start=at+((iy-3)*336+ix-3)*4;
   for(let yy=0;yy<7;yy++){
    const wy=alpha*taps[yk+yy];
    if(wy<.065)continue;
    let q=start+yy*1344;
    for(let xx=0;xx<7;xx++,q+=4){
     const m=wy*taps[xk+xx];if(m<.028)continue;
     if(accum[q+3]===0)used[n++]=q;
     accum[q]+=m*r;accum[q+1]+=m*g;accum[q+2]+=m*h;accum[q+3]+=m;
    }
   }
  }
  for(let i=0;i<n;i++){
   const k=used[i],aa=accum[k+3];
   dst[k]=accum[k]/aa;dst[k+1]=accum[k+1]/aa;dst[k+2]=accum[k+2]/aa;dst[k+3]=aa;
   accum[k]=accum[k+1]=accum[k+2]=accum[k+3]=0;
  }
  return this.wet;
 }
 render(eco,mask,lake,time=0){
  const {model:m,layers}=eco,maskX=this.left,y=this.top,g=this.g;
  const sourceX=maskX-eco.pondOffset;
  this.count=0;this.clear.fill(0);
  const a=this.order;a.length=0;
  for(const f of m.shoal.fish)a.push(f);
  a.sort((u,v)=>v.depth-u.depth);
  for(const f of a)this.paint(f,m.ages[1]);
  g.putImageData(lake?this.refract(lake,time):this.image,0,0);
  if(lake?.waterImage){
   // A final, sharply focused reflection crosses fins and scales.
   g.globalCompositeOperation='source-atop';g.globalAlpha=.27;
   g.drawImage(lake.waterImage,maskX,y-LakeSurface.top,168,72,0,0,336,144);
   g.globalAlpha=1;
  }
  g.globalCompositeOperation='destination-out';
  g.drawImage(layers[1],sourceX,y,168,72,0,0,336,144);
  g.drawImage(layers[2],sourceX,y,168,72,0,0,336,144);
  if(mask){
   g.globalCompositeOperation='destination-in';
   g.drawImage(mask,maskX,0,168,1,0,0,336,144);
  }
  g.globalCompositeOperation='source-over';
 }
}

class SeasonEcosystem {
 constructor(world,shared){this.pondOffset=0;this.model=new SeasonGrowth(undefined,world.plantRegion);this.dirty=new Set();this.markDirty=e=>this.dirty.add(e.kind);this.layers=Array.from({length:3},()=>world.makeCanvas(true));this.contexts=this.layers.map(c=>c.getContext('2d'));this.autumnLayers=shared||this.makeAutumn(world);this.verge=new SpringVerge(this.contexts[0],shared?.petals);this.autumnLayers.petals=this.verge.sprites;this.vergeStamp=0;this.pondStamp=0;}
 makeAutumn(world){
  const original=world.palettes[2].getContext('2d').getImageData(0,0,960,540).data;
  const layers=[0,1,2].map(()=>world.makeCanvas(true)),images=layers.map(c=>c.getContext('2d').createImageData(960,540));
  const [first,second,last]=images.map(im=>im.data);
  for(let y=292;y<540;y++)for(let x=0;x<960;x++){
   const mask=world.vegetationMask[y*960+x];if(mask<.001)continue;
   const i=(y*960+x)*4,l=original[i]*.25+original[i+1]*.55+original[i+2]*.2,near=y>469;
   const canopy=world.noise(x/(near?16:12),y/7+8),sun=world.noise(x/32,y/22-3);
   const glow=canopy*26+sun*25+world.random(i*.011)*14-26;
   const h=l+(near?.95:.57)*glow+(l-67)*(near?.14:.4);
   const warmth=(Math.max(0,canopy-.54)*1.93)**1.5,red=warmth*18,green=warmth*12,blue=near?5:15;
   first[i]=28+h*.78+red;first[i+1]=20+h*.64-green;first[i+2]=20+h*.38+blue;
   second[i]=43+h*1.18+red;second[i+1]=16+h*.86-green;second[i+2]=17+h*.285+blue;
   last[i]=27+h*.83+red;last[i+1]=16+h*.53-green;last[i+2]=18+h*.36+blue;
   first[i+3]=second[i+3]=last[i+3]=Math.round(Math.min(1,mask*(.94+.37*sun))*(near?228:199));
  }
  layers.forEach((c,i)=>c.getContext('2d').putImageData(images[i],0,0));
  return layers;
 }
 step(dt,clock){
  const dirty=this.dirty;dirty.clear();this.model.step(dt,clock.weights,clock.snow,clock.ice,this.markDirty,clock.touring);
  const now=Math.min(300,Math.floor(this.model.ages[0]*3));
  if(this.vergeStamp!==now){dirty.add('sprout');this.vergeStamp=now;}
  else dirty.delete('sprout');
  // Between biological milestones update fine changes in the curled lip,
  // stem and petals at most eight times a second. Mature pads stay cached.
  const pond=Math.min(this.model.pondEnd,this.model.ages[1]),stamp=Math.floor(pond*8);
  if(stamp!==this.pondStamp){
   if(this.model.pads.some(p=>p.stage&&p.stage<16))dirty.add('pad');
   if(this.model.pads.some(p=>p.flowerStage&&p.flowerStage<12))dirty.add('lotus');
   this.pondStamp=stamp;
  }
  if(!dirty.size)return;
  this.repaint(dirty,false);
 }
 // The two transparent layers stay in tile coordinates even during a pan.
 framePond(left,width){
  const resize=this.model.framePond(left,width);
  const center=Math.round(this.model.patch.x);
  this.pondOffset=center-480;
  if(this.pond)this.pond.left=center-84;
  if(resize||!this.framed)this.repaint(['pad','lotus']);
  this.framed=true;
 }
 drawPond(g){
  for(let i=1;i<3;i++)g.drawImage(this.layers[i],396,343,168,137,396+this.pondOffset,343,168,137);
 }
 repaint(kinds=['sprout','pad','lotus'],force=true){
  // Replace the old pose, including transparent pixels. Never accumulate buds or shadows.
  for(const kind of kinds){
   if(kind==='sprout'){
    this.verge.draw(this.contexts[0],this.model,force);
    continue;
   }
   const index=kind==='pad'?1:2;
   this.contexts[index].clearRect(0,343,960,137);
   const plants=this.model.pads.slice().sort((a,b)=>a.y-b.y);
   for(const p of plants){
    const stage=p[kind==='lotus'?'flowerStage':'stage'];
    if(stage)this.paint({p,stage,kind});
   }
  }
 }
 paint({p,stage,kind}){
  const pad=kind==='pad',g=this.contexts[pad?1:2];
  const age=this.model.ages[1],born=pad?p.birth:p.openAt;
  const t=Math.max(0,Math.min(1,Math.max((stage-1)*.8,age-born)/(pad?12:8.8)));
  g.save();g.translate(p.x-this.pondOffset,p.y);
  if(pad)WaterLotus.leaf(g,p,t);
  else WaterLotus.blossom(g,p,t);
  g.restore();
 }
 draw(g,c){const w=c.weights,a=this.model.autumn;if(w[2]>.001){g.globalAlpha=w[2]*.34;g.drawImage(this.autumnLayers[0],0,0);g.globalAlpha=w[2]*(.18+.82*Math.min(1,a/.61));g.drawImage(this.autumnLayers[1],0,0);if(a>.55){g.globalAlpha=w[2]*((a-.55)/.45)*.56;g.drawImage(this.autumnLayers[2],0,0);}}const alphas=[c.bloom*(1-c.snow),c.summer*(1-c.ice),c.summer*(1-c.ice)];for(let i=0;i<3;i++)if(alphas[i]>.005&&(!this.framed||i===0)){g.globalAlpha=alphas[i];g.drawImage(this.layers[i],0,0);}g.globalAlpha=1;}
 get signature(){return this.vergeStamp+':'+this.pondStamp+':'+this.model.revision+':'+Math.round(this.model.autumn*100);}
}
if(typeof module!=='undefined')module.exports={SeasonGrowth};else{window.SeasonGrowth=SeasonGrowth;window.SeasonEcosystem=SeasonEcosystem;}

