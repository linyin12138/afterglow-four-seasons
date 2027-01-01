'use strict';
// A small, finite lakeside display. Times are breaks, not launch times.
// Let the first shell fall away before the answer, breathe between phrases,
// and finish with long gold threads instead of a cut to black.
class LakeFireworks {
 static duration=76;
 static quiet=28;
 static lift=32;
 static reveal=36.5;
 // Keep the choreography keyed by cue. Actual seconds are shared by the
 // sky, water, sound and the camera. The ascent always runs in real time.
 static time(cue){
  if(cue===41.91)return 68.60;
  if(cue===21.39)return this.reveal;
  if(cue>=50)return cue+12;
  if(cue<7.13)return cue;
  return Math.round((8.88+(cue-7.13)*1.10+(cue>21.39?12:0))*1000)/1000;
 }
 static pace={crown:1.36,peony:1.50,ring:1.31,plume:1.48,palm:1.42,brocade:1.22,
  bees:1.47,stars:1.55,lace:1.23,orchid:1.41,willow:1.26,spray:1.35,rain:1.18,tide:1.29};
 static score=[
 // Opening: one high shell, its slow silver inner flowers, then an answer
 // from both banks. Distances are independent of the shell's calibre.
  [ 2.56,.451,.502,148,'crown',  0, .018,1.00],
  [ 7.13,.306,.568,102,'palm',   3, .098,1.15],
  [ 7.48,.457,.402,110,'plume',  1,-.042,1.93],
  [ 7.72,.696,.522, 97,'palm',   3,-.088,1.09],
  [ 8.01,.149,.437, 94,'plume',  0, .033,1.65],
  [ 8.27,.853,.386,102,'plume',  1,-.061,1.76],
  [ 8.54,.591,.304,105,'bees',   3,-.013,1.36],
  [ 8.91,.466,.412,129,'peony',  0,-.043,1.02],
 // Hundreds of points launch in groups at different angles. Each cluster
 // of lightweight stars inherits motion from an actual individual carrier.
  [11.85,.492,.466,144,'stars',  0, .012,1.03],
  [14.56,.262,.434,102,'peony',  1,-.071,1.68],
  [14.89,.773,.507, 93,'peony',  1, .049,1.62],
  [15.15,.534,.428,136,'willow', 3,-.034,1.00],
  [15.74,.382,.391, 88,'bees',   0, .037,1.93],
  [16.11,.107,.538, 84,'orchid', 2, .075,1.32],
  [16.38,.892,.495, 87,'orchid', 0,-.052,1.39],
  [16.39,.224,.591, 88,'spray',  3, .104,1.21],
  [16.65,.779,.583, 94,'spray',  3,-.107,1.30],
 // Shore chase: low crossing fans and counter-moving trails.
  [18.87,.457,.482,103,'lace',   1, .053,1.87],
  [19.45,.342,.627, 95,'spray',  0, .116,1.26],
  [19.83,.659,.565, 95,'spray',  1,-.117,1.08],
  [20.23,.195,.437, 78,'bees',   0, .106,1.41],
  [20.43,.825,.424, 81,'bees',   1,-.084,1.56],
  [21.39,.508,.461,146,'ring',   1,-.035,1.00],
  [23.46,.287,.541, 74,'plume',  3, .103,1.43],
  [23.72,.514,.481,115,'orchid', 0, .038,1.13],
  [24.02,.755,.505, 82,'plume',  3,-.108,1.28],
 // Interleaved shells from three distances. The bright late sparks stay
 // on screen as the next lift passes the fading, drifting smoke.
  [25.15,.227,.461, 95,'palm',   3, .053,1.28],
  [25.54,.767,.492, 98,'palm',   3,-.034,1.27],
  [25.87,.623,.296,104,'peony',  0,-.057,1.69],
  [26.18,.343,.372, 84,'peony',  1, .076,1.64],
  [26.75,.491,.445,118,'stars',  2, .002, .97],
  [27.34,.792,.598, 76,'stars',  0,-.106,1.42],
  [27.86,.221,.518, 85,'stars',  1, .112,1.31],
  [29.79,.134,.530, 84,'rain',   3, .076,1.46],
  [30.14,.365,.445, 92,'rain',   3, .036,1.19],
  [30.49,.596,.388, 91,'rain',   3,-.022, .99],
  [30.91,.821,.514, 86,'rain',   3,-.086,1.39],
  [31.17,.552,.398,136,'lace',   1, .019,1.20],
  [31.72,.312,.467, 78,'bees',   0, .031,1.46],
  [32.16,.735,.537, 74,'bees',   2,-.046,1.51],
 // One breath before the long coda. Keep distinct dark lanes of sky.
  [35.49,.377,.436, 94,'plume',  3, .063,2.06],
  [35.78,.654,.387, 98,'plume',  3,-.065,1.84],
  [36.11,.182,.557, 78,'stars',  1, .113,1.37],
  [36.43,.803,.523, 80,'stars',  0,-.124,1.34],
  [36.81,.537,.385,100,'peony',  1,-.035,1.76],
  [37.33,.475,.445,143,'tide',   2, .004,1.05],
  [37.92,.274,.482, 85,'spray',  3, .107,1.29],
  [38.08,.723,.491, 78,'spray',  3,-.114,1.25],
  [38.52,.171,.436, 81,'peony',  0, .048,1.54],
  [38.83,.321,.470,110,'brocade',3,-.043,1.12],
  [39.04,.824,.458, 86,'peony',  1,-.034,1.61],
  [39.23,.696,.498,108,'brocade',3, .021,1.16],
  [39.72,.533,.392,102,'plume',  0,-.018,1.93],
  [39.99,.213,.473, 81,'stars',  1, .069,1.38],
  [40.15,.803,.531, 79,'stars',  2,-.087,1.34],
  [40.30,.374,.403,117,'lace',   3, .017,1.32],
  [40.57,.616,.449,110,'lace',   1,-.041,1.26],
  [40.66,.378,.513, 85,'bees',   0, .077,1.49],
  [40.88,.670,.521, 85,'bees',   1,-.062,1.45],
  [41.12,.163,.441,116,'orchid', 0, .081,1.05],
  [41.28,.847,.431,120,'orchid', 1,-.081,1.08],
  [41.57,.322,.527,103,'palm',   2, .045,1.09],
  [41.64,.690,.492,108,'palm',   2,-.054,1.06],
  [50.12,.538,.478,148,'crown',  0,-.026,1.02],
  [41.91,.497,.493,148,'willow', 3, .005, .98]
 ].map(([cue,...args])=>[this.time(cue),...args,cue]);
 // Chasing volleys. Times here are absolute. Stagger banks in depth as
 // well as in time. Leave the centre clear for the large hanging breaks.
 static volleys=[
  // first gathering: a high answer from each side, then a tightening fan
  [15.83,2,.37,.19,.81, 94,1.63,'plume',0],
  [21.47,3,.41,.13,.87,105,1.57,'peony',1],
  [23.06,3,.185,.28,.72,103,1.19,'palm',3],
  // second act: pairs, a sweep, then two counter-running waves
  [39.38,2,.21,.155,.845,115,1.49,'peony',0],
  [40.68,3,.254,.311,.689,112,1.36,'spray',1],
  [43.43,4,.238,.907,.093,104,1.39,'orchid',0],
  [46.04,3,.38,.174,.826,123,1.50,'ring',2],
  [48.71,4,.29,.07,.93,102,1.33,'plume',1],
  [51.57,4,.194,.843,.157,103,1.39,'peony',0],
  [53.72,3,.24,.136,.864,117,1.44,'stars',1],
  [55.61,4,.24,.09,.91,116,1.48,'palm',3],
  [57.68,5,.18,.882,.118,116,1.36,'peony',1],
  [58.84,4,.12,.207,.793,100,1.31,'spray',0]
 ];
 // Low-firing fans on different banks share the same projection.
 static fans=[
  [ 9.87,3,.82,'wave',3,1.21],[13.74,3,.87,'fan',1,1.37],
  [17.8,5,1.16,'cross',3,1.23],[18.48,5,1.04,'cross',1,.99],
  [20.67,4,.83,'wave',3,1.28],[23.82,3,1.25,'fan',3,1.09],[29.92,4,.88,'wave',1,1.18],[31.53,5,1.05,'cross',3,.98],
  [28.77,5,.98,'wave',3,1.19],
  [34.39,5,.71,'wave',0,1.23],[35.02,5,1.04,'wave',3,.99],
  [37.25,5,1.09,'cross',2,1.16],[38.12,5,1.16,'cross',3,1.01],
  [40.91,5,.94,'fan',2,1.27],[41.27,5,.74,'fan',3,.99],[42.31,5,1.14,'wave',3,1.09]
 ].map(([cue,...args])=>[this.time(cue),...args]);
 // Dusk, far water, stars, complementary stars, inner pistil, gold,
 // and ambient daylight beside the solar disc and its path on the lake.
 static gold=[255,107,8];
 // The same two spectra drive the powder, hot smoke and reflected light.
 // Orchestrate by launch bank and phrase, not by random seed. Each colour
 // has a dominant line; complementary traces stay on separate carriers.
 static dyes=[
  [255,3,26],[0,253,150],[255,88,3],[12,78,255],
  [255,4,127],[0,203,255],[255,159,8],[113,16,255]
 ];
 // Screen-space emission bands. Silver is much less intense per channel
 // than a single spectral line. Reserve the full hot whites for ignition.
 static pigments={
  straw:[239,146,33], brass:[230,111,17], copper:[203,66,13], bronze:[188,78,20],
  honey:[205,123,50], silver:[112,132,163], pearl:[151,117,82], ice:[84,126,202],
  scarlet:[236,14,15], garnet:[208,20,33], rose:[220,45,64], lilac:[143,64,218],
  azure:[31,89,225], jade:[16,187,92], sea:[24,152,163], violet:[94,39,196]
 };
 // The small shells' dyes share a little incandescent light. Balance
 // luminance once per dye so mint doesn't wash out lilac at a crossing.
 static rainbow=['rose','copper','straw','jade','sea','azure','lilac'].map(name=>{
  const [r,g,b]=this.pigments[name];
  const gain=134/(.28*r+.56*g+.16*b+40);
  return [(r+40)*gain,(g+40)*gain,(b+40)*gain];
 });
 static pair(sh){
  const left=sh.x<.5,mid=Math.abs(sh.x-.5)<.12,t=sh.at,d=this.dyes;
  const {straw,brass,copper,bronze,honey,silver,pearl,ice,scarlet,garnet,rose,lilac,azure,jade,sea,violet}=this.pigments;
  if(sh.solo||sh.last)return [d[2],d[3]];
  if(sh.wait)return [d[0],d[1]];
  if(sh.type==='tide')return [d[5],d[0]];
  if(sh.type==='bees'&&t<14)return [d[1],d[5]];
  if(sh.type==='peony'&&t<14)return [d[0],d[5]];
  if(sh.type==='spray'&&mid&&t>40&&t<42)return [d[6],d[4]];
  // Compose by phrase, not mirrored pink and cyan banks. The secondary
  // metal is generally seen in tips and pistils, never a screen filter.
  if(t<28){
   switch(sh.type){
    case 'palm':return t<15?[straw,left?garnet:azure]:[brass,pearl];
    case 'plume':return mid?[garnet,honey]:t<12?[copper,straw]:[pearl,left?lilac:rose];
    case 'peony':return mid?[scarlet,straw]:left?[jade,pearl]:[rose,honey];
    case 'bees':return [straw,left?azure:rose];
    case 'stars':return [rose,brass];
    case 'orchid':return [honey,left?rose:violet];
    case 'spray':return left?[azure,ice]:[copper,scarlet];
    case 'lace':return [brass,azure];
   }
  }
  if(t<51){
   switch(sh.type){
    case 'spray':return [brass,pearl];
    case 'palm':return [bronze,straw];
    case 'plume':return t<45?[honey,rose]:[copper,brass];
    case 'peony':return left?[sea,ice]:[garnet,pearl];
    case 'orchid':return mid?[scarlet,brass]:[copper,ice];
    case 'stars':return mid?[sea,brass]:[straw,left?azure:garnet];
    case 'rain':return [ice,honey];
    case 'ring':return mid?[jade,straw]:[lilac,honey];
    case 'lace':return [azure,straw];
    case 'bees':return [lilac,ice];
   }
  }
  switch(sh.type){
   case 'stars':return mid?[honey,ice]:t>55?[honey,azure]:[bronze,garnet];
   case 'peony':return t<54?mid?[scarlet,straw]:[honey,garnet]:
    t<57?[ice,honey]:mid?[scarlet,pearl]:left?[jade,straw]:[garnet,honey];
   case 'plume':return [copper,straw];
   case 'palm':return t<57?[honey,pearl]:[ice,copper];
   case 'spray':return mid?[silver,brass]:[copper,pearl];
   case 'brocade':return left?[honey,ice]:[brass,rose];
   case 'lace':return left?[azure,brass]:[honey,rose];
   case 'bees':return [pearl,left?sea:rose];
   case 'orchid':return [honey,ice];
  }
  return [brass,azure];
 }
 static spectra(sh,world,x){
  const base=this.tone(world,x,sh.ink);
  const [pigment,accent]=sh.spectrum;
  return [pigment.map((v,i)=>v*(.84+.16*base[i]/255)),accent];
 }
 static colours=[
  [[16,15,41],[38,20,50],[255,34,86],[109,68,255],[255,145,63],this.gold,[182,90,104],[157,71,110],[1,4,16],[9,29,81],[89,29,76]],
  [[ 4,16,41],[ 5,33,54],[ 26,246,173],[41,107,255],[255,87,48],this.gold,[228,119,102],[214,103,108],[1,5,16],[4,37,83],[16,65,110]],
  [[22,12,38],[40,21,39],[255,73, 18],[255, 24, 54],[255,151,45],this.gold,[195,79,82],[184,63,86],[1,2,12],[16,22,68],[123,49,28]],
  [[ 7,15,41],[18,30,59],[51,128,255],[138,60,255],[107,193,255],this.gold,[156,100,140],[137,93,157],[2,5,21],[14,31,84],[60,86,126]]
 ];
 static bankY=338;
 static horizon=280;
 static plane(z=1){
  // The projection of ground level approaches the horizon with distance.
  const inv=1/z,bank=this.horizon+(this.bankY-this.horizon)*inv;
  const air=Math.exp(-.44*(z-1))*Math.pow(inv,1.43);
  return {z,inv,bank,air};
 }
 static ease(t){return t<=0?0:t>=1?1:t*t*(3-2*t)}
 static random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 }
 constructor(reduced=false){
  this.reduced=reduced;this.active=false;this.stopping=false;
  this.elapsed=0;this.shots=[];this.jets=[];this.resetSurfaces();
 }
 // All motion is a function of elapsed *scene* time. No timers, external
 // assets, or Math.random calls inside the paint loop.
 start(seed=(Math.random()*4294967296)>>>0){
  if(this.active){this.stopping=false;return}
  this.seed=seed;
  const random=LakeFireworks.random(seed);
  this.elapsed=0;this.duskAge=0;this.active=true;this.stopping=false;this.mix=1;
  this.viewWidth=0;this.reframeUntil=-1;
  this.wind=(random()<.5?-1:1)*(2.6+random()*2.7);
  this.jets=LakeFireworks.fans.map(([start,n,power,mode,ink,z])=>({start,n,power,mode,ink,...LakeFireworks.plane(z),camera:null}));
  this.shots=LakeFireworks.score.map(([at,x,y,r,type,ink,dx,z,cue],i)=>{
   const solo=type==='crown',stretch=LakeFireworks.pace[type],wait=cue===21.39?2:0;
   // The last tide carrier breaks later than the ordinary clusters.
   // Keep its interval alive through the final daughter and reflected glint.
   const life=solo?5.66:type==='willow'?5.25:type==='palm'?3.19:type==='tide'?4.72:3.98;
   const up=wait?LakeFireworks.reveal-LakeFireworks.lift-wait:i===LakeFireworks.score.length-1?1.3:1.17+(1-y)*1.13+r*.0015;
   return {at,start:at-up-wait,up,wait,x:x+(random()-.5)*.024,y:y+(random()-.5)*.029,r,type,ink,dx,...LakeFireworks.plane(z),
    seed:(random()*4294967296)>>>0,spin:random()*6.28,solo,cue,stretch,life,duration:life*stretch,
    last:i===LakeFireworks.score.length-1,camera:null,stars:null,splits:null};
  });
  for(const [onset,n,dt,left,right,radius,depth,type,tone] of LakeFireworks.volleys){
   for(let i=0;i<n;i++){
    const u=i/(n-1),h=Math.sin(u*Math.PI);
    const x=left+(right-left)*u,at=+(onset+i*dt).toFixed(3);
    const y=.418+.173*(1-h)+.084*Math.sin(onset*3+i*2.43);
    const z=depth+.15*Math.sin(3.46*i+onset),r=radius*(.93+.14*h);
    const up=1.17+(1-y)*1.13+r*.0015,life=3.98,stretch=LakeFireworks.pace[type];
    this.shots.push({at,start:at-up,up,wait:0,x,y,r,type,ink:tone===3?3:(tone+i)%3,
     dx:(.5-x)*.14,...LakeFireworks.plane(z),seed:(random()*4294967296)>>>0,spin:random()*6.28,
     cue:at,extra:true,solo:false,life,stretch,duration:life*stretch,last:false,camera:null,stars:null,splits:null});
   }
  }
  for(const shot of this.shots)shot.spectrum=LakeFireworks.pair(shot);
  this.shots.sort((a,b)=>a.start-b.start);
 }
 finish(){
  this.releaseProjection();
  this.active=this.stopping=false;this.shots=[];this.jets=[];this.elapsed=0;
  this.mix=this.dim=this.intensity=0;this.lights.length=0;
 }
 stop(cancelFuse=false){
  if(!this.active||this.stopping)return;
  // A tap may land between the final orientation check and the first
  // simulation step. Until ignition there is no radiance to fade out.
  if(cancelFuse&&this.elapsed<this.shots[0].start){this.finish();return}
  this.stopping=true;this.stopTime=this.elapsed;
 }
 step(dt,camera){
  if(!this.active||!Number.isFinite(dt)||dt<0)return false;
  this.elapsed+=dt;
  if(LakeFireworks.duration-this.elapsed<1e-9)this.elapsed=LakeFireworks.duration;
  if(this.stopping)this.mix=Math.max(0,this.mix-dt/.72);
  else{
   this.mix=Math.min(1,this.mix+dt/.48);
   // Withdrawing in the opening second must never make the sky darker.
   this.duskAge=Math.min(this.elapsed,this.duskAge+dt*1.55);
  }
  if(this.mix<1e-9||this.elapsed>=LakeFireworks.duration){
   this.finish();return true;
  }
  for(const cue of this.jets)if(cue.camera===null&&cue.start<=this.elapsed&&Number.isFinite(camera))cue.camera=camera;
  for(const sh of this.shots){
   if(this.elapsed<sh.start)continue;
   if(this.elapsed>sh.at+sh.duration){sh.stars=sh.splits=sh.pistils=sh.metals=null;continue}
   if(sh.camera===null&&Number.isFinite(camera))sh.camera=camera;
   if(!sh.stars){
    sh.stars=LakeFireworks.stars(sh);
    sh.pistils=LakeFireworks.pistils(sh);
    sh.splits=sh.stars.filter(star=>star.branches);
   }
  }
  return false;
 }
 static stars(sh,forSound=false){
  // A sound cue only needs the timing and direction of splitting carriers.
  if(forSound&&['palm','spray','rain','brocade','plume','peony','ring','bees'].includes(sh.type))return [];
  // An unmodified show PRNG state would replay a shifted subsequence
  // in free-scattering families. Keep the timed split carriers on cue.
  const free=sh.type==='bees'||sh.type==='spray';
  const rand=this.random(free?sh.seed^0x9e3779b9:sh.seed),points=[];
  // Normalized velocity in three axes. No positions are looked up from a
  // pre-painted firework. Each variety has a different velocity distribution.
  const add=(x,y,z,layer,life,tail,extra={})=>{
   // Match phase, glow, lifetime, tail, wobble, delay and twinkle below.
   if(forSound&&!extra.branches){for(let i=0;i<7;i++)rand();return}
   const phase=rand()*6.283;
   // All shell families share one property layout. Load the hot fields
   // once per grain even when different shell families overlap in a finale.
   const point={x,y,z,phase,glow:(.68+.4*rand())*(1+.13*z),layer,
    lifetime:life*(.81+.21*rand()),tail:tail*(.75+.49*rand()),
    wobble:rand()-.5,delay:rand()*.034,twinkle:8+rand()*13,
    drag:0,split:0,branches:null,fray:0,curl:0,spinRate:7,spinDrag:0,richness:0,grainRate:0,
    flitter:false,fibre:false,silk:false,grains:false,thick:false,ghost:false,late:false};
   Object.assign(point,extra);
   points.push(point);
  };
  const shell=(count,radius,layer,life,tail)=>{
   for(let i=0;i<count;i++){
    const z=1-2*(i+.5)/count,phi=sh.spin+i*2.39996323+(rand()-.5)*.13;
    const speed=radius*Math.sqrt(1-z*z)*(.95+.095*rand());
    add(Math.cos(phi)*speed,Math.sin(phi)*speed,z*radius,layer,life,tail);
   }
  };
  // The carrier is a moving ember. The small flashes follow it and
  // retain its velocity. Size, ignition phase, depth, cooling rate and
  // number of grains all vary independently within a single shell.
  const cluster=(count,inner=false,final=false)=>{
   const base=inner?(final?1.56:1.31):.41;
   for(let j=0;j<count;j++){
    const oz=1-2*(j+rand())/count,ang=sh.spin+j*2.39996323+(rand()-.5)*.69;
    const spread=(inner?(final?.79:.67):1.04)*Math.sqrt(1-oz*oz)*(.54+rand()*.49);
    const split=base+(inner?(final?1.44:.93):1.06)*rand()+.11*(1-oz*oz);
    const size=(inner?.104:.099)+(inner?.078:.109)*rand();
    const puff=[],n=inner?33+(rand()*19|0):54+(rand()*36|0);
    const phase=rand()*6.28,alpha=.86+.39*rand();
    // Skip the eight PRNG draws per child to align the next carrier with the rendered shell.
    if(forSound){for(let i=0;i<8*n;i++)rand()}
    else for(let i=0;i<n;i++){
     const z=1-2*(i+rand())/n,b=i*2.399963+phase+rand()*.46;
     const vel=size*(.59+rand()*.52),q=Math.sqrt(1-z*z)*vel;
     puff.push({x:q*Math.cos(b),y:q*Math.sin(b),z:z*vel,life:(.53+.5*rand())*alpha,
      delay:rand()*.065,twinkle:9+rand()*23,phase:rand()*6.28,intensity:.51+rand()*.88});
    }
    let x=Math.cos(ang)*spread,y=Math.sin(ang)*spread*.94;
    if(final)y=y*.66-.34;
    const z=oz*(inner?.58:.81);
    add(x,y,z,inner?(j%6?1:0):j%3,3,.18+.3*rand(),{
     split,lifetime:split+1.33,branches:puff,late:inner,delay:rand()*(inner?.14:.096),
     drag:inner?1.18:1.52,wobble:rand()-.5,richness:alpha
    });
   }
  };
  // Long, articulated strands. A few grains leave the same branch at
  // slightly different speeds instead of placing a halo on the whole line.
  const silk=(n,scale,life,trailing,petals)=>{
   for(let j=0;j<n;j++){
    const z=1-2*(j+.5)/n,angle=sh.spin+j*2.399963+(rand()-.5)*.12;
    const scallop=.944+.061*Math.cos(petals*angle+sh.spin)+.128*(rand()-.5);
    const reach=Math.sqrt(1-z*z)*scallop*scale;
    const x=reach*Math.cos(angle),y=reach*Math.sin(angle);
    const duration=life*(.838+rand()*.176);
    const p={silk:true,drag:.81+.43*rand(),twinkle:11+rand()*14,thick:j%11===2};
    add(x,y,z*scale,j%10===0?1:0,duration,trailing,p);
    if(j%4===0){
     const d=.009+.023*rand();
     add(x-y*d,y+x*d,z*scale+.016,j%3===0?1:0,duration*.91,trailing*.84,
      {drag:p.drag+.006,grains:true,silk:true,delay:.012+.037*rand()});
    }
   }
  };
  if(sh.type==='palm'){
   // Seven heavy comet branches leave a spray of much finer golden grains.
   const n=7+(sh.seed%3);
   for(let j=0;j<n;j++){
    const a=-2.92+j*2.72/(n-1)+.13*(rand()-.5),z=rand()-.5;
    const speed=.94+.20*rand(),x=Math.cos(a)*speed,y=Math.sin(a)*speed;
    add(x,y,z,0,2.51,.98,{thick:true});
    for(let i=0;i<11;i++)add(x+(rand()-.5)*.104,y+(rand()-.5)*.08,z+(rand()-.5)*.15,
      i%3?0:1,1.4+rand()*.87,.57,{grains:true,delay:.13*rand(),drag:1.28+rand()*.44});
   }
  }else if(sh.type==='spray'){
   // Asymmetric comets split to either side in a sloping plume. A short
   // tangential impulse creates side curls before drag wins out.
   const side=sh.dx>0?-1:1;
   for(let i=0;i<49;i++){
    const angle=-.46-1.46*rand(),speed=.38+.73*rand();
    const x=side*(Math.cos(angle)*speed+.12),y=Math.sin(angle)*speed;
    add(x,y,rand()-.5,i%4===0?1:0,2.69,.46,{curl:side*(rand()<.5?-1:1)*(.037+.067*rand()),
     delay:.24*rand(),thick:i%6===0,drag:1.38+rand()*.48});
   }
  }else if(sh.type==='rain'){
   // A sheaf of close, drifting parallel threads. Launch velocity is
   // deliberately uneven both between sheaves and within each one.
   for(let i=0;i<12;i++){
    const slope=(i/11-.5)*2.16+.24*Math.sin(sh.spin);
    const start=-.45+rand()*.64,depth=(rand()-.5)*.92,drag=1.72+rand()*.27;
    for(let j=0;j<7;j++){
     add(slope+(rand()-.5)*.153,start+(rand()-.5)*.21,depth+(rand()-.5)*.1,
      j===1?1:0,2.82+rand()*.97,1.14,{grains:j>1,thick:j===0,drag,delay:.18*rand(),flitter:true});
    }
   }
  }else if(sh.type==='willow'||sh.type==='brocade'){
   // Slightly inclined umbrella of falling strands. A few dense silver
   // streamers droop last, with progressively dimmer trailing embers.
   const brocade=sh.type==='brocade',n=brocade?71:sh.last?187:116;
   for(let i=0;i<n;i++){
    const phi=sh.spin+i*2.39996323,z=Math.sin(phi),span=.563+.486*rand();
    const x=span*Math.cos(phi),y=-.68+.34*z+rand()*.36;
    const y0=brocade?-.42+.43*z+rand()*.38:y;
    // The final canopy has a high, slow centre. Outer stars spend
    // more of their impulse spreading laterally and start falling first.
    const lift=sh.last?y-.212+.48*x*x-.066*x:brocade?y0:y0+.28*Math.abs(x);
    const life=brocade?3.58:sh.last&&i%4===0?5.05:4.66;
    const fray=.5+.5*Math.sin(phi*131.6+sh.spin);
    add(x,lift,span*z,i%13===0?1:0,life,1.11+fray*.72,
     {thick:i%4===0,drag:1.08+.391*fray,fray});
    if(i%2===0)add(x-.019,lift+.014,span*z,0,life*.92,.96,{grains:true,drag:1.47});
   }
   if(brocade)shell(49,.28,1,1.37,.24);
   else cluster(sh.last?27:13,true,true);
  }else if(sh.type==='plume'){
   // Sparse, wind-blown bouquets beyond the ridge. The rising cores split
   // into irregular, tilted feather shapes rather than a radial sphere.
   const tilt=Math.sin(sh.spin)*.48;
   for(let i=0;i<54;i++){
    const a=tilt+(rand()-.5)*1.58,reach=.36+rand()*.73;
    add(Math.sin(a)*reach,-Math.cos(a)*reach+(i%3)*.086,(rand()-.5)*.68,
     i%5?0:1,1.68+rand()*.73,.35+.48*rand(),{flitter:true,delay:rand()*.18});
   }
  }else if(sh.type==='peony'){
   shell(186,1,0,2.59,.025);
   shell(45,.41,1,1.95,.04);
   if(!sh.extra||sh.at>=47){
    // Sparse tracer comets leave the core between the faster beads.
    for(let i=0;i<35;i++){
     const a=sh.spin+2.39996*i,z=(i-17)/18;
     const v=Math.sqrt(1-z*z)*(.81+.117*rand());
     add(v*Math.cos(a),v*Math.sin(a),z,1,2.42,.83,{delay:rand()*.14,silk:true,drag:1.13+rand()*.41});
    }
   }
  }else if(sh.type==='ring'){
   // Two tilted orbits around a bright, compact centre.
   for(let n=0;n<2;n++){
    const roll=(n===0?-.32:.245)+Math.sin(sh.spin)*.22,incline=n===0?.996:1.16;
    for(let i=0;i<72;i++){
     const a=sh.spin+(i+.46*rand())*Math.PI/36;
     const rad=(n===0?1:.794)*(.934+.084*rand()+.032*Math.sin(a*4+sh.spin));
     const u=Math.cos(a)*rad,v=Math.sin(a)*rad*Math.cos(incline);
     add(u*Math.cos(roll)-v*Math.sin(roll),u*Math.sin(roll)+v*Math.cos(roll),
      rad*Math.sin(a)*Math.sin(incline),n,2.79,.072,
      {delay:n*.21+rand()*.066,flitter:rand()<.23,drag:1.45+.39*rand()});
    }
   }
   shell(79,.33,2,2,.21);
   if(sh.wait){
    // The hidden shell opens as a succession of coloured layers. The
    // first spokes travel across the two inclined rings, then the slower
    // teal stars burn through from inside. No second chrysanthemum.
    for(let i=0;i<207;i++){
     const z=1-2*(i+.5)/207,phi=i*2.39996+sh.spin+.063*(rand()-.5);
     const q=Math.sqrt(1-z*z)*(.735+.247*rand());
     add(q*Math.cos(phi),q*Math.sin(phi),z*.88,0,3.43,1.09,{
      delay:.035+.137*rand(),silk:true,drag:1.05+.48*rand(),thick:i%11===0,flitter:i%4===1,
      grains:i%5===2,curl:.018*Math.sin(phi*3),tail:.64+.92*rand()
     });
    }
    for(let i=0;i<149;i++){
     const z=1-2*(i+.5)/149,phi=i*2.39996+sh.spin+.17;
     const q=Math.sqrt(1-z*z)*(.61+.062*rand());
     add(q*Math.cos(phi),q*Math.sin(phi),z*.72,1,2.84,.17,{
      delay:.31+.15*rand(),drag:1.22+.4*rand(),flitter:true
     });
    }
   }
  }else if(sh.type==='bees'){
   // A cluster of little coloured comets with a bright incandescence
   // and a brief change of heading as the burning material vents.
   const side=sh.dx>0?1:-1;
   for(let i=0;i<82;i++){
    const angle=rand()*6.28,span=.37+.62*rand();
    add(Math.cos(angle)*span+.068*side,Math.sin(angle)*span-.11,rand()-.5,i%4,
     1.58+rand()*.97,.066+.18*rand(),{curl:(rand()-.5)*.139,delay:rand()*.30,flitter:true,thick:i%9===0,drag:1.46+rand()*.57});
   }
   shell(41,.29,2,1.36,.27);
  }else if(sh.type==='stars'){
   const n=sh.r>=142?53:sh.r>=115?41:sh.r>80?24:18;
   cluster(n);
  }else if(sh.type==='orchid'){
   // A broken spray of colour and small crackling bouquets. Several
   // related stars leave each irregular spoke, never a complete ring.
   const turn=sh.dx<0?-1:1,axes=8+(rand()*4|0);
   for(let j=0;j<axes;j++){
    const a=sh.spin+6.283*(j+.6*rand())/axes;
    const d=.41+rand()*.56,z=(rand()-.5)*1.26;
    const dx=d*Math.cos(a),dy=d*.83*Math.sin(a)-.11;
    const duration=1.29+.93*rand(),layer=j%4;
    for(let i=0;i<9;i++){
     const m=i===0?1:.58+.38*rand(),lag=rand()*.121;
     add(m*dx+.12*turn+(rand()-.5)*.117,m*dy+(rand()-.5)*.14,z*m,
      i>4?2:layer,duration*(.87+.22*rand()),i===0?.769:.29+.53*rand(),
      {thick:i===0,grains:i>1,delay:lag,flitter:true,drag:1.24+.52*rand()});
    }
   }
   cluster(15);
   shell(52,.25,3,1.55,.172);
  }else if(sh.type==='tide'){
   // A ribbon of crooked fans: left-to-right ignition, double comet
   // tips, sparse breaks above the fans. Angle, depth and height covary.
   const n=17;
   for(let i=0;i<n;i++){
    const u=i/(n-1),a=(u-.5)*2.84+.041*(rand()-.5);
    const reach=.83+.14*Math.cos(a*7)+.11*rand(),depth=.55*Math.sin(a*4);
    const lag=.63*u,drag=1.07+.15*rand();
    for(let j=0;j<10;j++){
     const phi=a+(rand()-.5)*(.019+j*.013),v=reach*(1-.046*j);
     add(Math.sin(phi)*v,-Math.cos(phi)*v,depth+.11*(rand()-.5),i%2,3.12-.05*j,1.13,{
      delay:lag+.055*rand(),thick:j===0,grains:j>1,drag:drag+.017*j,flitter:j>2,curl:.052*Math.sin(3*a)
     });
    }
   }
   cluster(17,true,true);
  }else if(sh.type==='lace'){
   silk(160,.99,3.23,1.79,8);
   cluster(12,true);
   shell(45,.305,1,1.81,.24);
  }else{
   if(sh.solo){
    const reprise=sh.at>LakeFireworks.lift;
    // One dye per small fan, independent of angle and of the motion RNG.
    const dye=reprise&&!forSound?this.random(sh.seed^0x47b96813):null;
    // Nearly parallel tines form sparse fans separated by true gaps.
    // Out-of-plane velocity causes natural parallax within each fan.
    for(let band=0;band<157;band++){
     const tilt=1-2*(band+.5)/157,angle=sh.spin+band*2.399963+.86*(rand()-.5);
     const count=1+Math.floor(rand()*3.12),separation=.006+rand()*.032;
     const drag=.72+rand()*.37,radius=.721+rand()*.288;
     const tint=dye?this.rainbow[Math.floor(dye()*this.rainbow.length)]:null;
     for(let j=0;j<count;j++){
      const phi=angle+separation*(j-count*.5)+.019*rand();
      const z=Math.max(-.999,Math.min(.999,tilt+.1*(rand()-.5)));
      const size=(radius+.034*(rand()-.5))*Math.sqrt(1-z*z);
      add(size*Math.cos(phi),size*Math.sin(phi),z,0,5.36,3.34,{
       fibre:true,silk:true,drag:drag+.126*(rand()-.5),lifetime:4.68+.925*rand(),
       tail:2.5+1.18*rand(),thick:band%8===1&&j===0,grains:rand()<.216,grainRate:255+rand()*521
      });
      if(tint)points[points.length-1].tint=tint;
     }
    }
    if(reprise&&!forSound){
     // Preserve the launch vectors and depth of a normal crown. A few
     // grains detach from live strands, without steering the whole shell.
     const pick=this.random(sh.seed^0xf6135e7b),hosts=[];
     for(const p of points){
      p.lifetime=3.55+.59*(p.lifetime-4.68)/.925;
      const reach=Math.hypot(p.x,p.y);
      if(reach>.67&&reach<.927&&Math.abs(p.z)<.66)hosts.push(p);
     }
     for(let j=0;j<34&&hosts.length>0;j++){
      const i=Math.floor(pick()*hosts.length),p=hosts[i];
      hosts[i]=hosts[hosts.length-1];hosts.pop();
      const angle=Math.atan2(p.y,p.x)+(pick()-.5)*3.45;
      const reach=.133+.118*pick();
      p.fleck={dx:reach*Math.cos(angle),dy:reach*Math.sin(angle),
       delay:.86+1.26*pick(),life:.52+.34*pick(),kick:5.1+3.8*pick(),cool:pick()<.32};
     }
    }
    const first=points.length;
    cluster(26,true);
    for(let i=first;i<points.length;i++){
     const p=points[i];
     // Keep the carrier visible from launch. The same ballistic point
     // drives its flash, daughter stars, sound plan and reflected light.
     p.split=reprise?1.97+.82*rand():2.44+.627*rand();
     p.lifetime=p.split+1.44;
     p.ghost=!reprise;p.layer=rand()<.79?1:0;
     if(reprise){
      p.reprise=true;
      p.x*=.93;p.y*=.93;
     }
    }
    if(reprise){
     // Append only after the original carriers have their final timings.
     // Choose a free patch in space and time for each extra break, using
     // shell coordinates so a camera move cannot change the sound plan.
     const extra=points.length;
     cluster(3,true);
     for(let i=extra;i<points.length;i++){
      const p=points[i],at=2.015+.28*(i-extra)+.18*rand();
      p.reprise=true;p.layer=rand()<.68?1:0;
      p.split=at-p.delay;p.lifetime=p.split+1.44;
      let best=-1;
      for(let k=0;k<14;k++){
       const a=rand()*Math.PI*2,r=.29+.27*rand(),x=r*Math.cos(a),y=r*Math.sin(a);
       let room=Infinity;
       for(let j=first;j<i;j++){
        const q=points[j],dt=q.delay+q.split-at;
        room=Math.min(room,(q.x-x)**2+(q.y-y)**2+.55*dt*dt);
       }
       if(room>best){best=room;p.x=x;p.y=y}
      }
     }
    }
   }else{
    silk(193,.985,3.29,1.57,7);
    shell(51,.51,1,1.88,.39);
    shell(48,.268,2,1.28,.15);
    cluster(13,true);
   }
  }
  return points;
 }
 static dynamics(type){
  if(type==='willow'||type==='brocade')return [1.30,47];
  if(type==='tide')return [1.18,33];
  if(type==='palm')return [1.39,40];
  if(type==='crown'||type==='lace')return [1.42,10.5];
  if(type==='stars')return [1.52,18];
  return [1.72,type==='rain'?53:type==='plume'?46:type==='ring'?10:type==='spray'?31:16];
 }
 static geometry(sh,view){
  const width=view.W/view.s,top=Math.max(0,-view.oy/view.s);
  const eye=width/2-view.ox/view.s,anchor=Math.min(960-width/2,Math.max(width/2,sh.camera??eye));
  const {z,bank,inv,air}=sh;
  // Translation parallax is slower on the far side of the lake.
  const parallax=eye+(anchor-eye)*inv;
  const space=this.bankY-top-9;
  const palm=sh.type==='palm',cascade=sh.type==='willow'||sh.type==='brocade';
  // A single focal scale for both axes. Allow a full hero shell to occupy
  // most of the visible sky without hitting the water or the top edge.
  // The returning crown sheds fine sparks. Leave room for
  // lateral drift on very narrow crops, with equal scaling on both axes.
  const widthForShell=sh.solo&&sh.at>LakeFireworks.lift?434:cascade?397:348;
  const scale=Math.min(1,width/widthForShell,space/312)*inv,r=sh.r*scale;
  // Leave room for falling grains and outboard daughter bursts on phones.
  // Reposition the firing line instead of squeezing the projected sphere.
  // The outer sheaf of rain carries a lateral bias from the launch and
  // the breeze. Long-burning willows need clearance for their lower curl.
  const span=sh.extra&&(sh.type==='spray'||palm)?1.36:sh.type==='rain'?1.88:sh.type==='stars'||sh.type==='orchid'?1.49:cascade?1.32:1.14;
  const safe=Math.min(width/2,span*r+2.5);
  const x=parallax+Math.min(width-safe,Math.max(safe,sh.x*width))-width/2;
  const base=x+sh.dx*Math.min(width,542)*inv;
  const projected=bank-(this.bankY-top-space*sh.y)*inv;
  const y=Math.min(bank-(cascade?.55:.98)*r,
   Math.max(projected,top+(palm?1.22:cascade?.92:1.065)*r+5));
  const [speed,g]=this.dynamics(sh.type);
  return {x,y,r,base,top,width,scale,bank,air,z,axisX:(x-eye)/840,axisY:(y-this.horizon)/840,
   speed,gravity:(sh.solo?5.6:g)*scale,carry:(x-base)/sh.up/speed*.55};
 }
 static ascent(sh,geo,age){
  const p=Math.min(1,Math.max(0,age/sh.up)),k=1-p;
  return {x:geo.x+(geo.base-geo.x)*k+(Math.sin(sh.spin+p*10)*.52+Math.sin(p*19)*.18)*4*p*k*geo.scale,
   y:geo.y+(geo.bank-geo.y)*k*(1-.92*p)};
 }
 // With linear aerodynamic damping, v approaches wind + g/k. This closed
 // form keeps integration independent of the device's animation frame rate.
 static flight(x,y,z,t,k,gravity,wind){
  const m=1-Math.exp(-k*t),d=t-m/k;
  return {x:x*m+wind*d,y:y*m+gravity*d,z:z*m,
   vx:x*k*(1-m)+wind*m,vy:y*k*(1-m)+gravity*m,vz:z*k*(1-m)};
 }
 static tone(world,x,n){
  if(n===3)return this.gold;
  const base=(world.base||world).clock.weights,blend=world.worlds?world.amount:0;
  const bands=blend?SeasonPanorama.weights((x-world.left)/world.width):base;
  const out=[0,0,0];
  for(let s=0;s<4;s++){
   const w=base[s]+(bands[s]-base[s])*blend;
   if(w<=0)continue;
   const rgb=this.colours[s][n+2];
   for(let j=0;j<3;j++)out[j]+=w*rgb[j];
  }
  return out;
 }
 resetSurfaces(){
  this.releaseProjection();
  this.reedPlate=null;
  this.cloudTiles=[];this.cloudCursor=0;
  this.reservoir=this.fine=this.negative=this.negative32=this.coverage=this.workList=null;
  this.filmWidth=this.filmScale=this.dirty=0;
  this.words=this.radiance=this.field=this.blur=this.grain=this.flux=this.wash=this.gradient=null;
  this.profile=this.samples=this.skyLine=null;
  this.image=this.light=this.layer=this.actors=this.noise=this.cloud=this.twilight=this.glow=null;
  this.patches=this.pondTiles=this.veil=this.relief=this.baseCanvas=this.diffuse=this.scatter=this.wetRow=this.line=null;
  this.sheen=this.foil=this.flecks=this.wetEdge=this.sheenWords=this.cloudLight=this.skyBounce=this.incident=null;
  this.toneKey='';this.lights=[];this.refill=[];this.emitter=null;this.range=1;this.air=1;this.bank=LakeFireworks.bankY;
  this.skyline=this.canopy=this.hills=this.opticalDepth=null;this.mist=-1;
 }
 static surface(w,h,readable=false){
  const c=SceneSurface.watch(document.createElement('canvas'));c.width=w;c.height=h;
  return c.getContext('2d',readable?{willReadFrequently:true}:undefined);
 }
 prepare(){
  if(this.layer)return;
  this.layer=LakeFireworks.surface(960,472);
  this.image=this.layer.createImageData(960,472);
  this.light=this.image.data;
  this.words=new Uint32Array(this.light.buffer);
  this.filmScale=0;
  this.opticalDepth=new Float32Array(160*58*3);
  this.incident=new Float32Array(320*116*3);
  this.cloudLight=new Float32Array(81*31*3);this.skyBounce=new Float32Array(81*31*3);
  // The lake receives a field of coloured radiance, not a flipped image.
  // Four-pixel horizontal bins, three-pixel vertical bins plus guard cells.
  this.field=new Float32Array(256*48*3);
  this.noise=LakeFireworks.vapour();
  this.twilight=LakeFireworks.surface(128,90);
  this.gradient=this.twilight.createImageData(128,90);
 }
 dusk(g,world){
  const weights=(world.base||world).clock.weights;
  const key=weights.map(v=>Math.round(v*120)).join('/')+(world.worlds?'|'+world.viewKey+'|'+Math.round(world.amount*120):'');
  if(key!==this.toneKey){
   this.toneKey=key;
   const a=this.gradient.data,sm=LakeFireworks.ease;
   for(let i=0;i<128;i++){
    const x=(i+.5)*7.5,dx=Math.abs(x-598);
    const sky=LakeFireworks.tone(world,x,-2),water=LakeFireworks.tone(world,x,-1);
    const air=LakeFireworks.tone(world,x,4),lake=LakeFireworks.tone(world,x,5);
    const high=LakeFireworks.tone(world,x,6),blue=LakeFireworks.tone(world,x,7),sunset=LakeFireworks.tone(world,x,8);
    for(let j=0;j<90;j++){
     const k=(j*128+i)*4,y=j*6+3;
     const edge=sm((y-208)/145),depth=sm((y-349)/121),land=sm((y-449)/36);
     // Suppress only the setting sun and its daytime specular image.
     // Off-axis sky and water remain visible. Raising opacity alone left
     // a dark column overhead and a yellow-green streak on the night lake.
     const disk=.99*sm((48-Math.hypot(dx,y-246))/28);
     const wet=sm((y-338)/26)*(1-sm((y-405)/63));
     const path=.79*sm((96-dx)/83)*wet;
     const night=sm((y-12)/254),shore=sm((y-293)/52);
     const rim=Math.exp(-(((y-300)/47)**2));
     const base=.943-.025*night-.097*edge-.091*depth-.176*land+.072*wet;
     const alpha=base+(1-base)*(disk+path);
     for(let n=0;n<3;n++){
      const back=high[n]+(blue[n]-high[n])*night;
      const vault=back+rim*(sunset[n]-back);
      const reflected=water[n]*(.64-.19*depth)+.168*sunset[n]*(1-depth)+.134*blue[n];
      const bank=sky[n]*.66+water[n]*.22;
      const tone=vault*(1-shore)+shore*(reflected+(bank-reflected)*land);
      a[k+n]=(base*tone+(1-base)*(disk*air[n]+path*lake[n]))/alpha;
     }
     a[k+3]=255*alpha;
    }
   }
   this.twilight.putImageData(this.gradient,0,0);
  }
  g.globalAlpha=this.dim;g.imageSmoothingEnabled=true;
  g.drawImage(this.twilight.canvas,0,0,960,540);
  g.globalAlpha=1;
 }
 // Smoke in front of a distant shell scatters a fraction of its light.
 // Two optical-depth layers are sufficient at this distance. Integrate in
 // coarse world cells to avoid re-blurring an entire canvas per spark.
 extinction(active){
  const field=this.opticalDepth;
  field.fill(1);this.nearSmoke=false;
  for(const {sh,geo,age:t} of active){
   if(t<.08||geo.z>=1.6||this.stopping&&sh.at>this.stopTime)continue;
   const life=sh.life+2.35;
   const density=LakeFireworks.ease((t-.08)/.75)*(1-LakeFireworks.ease((t-.63)/(life-.63)));
   if(density<.01)continue;
   const u=(geo.x+this.wind*t*1.72/geo.z)/6,v=(geo.y-4.3*t/geo.z)/6;
   const r=geo.r*(.33+.49*LakeFireworks.ease(t/1.68)+.075*t)/6;
   const l=Math.max(0,Math.floor(u-r)),end=Math.min(160,Math.ceil(u+r));
   const mid=geo.z<1.10?.205:0;
   if(mid)this.nearSmoke=true;
   for(let j=Math.max(0,Math.floor(v-r));j<Math.min(58,v+r);j++){
    const y=(j+.5-v)*1.47;
    for(let i=l;i<end;i++){
     const x=i+.5-u,f=1-(x*x+y*y)/(r*r);
     if(f<=0)continue;
     const d=f*f*density,idx=j*160+i;
     // Between the closest stars and the observer, only part of the
     // local smoke column attenuates the light. Distant banks see it all.
     field[idx]*=1-mid*d;field[idx+9280]*=1-.39*d;
     if(mid)field[idx+18560]*=1-.169*d;
    }
   }
  }
 }
 setPlane(plane){
  this.range=plane.z;this.air=plane.air;this.bank=plane.bank;
  this.hills=plane.z>=1.60?this.skyline:plane.z>=1.14?this.canopy:null;
  this.mist=plane.z>=1.60?9280:plane.z>=1.14?0:this.nearSmoke?18560:-1;
 }
 transmission(x,y){
  if(this.mist<0||!this.opticalDepth||x<0||x>=960||y<0||y>=344)return this.air;
  const dy=this.hills?this.hills[x|0]+.55-y:1;
  if(dy<=0)return 0;
  // Sample cell centres. A glint moving behind the smoke should neither
  // step by six world pixels nor blink out in a single frame at a ridge.
  const u=Math.min(158.99999,Math.max(0,x/6-.5)),v=Math.max(0,y/6-.5);
  const i=u|0,j=v|0,k=this.mist+j*160+i,a=u-i,b=v-j,d=this.opticalDepth;
  const low=d[k]+a*(d[k+1]-d[k]),high=d[k+160]+a*(d[k+161]-d[k+160]);
  return this.air*(low+(high-low)*b)*Math.min(1,dy);
 }
 // Moving grains use bilinear energy splats instead of rounding their
 // centres. At high density the same projection resolves half-world-pixels.
 dot(x,y,r,g,b,transmittance){
  if(x<0||x>=959||y<0||y>=343)return;
  const pass=transmittance??this.transmission(x,y);
  if(!pass)return;
  const N=this.filmScale||1,w=this.filmWidth||960;
  const u=x*N,v=y*N,i=u|0,j=v|0,dx=u-i,dy=v-j;
  const p=j*w+i,k=p*3,next=k+w*3,buf=this.radiance,queue=this.workList;
  const a=(1-dx)*(1-dy),c=dx*(1-dy),e=(1-dx)*dy,f=dx*dy;
  if(queue){
   // The two bilinear footprints may straddle adjacent words, but a
   // scanline is always a multiple of 32. Mark each film site once.
   const at=p>>>5,below=(p+w)>>>5,bits=3<<i;
   queue[at]|=bits;queue[below]|=bits;
   if((i&31)===31){queue[at+1]|=1;queue[below+1]|=1}
   this.dirty=1;
  }
  r*=pass;g*=pass;b*=pass;
  buf[k]+=r*a;buf[k+1]+=g*a;buf[k+2]+=b*a;
  buf[k+3]+=r*c;buf[k+4]+=g*c;buf[k+5]+=b*c;
  buf[next]+=r*e;buf[next+1]+=g*e;buf[next+2]+=b*e;
  buf[next+3]+=r*f;buf[next+4]+=g*f;buf[next+5]+=b*f;
 }
 star(x,y,r,g,b,halo=1){
  const high=this.filmScale===2,h=(high?.282:.14)*halo;
  const d=high?.54:.75;
  const core=high?1.51:1;
  // Only identical coordinates share extinction. The wings retain their own ridge and smoke samples.
  const pass=this.transmission(x,y);
  this.dot(x,y,r*core,g*core,b*core,pass);
  this.dot(x-d,y,r*h,g*h,b*h);this.dot(x+d,y,r*h,g*h,b*h);
  this.dot(x,y-d,r*h,g*h,b*h);this.dot(x,y+d,r*h,g*h,b*h);
  if(high&&halo>1.38){
   const q=h*.27;
   this.dot(x-d,y-d,r*q,g*q,b*q);this.dot(x+d,y+d,r*q,g*q,b*q);
   this.dot(x+d,y-d,r*q,g*q,b*q);this.dot(x-d,y+d,r*q,g*q,b*q);
  }
  this.deposit(x,y,r,g,b,pass);
  // A hot head lights the powder in its immediate neighbourhood, even
  // after its core exceeds the dynamic range of the display. Project
  // *incident* linear flux into the existing 3-unit cloud relief.
  const fog=this.incident;
  if(fog&&x>=1.5&&x<958.5&&y>=1.5&&y<343){
   const power=Math.max(r,g,b);
   const amount=pass*.016*halo/(1+power/2810);
   const u=x/3-.5,v=y/3-.5,i=u|0,j=v|0,a=u-i,c=v-j,p=(i+320*j)*3;
   const rr=r*amount,gg=g*amount,bb=b*amount;
   const p0=(1-a)*(1-c),p1=a*(1-c),p2=(1-a)*c,p3=a*c;
   fog[p]+=rr*p0;fog[p+1]+=gg*p0;fog[p+2]+=bb*p0;
   fog[p+3]+=rr*p1;fog[p+4]+=gg*p1;fog[p+5]+=bb*p1;
   fog[p+960]+=rr*p2;fog[p+961]+=gg*p2;fog[p+962]+=bb*p2;
   fog[p+963]+=rr*p3;fog[p+964]+=gg*p3;fog[p+965]+=bb*p3;
  }
 }
 deposit(x,y,r,g,b,transmittance){
  // The image of a distant light is foreshortened towards the far bank.
  const pass=transmittance??this.transmission(x,y);if(!pass)return;
  r*=pass;g*=pass;b*=pass;
  const field=this.cloudLight;
  if(field&&x>=0&&x<960&&y>=0&&y<344){
   const m0=this.emitter;
   if(m0){
    // Flux actually reaching the viewer, including secondary stars and
    // fragments partially veiled by soot. Its centre changes as they fall.
    const energy=r+g+b;
    m0.r+=r;m0.g+=g;m0.b+=b;m0.x+=energy*x;m0.y+=energy*y;
   }
   const x12=x/12,y12=y/12,n=x12|0,m=y12|0,i=(m*81+n)*3;
   const u=x12-n,v=y12-m,ul=(1-u)*(1-v),ur=u*(1-v),ll=(1-u)*v,lr=u*v;
   field[i]+=r*ul;field[i+1]+=g*ul;field[i+2]+=b*ul;
   field[i+3]+=r*ur;field[i+4]+=g*ur;field[i+5]+=b*ur;
   field[i+243]+=r*ll;field[i+244]+=g*ll;field[i+245]+=b*ll;
   field[i+246]+=r*lr;field[i+247]+=g*lr;field[i+248]+=b*lr;
  }
  const alt=Math.max(0,this.bank+5-y),xx=x*.25+8,yy=1+alt*.177/(1+.00118*alt);
  const i=xx|0,j=yy|0;
  if(i<1||i>253||j>45)return;
  const fx=xx-i,fy=yy-j,k=(j*256+i)*3,d=this.field;
  const a=(1-fx)*(1-fy),c=fx*(1-fy),e=(1-fx)*fy,f=fx*fy;
  d[k]+=r*a;d[k+1]+=g*a;d[k+2]+=b*a;
  d[k+3]+=r*c;d[k+4]+=g*c;d[k+5]+=b*c;
  d[k+768]+=r*e;d[k+769]+=g*e;d[k+770]+=b*e;
  d[k+771]+=r*f;d[k+772]+=g*f;d[k+773]+=b*f;
  this.x0=Math.min(this.x0,x);this.x1=Math.max(this.x1,x);
 }
 halo(g,x,y,w,h,color,alpha,core=.37){
  if(alpha<.001||w<=0||h<=0)return;
  const css='rgba('+Math.round(color[0])+','+Math.round(color[1])+','+Math.round(color[2])+',';
  g.save();g.translate(x,y);g.scale(w,h);
  const rad=g.createRadialGradient(0,0,0,0,0,1);
  rad.addColorStop(0,css+'1)');rad.addColorStop(.17,css+(.53+.37*core)+')');
  rad.addColorStop(.34,css+core+')');rad.addColorStop(.55,css+(.43*core)+')');
  rad.addColorStop(.79,css+(.09*core)+')');rad.addColorStop(1,css+'0)');
  const pass=y<344?this.transmission(x,y):this.air;
  g.fillStyle=rad;g.globalAlpha=Math.min(1,alpha*(pass>0?Math.sqrt(pass):.12))*this.intensity;
  g.fillRect(-1,-1,2,2);g.restore();
 }
 // The solitary rising shell sheds separate, delayed grains. Evaluate
 // emission time in seconds so a dropped video frame cannot erase a pearl.
 // Retain part of the vertical velocity, then drag, crosswind and gravity
 // progressively separate the beads from the moving head.
 static pearls(sh,geo,age,wind){
  const result=[],sm=this.ease;
  if(!sh.wait||age<=0||age>=sh.up)return result;
  const phase=sh.spin,H=geo.bank-geo.y,scale=geo.scale;
  for(let i=0;i<19;i++){
   const s=i/19,born=.019+sh.up*(.699*s+.258*s*s)+.012*Math.sin(phase+i*5.17);
   const dt=age-born;
   if(dt<=0)break;
   const wave=phase+i*2.39996,life=.862+.173*Math.cos(wave)+.36*s;
   if(dt>=life)continue;
   const p=born/sh.up,pt=this.ascent(sh,geo,born);
   const coast=(1-Math.exp(-dt*6.2))/6.2;
   const x=pt.x+scale*(wind*(dt-coast)+Math.sin(wave)*coast*20);
   const y=pt.y-coast*H*(1.92-1.84*p)*.17/sh.up+scale*dt*dt*(15+3*Math.cos(wave));
   const onset=.053+.018*Math.sin(wave);
   const flare=sm(dt/onset)*(1-sm((dt-onset)/.186));
   const echo=sm((dt-.23)/.102)*(1-sm((dt-.34)/.158));
   const heat=sm(dt/.034)*(1-sm(dt/life))*(.53+1.03*flare+echo*(.71+.3*Math.cos(wave)));
   result.push({x,y,i,dt,heat,flare,wave});
  }
  return result;
 }
 pilot(g,sh,geo,age){
  const size=geo.scale;
  for(const {x,y,i,dt,heat,flare,wave} of LakeFireworks.pearls(sh,geo,age,this.wind)){
   if(heat<.006)continue;
   const cool=i%4===2,ice=cool?[55,142,255]:[255,46,6];
   const halo=heat*(.18+.21*flare),span=size*(4.8+4*flare);
   this.halo(g,x,y,span,span*1.32,ice,halo,.29);
   const r=heat*(cool?2150:4240),v=heat*(2220+970*flare),b=heat*(cool?4620:544+1630*flare);
   this.star(x,y,r,v,b,3.45);
   for(let j=0;j<4;j++){
    const h=1+j*.49,q=.113/(h*h);
    this.dot(x,y+h,r*q,v*q,b*q);
    this.dot(x,y-h,r*q,v*q,b*q);
   }
   this.deposit(x,y,ice[0]*heat*3,ice[1]*heat*3,ice[2]*heat*3);
   if(heat>.04)this.lights.push({x,y,z:geo.z,bank:geo.bank,depth:462*geo.z,
    radius:48*size,color:ice,strength:.072*heat*this.intensity*Math.sqrt(geo.air)});
   for(let n=0;n<8;n++){
    const phi=wave+2.39996*n,w=size*(1-Math.exp(-dt*5))*(2.7+n*.83);
    const f=(.021+.017*Math.sin(12*dt+phi));
    this.dot(x+w*Math.cos(phi),y+w*(1.16+Math.sin(phi)),r*f,v*f*.72,b*f*.43);
   }
  }
 }
 launch(g,sh,geo,t){
  const ease=LakeFireworks.ease,age=t+sh.up;
  const ruby=sh.wait||sh.solo||sh.last||sh.type==='stars'||sh.type==='orchid';
  const hot=ruby?[255,9,21]:[255,148,64],{base,scale,bank:ground}=geo;
  const flash=ease(age/.075)*(1-ease((age-.08)/.59));
  const coal=ease(age/.065)*Math.exp(-age*1.95);
  if(coal>.005){
   this.halo(g,base,ground,34,6,hot,coal*.36);
   this.halo(g,base,ground-2,12,12,hot,flash*.63);
   this.star(base,ground,720*coal,537*coal,304*coal,1.6);
   this.deposit(base,ground,1500*coal,924*coal,393*coal);
   for(let i=1;i<=12;i++){
    const p=age*(1+(i%4)*.27),a=flash*(1-ease(p));
    if(a>0)this.dot(base+Math.sin(sh.spin+i*47)*p*13,ground-30*p*(1-p),231*a,160*a,50*a);
   }
  }
  if(t>.71)return;
  if(sh.wait)this.pilot(g,sh,geo,age);
  const head=LakeFireworks.ascent(sh,geo,age);
  const glow=ease(age/.075)*(1-ease((t+.035)/.16))*(sh.wait?.91+.23*Math.cos(age*43+sh.spin):1);
  if(glow>0){
   if(ruby&&!sh.wait){
    this.halo(g,head.x,head.y,44*scale,53*scale,hot,.84*glow);
    this.star(head.x,head.y,2120*glow,67*glow,38*glow,2.78);
    this.halo(g,head.x+this.wind*scale,head.y+19*scale,34*scale,72*scale,hot,.27*glow);
   }
   this.halo(g,head.x,head.y,12,15,hot,(sh.wait?.224:.45)*glow);
   this.halo(g,head.x,head.y,49,41,hot,(sh.wait?.049:.09)*glow);
   if(sh.wait)this.star(head.x,head.y,4860*glow,2870*glow,1381*glow,3.73);
   else this.star(head.x,head.y,898*glow,(ruby?223:715)*glow,(ruby?137:448)*glow,1.7);
   if(ruby)this.deposit(head.x,head.y,3750*glow,384*glow,244*glow);
   else this.deposit(head.x,head.y,1447*glow,973*glow,525*glow);
  }
  // Sparks keep falling from their point of emission as the comet slows.
  const end=Math.min(age,sh.up),dt=.0021/Math.max(.37,(ground-geo.y)/205);
  for(let u=end;u>0&&age-u<.7;u-=dt){
   const lag=age-u,h=LakeFireworks.ascent(sh,geo,u);
   const a=(1-ease((lag-.02)/.68))*(.83+.52*Math.sin(u*417+sh.spin))*
    (.41+.59*Math.min(1,(sh.up-u)*3+.075))*(sh.wait?.049:1);
   const x=h.x+lag*(this.wind+Math.sin(u*351)*4.8)*scale,y=h.y+lag*lag*16*scale;
   const ember=ruby?1-ease(lag/.38):0;
   const luminous=this.fine?a:a*.553;
   this.dot(x,y,(350+160*ember)*luminous,(231-184*ember)*luminous,(92-61*ember)*luminous);
   const side=Math.sin(u*437+sh.spin),scatter=side*(.48+lag*4.2)*scale;
   this.dot(x+scatter,y+lag*5.9,182*luminous,139*luminous,69*luminous);
   if(side>0)this.dot(x-1.86*scatter,y+lag*8.5,212*luminous,111*luminous,48*luminous);
   this.deposit(x,y,(108+174*ember)*a,(72-54*ember)*a,(28-14*ember)*a);
  }
 }
 static splitPoint(pt,geo,age,wind){
  const dt=age-pt.split;
  const {x,y,r,scale}=geo;
  const k=pt.drag||geo.speed,bend=(wind+pt.wobble*6)*scale,weight=geo.gravity*(1+.22*pt.wobble);
  const parent=LakeFireworks.flight((pt.x+pt.z*geo.axisX)*r+geo.carry,(pt.y+pt.z*geo.axisY)*r-3.8*scale,pt.z*r,pt.split,k,weight,bend);
  // A split sheds its massive carrier. The lighter cloud has a shorter
  // stopping distance, while velocity remains continuous at the split.
  const brake=6.32,retained=(1-Math.exp(-brake*dt))/brake;
  const spread=1-Math.exp(-dt*2.78),fall=dt-retained;
  const x0=parent.x+parent.vx*retained+bend*fall;
  const y0=parent.y+parent.vy*retained+weight*.85*fall;
  const z0=parent.z+parent.vz*retained;
  const flash=LakeFireworks.ease(dt/.047)*(1-LakeFireworks.ease((dt-.05)/.32));
  // Both the flash and the first grains share the parent's projected centre.
  const q=1/(1-z0/840),cx=x+x0*q,cy=y+y0*q;
  return {x0,y0,z0,cx,cy,parent,spread,flash,q,bend,weight,dt,brake};
 }
 static splitColour(pt,ink,accent,sh){
  // Silver-blue dust emerges late inside the gold chrysanthemum; the
  // shorter multi-break shells have garnet, mint and warm white clusters.
  if(pt.late){
   if(pt.reprise)return pt.layer?[94,142,207]:[216,147,77];
   if(sh?.last)return pt.layer===0?this.pigments.honey:this.pigments.ice;
   if(sh?.solo)return pt.layer===0?[255,93,4]:[18,80,255];
   return pt.layer===0?this.pigments.brass:this.pigments.ice;
  }
  return pt.layer===0?ink:pt.layer===1?accent:pt.phase<3.65?this.pigments.copper:this.pigments.straw;
 }
 children(g,pt,age,geo,colour){
  if(age-pt.split>1.32)return;
  const {x,y,r}=geo;
  const {x0,y0,z0,cx,cy,parent,spread,flash,q,bend,weight,dt,brake}=LakeFireworks.splitPoint(pt,geo,age,this.wind);
  const shine=pt.reprise?1.18:pt.ghost?.98:pt.late?1.37:1.49,energy=.87*flash*shine*pt.richness;
  const glow=LakeFireworks.ease(dt/.116)*(1-LakeFireworks.ease((dt-.115)/.768));
  const gas=pt.ghost?.28:pt.late?.52:.34,rad=r*(.088+.236*spread)*q;
  this.halo(g,cx,cy,rad,rad*.95,colour,.258*energy+gas*glow*.41,.32);
  if(energy>0)this.star(cx,cy,(471+colour[0])*energy,(356+colour[1])*energy,(242+colour[2])*energy,1.23);
  for(const star of pt.branches){
   const t=dt-star.delay;
   if(t<=0||t>=star.life)continue;
   const phase=t*star.twinkle+star.phase;
   const grain=.59+.41*Math.sin(phase);
   const strength=shine*star.intensity*(1-LakeFireworks.ease((t/star.life-.23)/.77))*
    (.53+.44*pt.glow)*(.34+.79*grain)*LakeFireworks.ease(t/.048);
   if(strength<.034)continue;
   const opened=1-Math.exp(-2.78*t);
   const perspective=1/(1-(z0+r*star.z*opened)/840);
   const bx=(star.x+star.z*geo.axisX)*r,by=(star.y+star.z*geo.axisY)*r;
   const sx=x+(x0+bx*opened)*perspective,sy=y+(y0+by*opened)*perspective;
   const cr=(colour[0]*1.17+4)*strength,cg=(colour[1]*1.1+3)*strength,cb=(colour[2]*1.2+2)*strength;
   const h=pt.ghost?4.61:pt.late?5.61:5.82;
   this.dot(sx,sy,h*cr,h*cg,h*cb);
   const glimmer=(pt.late?.43:.18)+grain*grain*.83;
   if(glimmer>.30){
    const luminous=glimmer*LakeFireworks.ease((glimmer-.30)/.17);
    const s=luminous*cr,w=luminous*cg,l=luminous*cb;
    this.dot(sx+.52,sy,s,w,l);this.dot(sx-.52,sy,s,w,l);
    this.dot(sx,sy-.51,s,w,l);this.dot(sx,sy+.51,s,w,l);
   }
   this.deposit(sx,sy,cr*1.18,cg*1.18,cb*1.18);
   // A tiny curved streak catches the eye only at ignition. The detached
   // sparks flicker as points instead of miniature identical wheel shapes.
   const shutter=1-LakeFireworks.ease((t-(pt.late?.46:.34))/.22);
   if(!shutter||star.intensity<(pt.late?.62:.68))continue;
   const back=Math.min(pt.late?.192:.159,t),delta=(1-opened)*Math.expm1(2.78*back);
   const carried=Math.exp(-brake*dt)*Math.expm1(brake*back)/brake;
   const lx=parent.vx*carried+delta*bx+bend*(back-carried);
   const ly=parent.vy*carried+delta*by+weight*.85*(back-carried);
   const lz=parent.vz*carried+delta*r*star.z;
   const prev=1/(1-(z0+r*star.z*opened-lz)/840);
   const tx=sx-x-(x0+bx*opened-lx)*prev,ty=sy-y-(y0+by*opened-ly)*prev;
   const n=Math.ceil(Math.hypot(tx,ty)*(this.fine?1.78:1.05));
   for(let j=1;j<n;j++){
    const a=j/n,v=(pt.late?1.44:.87)*(1-a)*shutter;this.dot(sx-tx*a,sy-ty*a,v*cr,v*cg,v*cb);
   }
  }
 }
 // The first chrysanthemum has long-burning gold fibres. A group of
 // grains shares a direction at ignition. Drag separates the grains over
 // time. Within one fibre sample at equal projected distances, rather
 // than at equal times (which otherwise piles white dots up at its tip).
 fibre(pt,geo,age,travel,k,dx,dy,dz,bend,weight){
  const {x,y,scale}=geo,sm=LakeFireworks.ease;
  const life=age/pt.lifetime,open=sm(age/.19);
  const fade=1-sm((life-.57)/.43);
  if(fade<.007)return;
  const warm=sm((age-.3)/1.36),cool=sm((age-2.61)/2.45);
  const shift=pt.wobble+.5,drift=this.wind*scale;
  const tint=pt.tint;
  let red=255,green=(.215+warm*(.193+.201*shift))*(1-.41*cool);
  let blue=(.011+warm*(.018+.047*shift))*(1-.79*cool);
  // A brief hot start gives way to the same dye along the moving tip,
  // the cooling trail and the light it sends into the lake.
  if(tint){
   const dye=sm((age-.038)/(.39+.33*shift))*(1-.79*cool);
   red+=(tint[0]-red)*dye;
   green+=(tint[1]/244-green)*dye;
   blue+=(tint[2]/228-blue)*dye;
  }
  const ember=pt.glow*open*fade*(.67+.34*sm(age/.483));
  const duration=Math.min(pt.tail,age),u0=1-Math.exp(-k*(age-duration));
  const Z=dz/840,q0=1/(1-Z*u0),q1=1/(1-Z*travel);
  const end=travel*q1,begin=u0*q0;
  const span=end-begin;
  const dist=span*Math.sqrt(dx*dx+dy*dy);
  // Attach the grain lattice to the emission axis. Varying the number
  // of samples must never redistribute the surviving grains along a trail.
  const density=(Math.hypot(geo.r*pt.x,geo.r*pt.y)+13)*2.03;
  const n=Math.max(1,density*span);
  const light=1.93*(dist+duration*2.5)/n;
  const heat=ember*light*(pt.thick?1.91:pt.grains?.139:.45);
  const tip=ember*(pt.grains?.58:1.42)*(.83+.17*Math.sin(pt.phase+age*pt.twinkle));
  const fx=x+dx*end+bend*(age-travel/k)*q1,fy=y+dy*end+weight*(age-travel/k)*q1;
  const coalTip=tip*(1.16+.96*shift*shift);
  if(tint)this.star(fx,fy,(red+60)*coalTip,(244*green+49)*coalTip,(228*blue+32)*coalTip,pt.thick?1.41:.99);
  else this.star(fx,fy,366*coalTip,326*coalTip*(green+.17),241*coalTip*(blue+.093),pt.thick?1.41:.99);
  if(heat<.01)return;
  const early=sm((age-.16)/1.38),cooled=sm((age-1.46)/1.87);
  const falloff=tint?.16:.38;
  const width=pt.thick?.62:.22,shear=pt.wobble*scale;
  // The projected lattice changes with camera scale. Cache only
  // age-independent grain data, retaining double precision on replays.
  const fibers=this.fibers||(this.fibers=new WeakMap());
  let entry=fibers.get(pt);
  if(!entry||entry.density!==density||entry.Z!==Z||entry.k!==k){
   entry={density,Z,k,data:new Float64Array(5*(Math.ceil(density/(1-Z))+1))};
   fibers.set(pt,entry);
  }
  const grains=entry.data;
  for(let j=Math.ceil(begin*density-.5);j+.5<end*density;j++){
   const u=(j+.5)/density,s=(end-u)/span;
   const q=1+Z*u,idx=(j*5)|0;
   if(!grains[idx]){
    const advance=u/q,born=-Math.log(1-advance)/k;
    const seed=pt.phase+pt.grainRate*u;
    const flicker=.5+.5*Math.sin(seed+1.41*Math.sin(2.713*seed));
    grains[idx]=born;
    grains[idx+1]=born-advance/k;
    grains[idx+2]=flicker*flicker;
    grains[idx+3]=.41*Math.sin(u*21+pt.phase);
    grains[idx+4]=sm((born-.021)/(.24+.33*shift));
   }
   const born=grains[idx],lag=age-born,travelled=grains[idx+1],grain=grains[idx+2];
   const ignition=sm((born-.009)/(.143+.18*shift+.43*early));
   const remain=1-sm((lag/pt.tail-.19)/.81);
   const hot=(.45+1.09*grain)*(1-cooled)+(.12+1.57*grain)*cooled;
   const a=heat*hot*ignition*remain*(.37+1.52*grain)*grains[idx+4]*(1-s*(.82-.156*early));
   if(a<.01)continue;
   const billow=lag*scale*(.48+.74*cooled);
   const wing=(grain-.415)*billow+grains[idx+3]*early;
   const px=x+dx*u+bend*travelled*q+(drift+shear)*lag*.77+wing;
   const py=y+dy*u+weight*travelled*q+lag*(1.26*scale*lag+1.38*shear)+wing*.78;
   const h=1-falloff*s*early,raster=this.fine?a:a*.58;
   const r=red*raster,g=244*raster*green*h,b=228*raster*blue*h*h;
   this.dot(px,py,r,g,b);
   if(pt.thick&&grain>.57){
    const radiant=grain*.49,d=width+wing;
    this.dot(px+.46*d,py+d,r*radiant,g*radiant,b*radiant);
   }
   if(grain>.71){
    const slag=(.236+.91*cooled)*grain;
    this.dot(px+wing*3.7,py+billow*2.3,r*slag,g*slag*.78,b*slag*.55);
   }
   if((j&3)===1)this.deposit(px,py,red*a*.243,244*a*green*h*.243,228*a*blue*h*h*.243);
  }
 }
 // Begin exactly on the moving strand. The little grain inherits its
 // velocity, then a brief sideways impulse and stronger drag pull it off.
 static fleckPoint(p,geo,t,wind){
  const {r,scale,axisX,axisY,carry}=geo,f=p.fleck,z=r*p.z;
  const drift=(wind+p.wobble*6)*scale,weight=geo.gravity*(1+.22*p.wobble);
  const a=this.flight(r*p.x+z*axisX+carry,r*p.y+z*axisY-3.8*scale,z,f.delay,p.drag,weight,drift);
  const coast=(1-Math.exp(-3.7*t))/3.7,lag=t-coast;
  const u=f.kick*t,kick=r*(1-(1+u)*Math.exp(-u)),q=1/(1-(a.z+a.vz*coast)/840);
  return {x:geo.x+(a.x+a.vx*coast+f.dx*kick+drift*lag)*q,
          y:geo.y+(a.y+a.vy*coast+f.dy*kick+weight*1.83*lag)*q};
 }
 fleck(p,geo,age){
  const f=p.fleck,t=age-f.delay;
  if(t<=0||t>=f.life)return;
  const ease=LakeFireworks.ease;
  const heat=ease(t/.077)*(1-ease((t/f.life-.32)/.68))*(.78+.22*Math.sin(p.phase+t*p.twinkle));
  const {x,y}=LakeFireworks.fleckPoint(p,geo,t,this.wind);
  const red=(f.cool?315:1390)*heat,green=(f.cool?766:974)*heat,blue=(f.cool?1710:376)*heat;
  this.star(x,y,red,green,blue,.86);
  // Cool in place along the short excursion, never back to the origin.
  for(let i=1;i<=7;i++){
   const u=i/8,born=t-u*.16;
   if(born<=0)break;
   const past=LakeFireworks.fleckPoint(p,geo,born,this.wind),a=.56*(1-u);
   this.dot(past.x,past.y,red*a,green*a,blue*a);
  }
 }
 // A small glowing remnant continues along the launch tangent, then
 // falls through the middle as the outer gold trails fade away.
 cinder(geo,t,life=4.62){
  const sm=LakeFireworks.ease;
  if(t>life)return;
  const {x,y,scale,carry}=geo,hot=sm(t/.06)*(1-sm((t-.06)/(life-.06)));
  const n=27;
  for(let i=0;i<=n;i++){
   const lag=i*.031,age=t-lag;if(age<0)break;
   const v=1-Math.exp(-age*1.4),fall=age-v/1.4;
   const px=x+carry*v+scale*(this.wind*fall+Math.sin(4.1*age)*1.64*v)+lag*this.wind*.8;
   const py=y+scale*(-5.8*v+fall*9.5+lag*lag*2.65);
   const a=hot*(1-i/n);
   if(!i)this.star(px,py,a*1687,a*814,a*207,1.91);
   else this.dot(px,py,289*a,111*a,23*a);
  }
 }
 // The small coloured pistils leave the centre of selected multi-break
 // shells independently of the carriers that set off the outer bouquets.
 // Use a separate stream so changing their number never shifts the score.
 static pistils(sh){
  const low=sh.type==='orchid';
  if(!low&&sh.type!=='stars')return null;
  const rng=this.random(sh.seed^0x65b1a0f7),points=[];
  const n=low?26:sh.r>=115?39:19;
  for(let i=0;i<n;i++){
   const az=sh.spin+2.39996*i+.47*rng(),z=rng()*2-1;
   const v=(low?.76:.48)*(.34+.66*rng()),span=Math.sqrt(1-z*z)*v;
   const ruby=low?rng()<.72:rng()<.16;
   points.push({x:Math.cos(az)*span,y:Math.sin(az)*span-.047,z:z*v,
    dt:(low?.055:.13)+rng()*(low?.42:.37),
    life:(low?.77:.64)+rng()*.95,phase:6.283*rng(),strength:.42+.66*rng(),
    drag:1.14+.62*rng(),colour:ruby?[255,13+rng()*36,11]:low?[72,226,55]:[70+124*rng(),255,20+60*rng()]});
  }
  return points;
 }
 pistil(g,sh,geo,t){
  const ease=LakeFireworks.ease,{x,y,r,scale}=geo;
  for(const pt of sh.pistils){
   const age=t-pt.dt;
   if(age<=0||age>=pt.life)continue;
   const k=pt.drag,dz=r*pt.z,dx=r*pt.x+geo.carry+dz*geo.axisX,dy=r*pt.y-2*scale+dz*geo.axisY;
   const q=1-Math.exp(-age*k),fall=age-q/k,d=1/(1-dz*q/840);
   const drift=this.wind*scale,weight=geo.gravity*.94;
   const sx=x+d*(dx*q+drift*fall),sy=y+d*(dy*q+weight*fall);
   const level=ease(age/.19)*(1-ease((age/pt.life-.44)/.56))*pt.strength*d*
    (.87+.13*Math.sin(pt.phase+age*17))*(1-ease((sy-300)/30));
   if(level<.026)continue;
   const c=pt.colour,w=(5.3+5.6*pt.strength)*scale;
   this.halo(g,sx,sy,w,w,c,.49*level,.28);
   const R=c[0]*level,G=c[1]*level,B=c[2]*level;
   this.star(sx,sy,5.7*R,5.7*G,5.7*B,2.16);
   // The hot tip leads a short, cooling trace. Motion slows as it falls.
   const back=Math.min(age,.058+.066*pt.strength);
   const delta=(1-q)*Math.expm1(k*back);
   const prev=1/(1-dz*(q-delta)/840),before=fall-back+delta/k;
   const lx=sx-x-prev*(dx*(q-delta)+drift*before);
   const ly=sy-y-prev*(dy*(q-delta)+weight*before);
   const count=Math.ceil(Math.hypot(lx,ly)*this.filmScale);
   for(let i=1;i<count;i++){
    const p=i/count,a=1.39*(1-p)*(1-p);
    this.dot(sx-p*lx,sy-p*ly,a*R,a*G,a*B);
   }
  }
 }
 // A second population of much faster metal fragments. Each fragment
 // sheds its own persistent cloud as it burns. The index is the distance
 // along its trajectory, so adding display frames cannot add more sparks.
 static metals(sh){
  const rand=this.random(sh.seed^0x93d73a19),out=[];
  const count=151;
  const base=sh.spin;
  for(let i=0;i<count;i++){
   const cold=rand()<.29;
   const z=rand()*1.92-.96,phi=rand()*6.283;
   const theta=phi+.093*Math.sin(7*phi+base)+.046*Math.cos(16*phi);
   const reach=(.74+.39*rand())*Math.sqrt(1-.91*z*z)*(1+.115*z);
   const speed=1.15*(.76+.79*rand());
   const hue=rand();
   const rgb=cold?[.025+.041*hue,.156+.207*hue,1]:[1,.191+.26*hue,.012+.043*hue];
   const grain=195;
   const dust=cold?null:new Float32Array(grain*4);
   if(dust)for(let j=0;j<dust.length;j+=4){
    dust[j]=rand()-.5;dust[j+1]=rand()-.5;dust[j+2]=rand()**4;dust[j+3]=rand()*6.283;
   }
   out.push({cold,rgb,dust,z,dx:Math.cos(theta)*reach,dy:Math.sin(theta)*reach,
    delay:cold?.097+.34*rand():.065*rand(),speed,fire:.62+.72*rand(),phase:rand()*6.283,
    life:(cold?1.13:1.99)*(.76+.78*rand()),
    drag:cold?.039+.081*rand():.076+.233*rand(),tail:1.66*(.61+.66*rand())});
  }
  if(sh.at>this.lift){
   for(const m of out){
    m.fire*=.59;m.drag*=.76;
    m.rgb[1]+=m.cold?.146:.036;if(m.cold)m.rgb[0]+=.086;
   }
  }
  return out;
 }
 metalRain(g,sh,geo,t){
  if(t>4.8)return;
  const sm=LakeFireworks.ease,{x,y,r,scale}=geo;
  const spray=sh.metals||(sh.metals=LakeFireworks.metals(sh));
  const cooling=sh.at>LakeFireworks.lift?1-sm((t-2.33)/.48):1;
  if(!cooling)return;
  // Hot air at the centre drifts long after the carrier has passed.
  // Small, differently oriented parcels catch blue light from the first
  // magnesium stars and copper light from slower falling embers.
  const lit=sm((t-.045)/.28)*(1-sm((t-.6)/1.65));
  if(g&&lit>.002){
   const puff=this.colouredSmoke(89,134,255);
   g.save();g.imageSmoothingEnabled=true;
   g.globalCompositeOperation='screen';
   for(let n=0;n<16;n++){
    const theta=sh.spin+2.39996*n,len=(.067+.21*((n*13)%17)/17)*r*(1-Math.exp(-1.87*t));
    const step=Math.sin(n*5.1+sh.spin+t),w=r*(.028+.038*t+.018*step);
    const px=x+len*Math.cos(theta)+this.wind*t*scale*1.29;
    const py=y+len*Math.sin(theta)-scale*t*(3+step*3);
    g.save();g.translate(px,py);g.rotate(theta+.16*step);
    g.globalAlpha=this.intensity*lit*.41*geo.air;
    g.drawImage(puff.canvas,-w*1.9,-w,w*3.8,w*2);g.restore();
   }
   g.restore();
  }
  const limit=Math.min(x,959-x,geo.width*.5-Math.abs(geo.axisX*840))-5;
  const drift=this.wind*scale;
  for(const m of spray){
   const age=t-m.delay;
   if(age<=0||age>=m.life+(m.cold?0:m.tail))continue;
   const {speed:k,z,cold,rgb,life}=m;
   const ax=m.dx+z*geo.axisX,ay=m.dy+z*geo.axisY;
   const slope=Math.min(1,.83+.098*Math.abs(m.dy)+.138*Math.sin(m.phase));
   const reach=Math.min(r*(sh.at>LakeFireworks.lift?1.36:1.79),
    Math.max(1,limit-17*scale)/(.001+Math.abs(ax)),
    Math.max(1,ay<0?y-geo.top-5:geo.bank-y-18*scale)*slope/(.001+Math.abs(ay)));
   const Z=z*r/840,dx=ax*reach*(1-Z),dy=ay*reach*(1-Z);
   const pull=8.6*scale,ageHead=Math.min(age,life);
   const v=1-Math.exp(-k*ageHead),end=v/(1-Z*v),fall=ageHead-v/k;
   // A weak wake eddy bends the head, its glowing path and the
   // deposited powder together. The eddy is fixed in space.
   const wiggle=scale*(cold?.34:1.35),phase=m.phase;
   const hx=x+dx*end+fall*drift+wiggle*end*Math.sin(phase+9*end);
   const hy=y+dy*end+fall*pull+wiggle*end*Math.cos(phase+12*end);
   const heat=m.fire*(1+z*.35)*sm(age/.058)*(1-sm((age/life-.58)/.42));
   const [red,green,blue]=rgb;
   if(heat>.003&&hy<geo.bank-1){
    const tail=Math.min(age,m.drag),u=1-Math.exp(-k*(age-tail)),run=end-u/(1-Z*u);
    const start=end-run;
    const lx=dx*run+drift*(tail-(v-u)/k)+wiggle*(end*Math.sin(phase+9*end)-start*Math.sin(phase+9*start));
    const ly=dy*run+pull*(tail-(v-u)/k)+wiggle*(end*Math.cos(phase+12*end)-start*Math.cos(phase+12*start));
    const length=Math.hypot(lx,ly),n=Math.max(2,Math.ceil(length*(this.fine?1.96:1.15)));
    const power=heat*(cold?4440:3080)*Math.min(1,length/n)*(.84+.31*scale);
    const sx=ly/(length+.1)*.59,sy=-lx/(length+.1)*.59;
    for(let i=0;i<n;i++){
     const s=i/n,e=power*(1-s)*(cold?1:.66+.34*Math.sin(95*(age-s*tail)+m.phase));
     const bend=1.6*wiggle*s*(1-s)*Math.sin(phase+end*22);
     const px=hx-lx*s+bend*sx,py=hy-ly*s+bend*sy;
     this.dot(px,py,red*e,green*e,blue*e);
     if(s<.61&&m.fire>.86){
      const a=.55*e;
      this.dot(px+sx,py+sy,red*a,green*a,blue*a);
      this.dot(px-sx,py-sy,red*a,green*a,blue*a);
     }
    }
    this.star(hx,hy,(cold?689:3220)*heat,(cold?1602:1340)*heat,(cold?4910:147)*heat,cold?2.37:1.66);
    if(cold&&heat>.13)this.halo(g,hx,hy,11*scale,10*scale,[29,79,255],sm((heat-.13)/.2)*Math.min(1,heat*.526),.19);
   }
   if(cold)continue;
   const dust=m.dust,N=dust.length/4;
   const from=Math.floor(N*(1-Math.exp(-k*Math.max(0,age-m.tail))));
   for(let i=from;i<N*v;i++){
    const j=i*4,w=(i+.5+dust[j]*.8)/N,born=-Math.log(1-w)/k;
    const lag=age-born;
    if(lag<=0||lag>m.tail)continue;
    const q=w/(1-Z*w),travelled=born-w/k;
    const spread=(.67+lag*(1+5.24*dust[j+2]))*scale;
    const px=x+dx*q+drift*(travelled+.76*lag)+spread*dust[j]*2.8+wiggle*q*Math.sin(phase+9*q);
    const py=y+dy*q+pull*travelled+3.9*scale*lag*lag+spread*dust[j+1]*2.8+wiggle*q*Math.cos(phase+12*q);
    if(py>=geo.bank-1)continue;
    const f=lag/m.tail,a=m.fire*sm(lag/.038)*sm((born-.038)/.24)*(1-sm((born/life-.49)/.51))*(1-f*f)*
     cooling*(.078+2.61*dust[j+2])*(.76+.32*Math.sin(dust[j+3]+age*18));
    const lum=(this.fine?1510:870)*a;
    // Flecks that have not yet oxidised hold a hotter yellow core
    // longer than the surrounding copper-coloured slag.
    if(dust[j+2]>.72&&a>.075){
     const hot=lum*(.46-.36*f)*sm((a-.075)/.09);
     this.dot(px+.41,py+.12,hot,hot*.68,hot*.19);
     this.dot(px-.34,py-.26,hot,hot*.52,hot*.13);
    }
    this.dot(px,py,lum,green*lum*(1.44-.71*f),blue*lum*(1.32-.92*f));
    if((i&7)===3)this.deposit(px,py,1510*a*.84,green*1510*a,blue*1510*a);
   }
  }
 }
 // Heavy streamers shed hot fragments before the carrier burns out.
 // All samples are functions of the release time. The tip and detached
 // grains share position and velocity at release, not a fixed screen path.
 coals(p,geo,age,deadline,dx,dy,dz,k,wind,gravity){
  const sm=LakeFireworks.ease,life=p.lifetime;
  const {x,y,scale}=geo;
  const shear=p.wobble*scale;
  // Shorter drag time for the small, light fragments. Approximate the
  // exposure of a moving ember by integrating along its velocity.
  for(let i=0;i<5;i++){
   const seed=p.phase+i*2.39996,n=.5+.5*Math.sin(seed);
   const born=life*(.664+i*.053+.021*n),dt=age-born;
   if(dt<=0)break;
   const end=Math.min(deadline-.014,life+.14+.57*n);
   if(age>=end)continue;
   const grain=LakeFireworks.flight(dx,dy,dz,born,k,gravity,wind);
   const tau=3.13+n*2.8,rem=Math.exp(-tau*dt),carry=(1-rem)/tau;
   const drift=wind+shear+Math.sin(seed*3.7)*scale*3.2,fall=(12+14*n)*scale;
   const q=1/(1-(grain.z+grain.vz*carry)/840);
   const px=x+(grain.x+grain.vx*carry+drift*(dt-carry))*q;
   const py=y+(grain.y+grain.vy*carry+fall*(dt-carry))*q;
   if(py>=geo.bank-2)continue;
   const phase=dt/(end-born),temp=(1-sm(phase))*(1-sm((py-geo.bank+19)/17));
   const heat=temp*sm(dt/.10)*p.glow*(.41+.62*n)*(.87+.13*Math.cos(seed+dt*12));
   if(heat<.003)continue;
   const r=331*heat,g=r*(.174+.5*temp),b=r*(.018+.146*temp*temp);
   const vx=(grain.vx*rem+drift*(1-rem))*q,vy=(grain.vy*rem+fall*(1-rem))*q;
   this.dot(px,py,r,g,b);
   this.dot(px-vx*.022,py-vy*.022,r*.62,g*.54,b*.42);
   this.dot(px-vx*.045,py-vy*.045,r*.25,g*.16,b*.08);
   this.deposit(px,py,r*.54,g*.54,b*.54);
  }
 }
 // Switch from equal distances to equal time intervals as the front
 // slows down. A fixed address follows a grain across display scales.
 trail(pt,r,k,willow){
  const cache=this.trails||(this.trails=new WeakMap());
  let t=cache.get(pt);
  if(t&&t.r===r)return t;
  const density=1.56;
  const distance=(r*Math.hypot(pt.x,pt.y)+10)*density,rate=(willow?32:23)*density;
  const cross=Math.max(0,Math.log(k*distance/rate)/k),edge=Math.max(0,distance-rate/k);
  const n=Math.ceil(edge+rate*Math.max(0,pt.lifetime-cross))+1;
  t={r,distance,rate,cross,edge,grains:new Float32Array(4*n)};
  cache.set(pt,t);
  return t;
 }
 burst(g,sh,geo,t,ink,accent){
  if(t<0)return;
  const ease=LakeFireworks.ease,{x,y,r,scale}=geo;
  const willow=sh.type==='willow'||sh.type==='brocade',palm=sh.type==='palm',mini=sh.type==='stars';
  const ring=sh.type==='ring',peony=sh.type==='peony',points=peony||ring;
  const {speed,gravity,carry}=geo;
  const spread=1-Math.exp(-speed*t),drift=this.wind*scale;
  const pulse=ease(t/.079)*(1-ease((t-.04)/.35));
  const light=(1-ease(t/sh.life))*ease(t/.14);
  const core=[255,205,102],spark=sh.type==='bees';
  const cord=sh.type==='crown'||sh.type==='lace',champagne=[255,114,9],glacier=[16,73,255];
  const inner=mini?[ink,accent,ink,accent]:null;
  this.halo(g,x,y,6+spread*r*.40,6+spread*r*.4,core,pulse*.35);
  this.halo(g,x,y,r*(.47+1.18*spread),r*(.47+spread),sh.solo?LakeFireworks.gold:ink,(sh.solo?.044:.089)*light+.108*pulse,.58);
  if(sh.solo)this.cinder(geo,t,sh.at>LakeFireworks.lift?3.7:4.62);
  if(sh.solo)this.metalRain(g,sh,geo,t);
  if(sh.pistils&&t<2.2)this.pistil(g,sh,geo,t);
  if(pulse>0)this.star(x,y,1682*pulse,1280*pulse,896*pulse,2.9);
  if(mini&&t<1.18){
   const bright=ease(t/.19)*(1-ease((t-.32)/.86));
   this.halo(g,x+3*drift*t,y,spread*r*.61+.01,spread*r*.49+.01,ink,.46*bright,.39);
  }
  let j=0;
  for(const pt of sh.stars){
   j++;
   let age=t-pt.delay,remaining=1,splitAge=0;
   if(age<=0)continue;
   const sheds=pt.thick&&!pt.fibre&&!pt.curl&&(willow||palm||pt.silk);
   if(age>=pt.lifetime&&!sheds)continue;
   const k=pt.drag||speed;
   const dz=r*pt.z,dx=r*pt.x+carry+dz*geo.axisX,dy=r*pt.y-3.8*scale+dz*geo.axisY;
   const bend=drift+pt.wobble*6*scale,weight=gravity*(1+.22*pt.wobble);
   if(sheds&&age>pt.lifetime*.664)this.coals(pt,geo,age,sh.life-pt.delay,dx,dy,dz,k,bend,weight);
   if(age>=pt.lifetime)continue;
   let shade=mini?inner[j%4]:pt.layer===0?ink:pt.layer===1?accent:pt.layer===2?(j%4===1?core:ink):glacier;
   if(pt.reprise)shade=LakeFireworks.pigments.straw;
   if(sh.wait)shade=pt.silk?(pt.thick?champagne:ink):pt.layer===1?accent:pt.layer===2?glacier:champagne;
   if(sh.type==='tide')shade=pt.layer?accent:ink;
   if(pt.branches&&age>=pt.split&&(!this.stopping||sh.at+(pt.delay+pt.split)*sh.stretch<=this.stopTime)){
    this.children(g,pt,age,geo,LakeFireworks.splitColour(pt,ink,accent,sh));
    // The carrier no longer travels through its children. Its incandescent
    // wake cools in place during their first few luminous frames.
    const coast=pt.ghost?.105:.18+.085*pt.richness;
    if(age-pt.split>=coast)continue;
    splitAge=age-pt.split;
    remaining=1-ease(splitAge/coast);age=pt.split;
   }
   const p=age/pt.lifetime,travel=1-Math.exp(-age*k),fall=age-travel/k;
   if(pt.fibre){
    this.fibre(pt,geo,age,travel,k,dx,dy,dz,bend,weight);
    if(pt.fleck)this.fleck(pt,geo,age);
    continue;
   }
   if(pt.ghost&&age<pt.split-.116)continue;
   const perspective=1/(1-dz*travel/840);
   const radius=pt.curl*r,omega=pt.spinRate,drag=pt.spinDrag;
   const orbit=radius?radius/(1+drag*age*age):0,angleNow=omega*age+pt.phase;
   const ox=orbit?orbit*Math.sin(angleNow):0,oy=orbit?orbit*Math.cos(angleNow):0;
   const sx=x+((dx+ox)*travel+bend*fall)*perspective,
    sy=y+((dy+oy)*travel+weight*fall)*perspective;
   const twinkle=.5+.5*Math.sin(age*pt.twinkle+pt.phase);
   const carrier=pt.ghost?.15*ease((age-pt.split+.116)/.116):pt.branches?(pt.late?.17+.64*ease((age-pt.split+.23)/.21):.44+.83*ease((age-pt.split+.24)/.19)):1;
   const foot=1-ease((sy-306)/28);
   const strength=remaining*carrier*pt.glow*(mini?1.32:1)*(1-ease((p-(willow?.64:.59))/(willow?.36:.41)))*
    (pt.flitter?.39+1.2*twinkle:.93+(.66*twinkle-.36)*ease(p*2))*(.27*ease(age/.024)+.73*ease(age/.28))*
    (willow?1:foot)*perspective;
   if(strength<.006)continue;
   // Metal-rich trails cool to amber, the ends of a chrysanthemum change
   // colour. Rings and peonies have bright tips with almost no tail.
   const white=.47*(1-ease((age-.009)/(points?.096:.173)));
   const amber=sh.wait&&pt.silk?ease((p-.49+.16*pt.wobble)/.39):willow||palm?ease((p-.63)/.37)*.67:0;
   const dyed=pt.silk&&pt.layer===0?ease((p-.24)/.24)*(1-ease((p-.65)/.29)):0;
   const pearl=sh.solo&&pt.silk;
   const mix=cord&&pt.silk?(pearl?.87-.43*dyed:.27*(1-dyed)):0;
   // The next layer ignites at varying depths in individual grains.
   // Falling gold cools to copper while the coloured tips keep their tint.
   const shift=sh.last?(pt.layer?LakeFireworks.pigments.ice:LakeFireworks.pigments.honey):
    sh.solo&&pt.layer===1&&!pt.reprise?glacier:shade;
   const change=!pt.layer&&!pt.silk&&pt.phase<3.6&&(peony||willow||spark||sh.type==='plume')?
    ease((p-.388+.15*pt.wobble)/.208):0;
   const next=sh.last?LakeFireworks.pigments.bronze:accent;
   const red=shift[0]+change*(next[0]-shift[0]),green=shift[1]+change*(next[1]-shift[1]),blue=shift[2]+change*(next[2]-shift[2]);
   const cr=red+(255-red)*(white+amber)+(champagne[0]-red)*mix;
   const cg=green+(248-green)*white+(122-green)*amber+(champagne[1]-green)*mix;
   const cb=blue+(227-blue)*white+(60-blue)*amber+(champagne[2]-blue)*mix;
   const fringe=willow?ease((age-.49)/1.69):0;
   const apparent=Math.min(1.4,1.24*perspective/geo.z);
   const head=strength*(willow?foot:1)*Math.sqrt(apparent)*(sh.wait&&pt.layer===1?.78:1)*(1-.37*fringe)*(pt.grains?1.48:pt.thick?4.72:points?5.44:willow?2.62:spark||mini?5.31:3.19);
   const flare=twinkle*twinkle*twinkle;
   const tip=(pt.silk?.009+.128*flare:points?.012+.114*flare:.016+.11*flare);
   // Integrate the fast head over a short, finite exposure. A star seen
   // coming towards us scarcely streaks. A lateral star draws a taper
   // tangent to its own trajectory, with a brighter hot centre.
   if(head>.048&&!pt.grains&&!pt.branches){
    const velocity=k*(1-travel),q=perspective,parallax=dz*velocity/840;
    // Differentiate the rotating displacement as well as the flight.
    const u=orbit?velocity-travel*2*drag*age/(1+drag*age*age):0;
    const vx=(dx*velocity+ox*u+oy*omega*travel+bend*travel+parallax*(sx-x))*q;
    const vy=(dy*velocity+oy*u-ox*omega*travel+weight*travel+parallax*(sy-y))*q;
    const shutter=(points?.067:.043)*(.68+.71*flare);
    const len=Math.min(age,shutter),steps=points?6:3;
    const amp=head*(.17+flare*.27);
    for(let n=1;n<=steps;n++){
     const l=n/steps,a=amp*(1-.82*l),lag=l*len;
     this.dot(sx-lag*vx,sy-lag*vy,(cr+72*flare)*a,(cg+67*flare)*a,(cb+56*flare)*a);
    }
    if(flare>.43){
     const energy=head*(flare-.43)*.26;
     this.dot(sx,sy,272*energy,241*energy,208*energy);
    }
   }
   // Hand the head to the flash. The previous wake stays behind
   // and cools, while the children inherit the moving tip.
   const hotHead=splitAge?head*(1-ease(splitAge/.063)):head;
   if(hotHead>0)this.star(sx,sy,(cr+(255-cr)*tip)*hotHead,(cg+(240-cg)*tip)*hotHead,(cb+(215-cb)*tip)*hotHead,pt.thick?2.38:points||mini?2.19:1.48);
   if(mini&&age<.72){
    const gleam=remaining*ease(age/.077)*(1-ease(age/.72))*(.4+twinkle*.91);
    for(let m=1;m<=6;m++){
     const d=.21+m*.099,theta=j*4.1+m*1.1;
     const bx=x+(sx-x)*d+Math.cos(theta)*travel*r*.073,by=y+(sy-y)*d+Math.sin(theta)*travel*r*.073;
     this.star(bx,by,cr*gleam*4.77,cg*gleam*4.68,cb*gleam*4.54,1.72);
    }
   }
   if(points&&pt.layer!==2&&!pt.silk){
    // A small ragged glint follows the brighter pearls. It falls away
    // from the ring instead of drawing a solid ellipse or a row of bulbs.
    if(pt.glow>.664){
     const count=ring?5:3;
     for(let n=1;n<=count;n++){
      const lag=Math.min(age,(.044+.086*p)*n),u=age-lag;
      const m=1-Math.exp(-k*u),q=1/(1-dz*m/840),fall=u-m/k;
      const w=pt.phase+u*9.8+n*41.2;
      const glow=strength*(1-n/(count+.8))*(1.72+1.33*Math.sin(w));
      const ax=x+(dx*m+bend*fall)*q+lag*(drift+3.8*Math.cos(w)*scale);
      const ay=y+(dy*m+weight*fall)*q+lag*scale*(1.39+6*lag+2.2*Math.sin(w));
      this.dot(ax,ay,cr*glow,cg*glow,cb*glow);
     }
    }
    continue;
   }
   // Reconstruct the hot path. Slow coals detach from the front of a
   // streak and drift for longer than the curved, blue-white ignition.
   const length=Math.min(age,pt.tail),before=1-Math.exp(-k*(age-length));
   const du=travel-before;
   const tx=dx*du+bend*(length-du/k),ty=dy*du+weight*(length-du/k);
   const path=Math.sqrt(tx*tx+ty*ty);
   // A bilinear spark covers two film samples per axis. Integrate an
   // almost continuous filament with area conserved across sample counts.
   const lengthFilm=path+length*length*weight*.12+(radius?length*r*(drag?.34:.20):0);
   const track=pt.silk||willow?this.trail(pt,r,k,willow):null;
   let samples,newest,phase=1,volume;
   if(track){
    const a=age<track.cross?travel*track.distance:track.edge+(age-track.cross)*track.rate;
    const b=age-length<track.cross?before*track.distance:track.edge+(age-length-track.cross)*track.rate;
    newest=Math.floor(a);phase=a-newest;
    samples=newest-Math.floor(b);
    volume=Math.max(1,a-b);
   }else volume=samples=Math.max(2,Math.ceil(lengthFilm*1.72));
   // Keep a fixed physical lattice across display scales. Only direct
   // raster coverage changes. The lake, smoke and bank see the same flux.
   const integral=Math.max(2,lengthFilm*2.09+.5)/volume;
   const stride=track?0:length/samples,ratio=track?1:Math.exp(k*stride);
   let decay=1-travel;
   // Compensate for the lower density near slow tips where directional
   // motion used to count the same grain more than once.
   const line=strength*Math.sqrt(apparent)*integral*(willow?1.45:cord&&!sh.solo?1.37:track?1.098:1)*(pt.silk?(pt.grains?.91:pt.thick?2.26:1.43):pt.thick?1.98:pt.grains?.88:willow?1.34:.97);
   const heatMix=pt.silk||willow;
   const shedMetal=!sh.solo&&!sh.wait&&!sh.last&&(pt.thick||pt.grains||palm||sh.type==='tide'||sh.type==='spray');
   const angle=pt.phase,fadeLate=ease((p-.28)/.47);
   const grainSpread=(pt.silk?1.29:willow?.443+fringe*(.48+(pt.fray||.43)*.68):pt.grains?.69:.31)*scale;
   const lasting=(pt.silk?.11:willow?.18:.29)/(this.fine?1:.57);
   // Sample brightness at the emission time, not by a changing sample
   // number. A glint drifts with the grain that produced it.
   const wobble=pt.wobble,relief=drift+3*wobble*scale;
   const thick=pt.thick;
   const pitch=willow?42+pt.twinkle:71;
   const silk=pt.silk,grainOnly=pt.grains;
   const tan=.16+.074*wobble;
   for(let i=1;i<=samples;i++){
    let l,span,grain,f,turn=0;
    if(track){
     const idx=newest+1-i,j=idx*4,table=track.grains;
     // Fill on first use, so jumping to any show time needs no history.
     if(!table[j]){
      const born=idx<track.edge?-Math.log1p(-idx/track.distance)/k:track.cross+(idx-track.edge)/track.rate;
      table[j]=born;table[j+1]=1-Math.exp(-k*born);
      table[j+2]=.5+.5*Math.sin(angle+born*pitch+1.43*Math.sin(born*127));
      table[j+3]=willow?Math.sin(angle+1.8*born)*1.2+.49*Math.sin(born*5.37+angle):0;
     }
     l=table[j];span=table[j+1];grain=table[j+2];turn=table[j+3];
     f=(age-l)/length;
    }else{
     decay*=ratio;
     f=i/samples;l=age-stride*i;span=1-decay;
     grain=.5+.5*Math.sin(angle+l*pitch+1.43*Math.sin(l*127));
    }
    const down=l-span/k,coal=grain*grain;
    const cooling=(i===1?phase:1)*(1-f)*(1+f*(silk?.14:0));
    const ignite=silk?ease(l/tan):1;
    const texture=grainOnly?.031+1.63*coal:silk?.059+1.63*coal+fadeLate*.83*coal:
     heatMix?.17+1.09*grain+fadeLate*(1.44*coal-.14):.29+1.17*grain;
    let a=cooling*line*texture*ignite*(1+fringe*(.95*coal-.58));
    if(a<.013)continue;
    const q=1/(1-dz*span/840);
    const lag=age-l,air=relief*lag;
    const disperse=grainSpread*lag*(.12+1.13*grain);
    // Lighter sparks lag behind the heavy head. Correlated wisps
    // and a crosswind separate the last coals as drag takes over.
    const twist=scale*fringe*turn*lag*(1+.73*fadeLate);
    const gust=willow?fringe*lag*(.39*drift+scale*turn*.48):0;
    const reach=radius?radius*span/(1+drag*l*l):0,theta=omega*l+angle;
    const px=x+(dx*span+bend*down+(reach?reach*Math.sin(theta):0))*q+air+disperse*wobble+twist+gust,
     py=y+(dy*span+weight*down+(reach?reach*Math.cos(theta):0))*q+lag*lag*(silk?3.9:8)*scale+disperse;
    // Each falling grain disappears into the distant bank at its own
    // height. The tip reaching the trees cannot erase the whole wake.
    if(willow&&py>306){
     a*=1-ease((py-306)/28);
     if(a<.013)continue;
    }
    // At a given fragment a hot front turns to granular copper.
    // Scatter the cooling onset along the strand instead of dimming
    // its entire length in sync with the head.
    const scorch=heatMix?fadeLate*f*(.34+.66*coal):0;
    if(willow&&fadeLate>.5)a*=1-(fadeLate-.5)*.75*f*(1-coal);
    const heat=1-(heatMix?.37:.49)*f*(.48+fadeLate*.52)-.109*scorch;
    // Conduction dims the coloured tip before the slower copper grains.
    // Their colour depends on time since separation and on each grain.
    const copper=heatMix?f*(willow||sh.solo?.36:.125)+.245*scorch:
     shedMetal?f*(.21+.24*fadeLate+.13*coal):0;
    const visible=this.fine?a:a*.57;
    const rr=(cr+((heatMix?255:192)-cr)*copper)*visible,gg=(cg+((heatMix?189:66)-cg)*copper)*visible*heat,bb=(cb+((heatMix?89:11)-cb)*copper)*visible*heat*heat;
    this.dot(px,py,rr,gg,bb);
    if((thick||sh.type==='rain'&&apparent>1)&&a>.06){
     const da=(.095+.37*coal)*apparent,dl=(this.fine?.54:.72)*apparent+disperse*.23;
     this.dot(px+dl,py+.26,rr*da,gg*da,bb*da);
     this.dot(px-dl,py-.26,rr*da,gg*da,bb*da);
    }
    if(willow&&fringe>.014&&lag>.07&&coal>.32){
     const phase=pt.phase+l*47.92,sw=disperse*(1.26+.78*coal);
     const q=fringe*(.26+.95*coal);
     this.dot(px+Math.sin(phase)*sw,py+sw,rr*q,gg*q*.898,bb*q*.84);
     if(thick)this.dot(px-sw*Math.cos(phase),py+1.83*sw,rr*q*.63,gg*q*.41,bb*q*.39);
    }
    if(silk&&grain>.612&&lag>.014){
     // Bright white-gold micro-sparks break free of coloured streamers.
     const glitter=(grain-.612)*visible*(.45+.61*Math.sin(angle+l*189))**2;
     const split=scale*(.41+lag*3.77+coal*.74);
     const side=Math.sin(l*147+angle);
     this.dot(px+side*split,py+split*(.31+coal*.65),442*glitter,289*glitter,118*glitter);
    }
    if(heatMix&&grain>.868&&lag>.064){
     const sep=disperse*(1+grain+lag*.68),bur=coal*(.54+.61*fadeLate);
     this.dot(px+sep*Math.sin(47*l+angle),py+sep*.81,rr*bur,gg*bur*.85,bb*bur*.59);
    }
    if(((track?newest+1-i:i)&3)===1)this.deposit(px,py,rr*lasting,gg*lasting,bb*lasting);
   }
  }
 }
 static bankJet(cue,view,i,age){
  const width=view.W/view.s,eye=width/2-view.ox/view.s;
  const anchor=Math.min(960-width/2,Math.max(width/2,cue.camera??eye));
  const mid=eye+(anchor-eye)*cue.inv;
  const scale=Math.min(1,width/428,(this.bankY+view.oy/view.s)/301)*cue.inv;
  const p=i/(cue.n-1);
  return {x:mid+(p-.5)*width*.52,scale:cue.power*scale,
   t:age-(cue.mode==='wave'?p*.61:Math.abs(p-.5)*.10)};
 }
 // Hot fragments peel away from a fan along its actual ballistic arc.
 // Released grains keep the instantaneous velocity, then lose momentum
 // faster than the dense carrier and cool as they settle behind the bank.
 fallout(x,bank,vx,vy,k,terminal,scale,phase,l,ink){
  const wind=this.wind*scale,sm=LakeFireworks.ease;
  for(let j=0;j<16;j++){
   const a=phase+2.39996*j,seed=.5+.5*Math.sin(a*1.72);
   const release=.24+.066*j+.046*seed,dt=l-release;
   if(dt<=0)break;
   const life=.69+.77*seed;
   if(dt>=life)continue;
   const u=Math.exp(-k*release),q=(1-u)/k;
   const x0=x+vx*q+wind*(release-q),y0=bank+vy*q+terminal*(release-q);
   if(y0>=bank)continue;
   const drag=3.1+1.33*seed,carry=-Math.expm1(-dt*drag)/drag;
   const breeze=wind+3.83*scale*Math.cos(a*1.21),fall=terminal*k/drag;
   const px=x0+(vx*u+wind*(1-u))*carry+breeze*(dt-carry);
   const py=y0+(vy*u+terminal*(1-u))*carry+fall*(dt-carry);
   const depth=bank-py;
   if(depth<=0)continue;
   const heat=1-sm(dt/life);
   const f=heat*sm(dt/.071)*sm(depth/8)*(.58+.42*seed)*(.86+.14*Math.sin(14*dt+a));
   const red=f*(228+(ink[0]*1.3-158)*heat);
   const green=f*(49+(.64*ink[1]+41)*heat),blue=f*(5+.79*ink[2]*heat*heat);
   this.dot(px,py,red,green,blue);
   this.dot(px+.36,py-.4,red*.48,green*.43,blue*.41);
   this.deposit(px,py,red*.74,green*.74,blue*.74);
  }
 }
 fans(g,view,world){
  const ease=LakeFireworks.ease;
  for(const cue of this.jets){
   const age=this.elapsed-cue.start;
   if(age<0||age>5.72||this.stopping&&cue.start>this.stopTime)continue;
   this.setPlane(cue);
   const cross=cue.mode==='cross',sweep=cue.mode==='wave';
   const rays=cross?6:sweep?7:13;
   for(let i=0;i<cue.n;i++){
    const rack=LakeFireworks.bankJet(cue,view,i,age);
    const {x,t}=rack,phase=cue.start*7.1+i*4.18;
    const scale=rack.scale*(1+.13*Math.sin(phase)-.043*Math.cos(phase*8));
    if(t<=0||t>5||this.stopping&&this.elapsed-t>this.stopTime)continue;
    const bank=cue.bank,metals=LakeFireworks.pigments;
    const ink=cue.ink===3?LakeFireworks.gold:cue.ink===0?metals.copper:cue.ink===1?metals.ice:i%2?metals.brass:metals.honey;
    const active=ease(t/.07)*(1-ease((t-.21)/.82)),lit=ease(t/.29)*(1-ease((t-.34)/1.24));
    this.smoke(g,x,bank-7*scale,Math.max(.18,scale)*44,t,5,i*.91,ink,.54);
    if(t>3.14)continue;
    this.halo(g,x,bank,49*scale,10,ink,active*.45);
    this.halo(g,x,bank-3,14*scale,14*scale,ink,active*.53);
    this.halo(g,x,bank-23*scale,85*scale,56*scale,ink,lit*.149);
    if(active>.01)this.star(x,bank,915*active,678*active,395*active,1.8);
    if(lit>.001)this.lights.push({x,y:bank-scale*46,color:ink,strength:lit*.145*this.intensity*Math.sqrt(cue.air),
     radius:136*cue.inv,depth:490*cue.z,z:cue.z,bank});
    for(let j=0;j<rays;j++){
     const side=j/(rays-1)-.5;
     const drift=.087*Math.sin(phase+.79*j);
     const angle=(cross?(j<3?-1:1)*(.53+.14*(j%3)):sweep?side*.62+(i%2?-1:1)*.4:side*1.83)+drift;
     const l=t-(sweep?.049*j:cross?.033*(j%3):.268*Math.abs(side))-.031*(1+Math.sin(phase*3+j));
     if(l<=0||l>2.76||this.stopping&&this.elapsed-l>this.stopTime)continue;
     const speed=(cross?247:sweep?198:215)*scale*(.946+.108*Math.sin(phase+j*9.52));
     const end=ease(l/.08)*(1-ease((l-.66-.07*Math.cos(i+j))/1.02));
     const vx=Math.sin(angle)*speed,vy=-Math.cos(angle)*speed,terminal=104*scale;
     // The low shells arc under drag and gravity. The crest burns out
     // above the launch bank, leaving small falling flecks and a smoke curl.
     const k=1.13+.09*Math.sin(j*8.38+phase);
     if(l>.24)this.fallout(x,bank,vx,vy,k,terminal,scale,phase+j*5.73,l,ink);
     if(!end)continue;
     // Fix the spacing to the time since emission, so an expanding
     // plume doesn't redistribute its glitter every time a sample is added.
     const life=Math.min(.78+.13*Math.cos(phase+j),l),step=1/(speed*1.39);
     const n=Math.floor(life/step),inv=1/k,ratio=Math.exp(k*step);
     let air=Math.exp(-k*l);
     for(let z=0;z<=n;z++){
      const f=z*step/life,u=l-z*step,q=(1-air)*inv;
      air*=ratio;
      const x1=x+vx*q+this.wind*scale*(u-q),y1=bank+vy*q+terminal*(u-q);
      if(y1>bank)continue;
      const coal=.5+.5*Math.sin(133*u+phase+j);
      const lace=.5+.5*Math.sin(u*247+Math.sin(u*99+phase)+j*67);
      const power=end*(1-f)*(.42+1.02*coal+.79*lace),a=this.fine?power:power*.655;
      if(!z){
       this.star(x1,y1,ink[0]*end*5.45,ink[1]*end*5.15,ink[2]*end*4.43,2.01);
       if(j%3===1)this.halo(g,x1,y1,13*scale,14*scale,ink,end*.34);
      }
      this.dot(x1,y1,ink[0]*a,ink[1]*a,ink[2]*a);
      if(z%3===1){
       const drift=f*5.1*Math.sin(212*u+phase),fall=f*f*12*scale;
       if(y1+fall<bank)this.dot(x1+drift,y1+fall,399*a,162*a,34*a);
       if(coal>.56&&y1+fall*1.83<bank)this.dot(x1-drift*.69,y1+fall*1.83,224*a,145*a,38*a);
       if(lace>.68&&y1<bank-3){
        const land=Math.min(bank,y1+fall*(.58+lace));
        this.dot(x1+drift*1.64-f*scale,land,211*a,156*a,85*a);
       }
       this.deposit(x1,y1,ink[0]*power*2.4,ink[1]*power*2.4,ink[2]*power*2.4);
      }
     }
    }
   }
  }
 }
 // A reusable low resolution optical-depth field. Billows are advected
 // in world space. The same cloud can be lit again by a later shell.
 static vapour(){
  const ctx=this.surface(96,96),fog=ctx.createImageData(96,96);
  const rand=this.random(73940),lattice=Float32Array.from({length:4096},rand);
  const sample=(x,y)=>{
   const i=Math.floor(x),j=Math.floor(y),f=this.ease(x-i),g=this.ease(y-j);
   const k=(j&63)*64+(i&63),n=((j+1)&63)*64+(i&63);
   return (lattice[k]*(1-f)+lattice[k+1]*f)*(1-g)+(lattice[n]*(1-f)+lattice[n+1]*f)*g;
  };
  for(let j=0;j<96;j++)for(let i=0;i<96;i++){
   const u=i/96,v=j/96,dist=Math.hypot(u-.5,v-.5)*2;
   const a=.54*sample(u*5,v*5)+.28*sample(u*11,v*11)+.13*sample(u*27,v*27)+.05*sample(u*51,v*51);
   const opacity=this.ease((a-.318)*2.57)*this.ease((1-dist)*1.64);
   const k=(j*96+i)*4;fog.data[k]=fog.data[k+1]=fog.data[k+2]=255;
   fog.data[k+3]=opacity*255;
  }
  ctx.putImageData(fog,0,0);return ctx.canvas;
 }
 // Small parcels detach along the paths of actual moving stars. The
 // fresh outer smoke is narrow. The old inner smoke rises and shears
 // downwind, illuminated by all the sources sampled in smoke().
 wake(g,sh,geo,t,alpha){
  if(!sh.stars||t<.13||t>4.92)return;
  const sm=LakeFireworks.ease,scale=geo.scale;
  const strength=alpha*sm((t-.13)/.53)*(1-sm((t-1.26)/3.65));
  if(strength<.003)return;
  const skip=sh.solo?11:sh.last?13:17;
  const {r,x,y}=geo;
  for(let j=2;j<sh.stars.length;j+=skip){
   const p=sh.stars[j];
   if(p.branches||p.grains)continue;
   const k=p.drag||geo.speed,z=p.z*r,step=.19+.055*Math.sin(p.phase);
   const dx=r*p.x+geo.carry+z*geo.axisX,dy=r*p.y+z*geo.axisY-3.8*scale;
   const heading=Math.atan2(dy,dx),length=.076*Math.hypot(dx,dy);
   for(let i=0;i<6;i++){
    const born=step*(.59+i),lag=t-p.delay-born;
    if(lag<0)break;
    const u=1-Math.exp(-born*k),q=1/(1-u*z/840),drop=born-u/k;
    const shear=Math.sin(p.phase+i*1.31+lag*.82);
    const px=x+(u*dx+(this.wind+p.wobble*6)*scale*drop)*q+scale*lag*(this.wind+2.4*shear);
    const py=y+(u*dy+geo.gravity*(1+.22*p.wobble)*drop)*q-scale*lag*(2.5+2*shear);
    const w=scale*(2.46+lag*3.85+u*2.33);
    const l=w*1.58+length*(1-u);
    const weight=sm(lag/.28)*(1-sm(lag/3.74))*(.72+.32*shear);
    g.save();g.translate(px,py);g.rotate(heading+lag*.18*shear);
    g.globalAlpha=Math.min(.34,strength*weight*(.51+u*.42));
    g.drawImage(this.cloud.canvas,-l,-w,l*2,w*2);g.restore();
   }
  }
 }
 // Sample the incident spectrum at the actual depth of each cloud.
 smokeLight(px,py,t,colour){
  const sm=LakeFireworks.ease;
  let light=.24*Math.exp(-t*.87),r=0,b=0,green=0;
  for(const l of this.lights){
   const dx=l.x-px,dy=l.y-py;
   const dz=(l.z-this.range)*281;
   const a=l.strength/(1+(dx*dx+dy*dy+dz*dz)/(l.radius*l.radius*.27));
   light+=a;r+=a*l.color[0];green+=a*l.color[1];b+=a*l.color[2];
  }
  const softness=1/(1+light),base=(1-sm(t/3))*.15;
  return {r:(57.75+r+colour[0]*base)*softness,
   g:(55.5+green+colour[1]*base)*softness,b:(66+b+colour[2]*base)*softness,softness};
 }
 colouredSmoke(r,g,b){
  // Rotate the smoke canvases between draws. Repainting the
  // same canvas after every draw forces the browser to snapshot it.
  const index=this.cloudCursor;
  this.cloudCursor=(index+1)%32;
  let tile=this.cloudTiles[index];
  if(!tile){
   const ctx=LakeFireworks.surface(96,96);
   ctx.drawImage(this.noise,0,0);
   // Opaque source-atop retains the original vapour alpha across colours.
   ctx.globalCompositeOperation='source-atop';
   tile=this.cloudTiles[index]={ctx,colour:-1};
  }
  const colour=r*65536+g*256+b;
  if(tile.colour===colour)return tile.ctx;
  tile.colour=colour;
  tile.ctx.fillStyle='rgb('+r+','+g+','+b+')';
  tile.ctx.fillRect(0,0,96,96);
  return tile.ctx;
 }
 tintCloud({r,g,b}){
  this.cloud=this.colouredSmoke(Math.round(r),Math.round(g),Math.round(b));
 }
 smoke(g,x,y,size,t,life,spin,colour,level=1,sh=null,geo=null){
  if(t<.07||t>=life)return;
  const sm=LakeFireworks.ease;
  const density=sm((t-.07)/.61)*(1-sm((t-.62)/(life-.62)))*level*this.intensity;
  if(density<.006)return;
  const wind=this.wind*t*1.72/this.range,buoyancy=4.3*t/this.range;
  const px=x+wind,py=y-buoyancy;
  // A divided plume paints both flanks independently. Only its wake
  // uses the centre tint, so skip the unused offscreen draw otherwise.
  const divided=level>=.7;
  const hasWake=sh?.stars&&t>=.13&&t<=4.92&&
   (sh.solo||sh.wait||sh.last||sh.type==='tide'||sh.type==='lace'||sh.type==='brocade');
  let alpha=0;
  if(!divided||hasWake){
   const center=this.smokeLight(px,py,t,colour);
   this.tintCloud(center);
   alpha=density*(.305+.58*(1-center.softness))*Math.sqrt(this.air);
  }
  g.save();g.globalCompositeOperation='source-over';g.imageSmoothingEnabled=true;
  const expansion=.32+.49*sm(t/1.68)+.075*t;
  const n=divided?8:2;
  if(hasWake)this.wake(g,sh,geo,t,alpha*1.76);
  // Opposing bursts may illuminate opposite flanks. Group parcels by
  // their fixed azimuth so that a changing wind can't flip their colour.
  for(let flank=0;flank<=(divided?1:0);flank++){
   let opacity=alpha;
   if(divided){
    const side=flank?1:-1;
    const local=this.smokeLight(px+side*size*expansion*.48+wind*.42,py,t,colour);
    this.tintCloud(local);
    opacity=density*(.305+.58*(1-local.softness))*Math.sqrt(this.air);
   }
   for(let j=0;j<n;j++){
    const angle=spin+j*2.39,dir=Math.cos(angle);
    if(divided&&(dir>0)!==!!flank)continue;
    const radius=size*expansion*(.46+.22*Math.sin(j*9.4+spin)**2);
    const x1=px+dir*size*expansion*.52+wind*.13*j;
    const y1=py+Math.sin(angle)*size*expansion*.31+3*Math.sin(t*.51+j);
    g.save();g.globalAlpha=opacity;g.translate(x1,y1);g.transform(1,0,.23*Math.sin(spin+t*.36+j),.72,0,0);
    g.rotate(angle-.049*t);g.drawImage(this.cloud.canvas,-radius,-radius,radius*2,radius*2);g.restore();
   }
  }
  g.restore();
 }
 // Successive parcels leave the lift at different altitudes. The bottom
 // has already moved downwind while the last curl still hugs the fuse.
 // One colour pass per trail, modulated by spatially separated nearby lights.
 fuseMist(g,sh,geo,t){
  const age=t+sh.up,sm=LakeFireworks.ease;
  if(t>2.89||age<.1)return;
  const size=geo.scale,red=sh.wait||sh.solo||sh.last||sh.type==='stars'||sh.type==='orchid';
  const x=.42*geo.base+.58*geo.x,y=.34*geo.bank+.66*geo.y;
  let er=0,eg=0,eb=0,power=0;
  for(const src of this.lights){
   const dz=(src.z-geo.z)*277,d2=(x-src.x)**2+(y-src.y)**2+dz*dz;
   const p=src.strength/(1+d2/(src.radius*src.radius*.25));
   power+=p;er+=src.color[0]*p;eg+=src.color[1]*p;eb+=src.color[2]*p;
  }
  const extra=sh.wait?.43:red?1.69*(1-sm((t+.13)/1.07))+.23:.171;
  const k=1/(1+power+extra),mix=(p,v)=>Math.min(244,Math.round((p+v+71)*k));
  const q=this.colouredSmoke(mix(er,extra*255),mix(eg,red?16:41),mix(eb,red?19:47));
  const height=geo.bank-geo.y,coefficient=(.27+.25*sm(power)+(red?.424*(1-sm((t+.08)/.71)):0))*this.intensity*geo.air;
  const count=sh.r>110?23:15;
  g.save();g.globalCompositeOperation='source-over';g.imageSmoothingEnabled=true;
  for(let i=0;i<count;i++){
   const u=(i+.5)/count,lag=age-u*sh.up;
   if(lag<.02||lag>3.1)continue;
   const phase=u*26.3+sh.spin,distort=Math.sin(phase+.73*lag);
   const curl=Math.sin(phase*2.26-.86*lag)+.45*Math.sin(phase*4+.61*lag);
   const bend=(.54*Math.sin(phase*.57+lag)+.81*distort)*lag;
   const wx=geo.x+(geo.base-geo.x)*(1-u)+size*((1.18+u*.69)*this.wind*lag+bend*4.6+curl*(1+lag*1.92));
   const wy=geo.y+height*(1-u)*(1-.92*u)-size*(4.3*lag+bend);
   const d=height*(1.92-1.84*u)/count,width=size*((red?4.1:2.1)+(red?6.3:4.4)*lag+.97*distort+curl);
   const alpha=coefficient*(sh.wait?.415:1)*sm(lag/.21)*(1-sm((lag-.14)/2.96))*(.71+.18*distort+.107*curl)*(red?.38+.62*sm((2.03-lag)/1.73):1);
   if(alpha<.006)continue;
   const h=d*1.04+width*.89;
   g.save();g.globalAlpha=alpha;
   g.translate(wx,wy);g.transform(i%2===0?1:-1,0,.13*distort+.05*this.wind+.56*(geo.base-geo.x)/height,1,0,0);
   g.rotate(.37*curl);
   g.drawImage(q.canvas,-width,-h,width*2,h*2);
   if(red){
    g.globalAlpha=alpha*.43;
    g.rotate(1.42+lag*.31);
    const w=1.41*width+1.3;
    g.drawImage(q.canvas,-w+width*distort,-w*.94+width*.67*curl,w*2,w*1.91);
   }
   g.restore();
  }
  g.restore();
 }
 // High-resolution film plane for the hot cores only. All nearby emitters
 // accumulate into *one* linear RGB buffer before the roll-off, including
 // streaks crossing the same subpixel. Bin to world pixels for the broader
 // optical scatter. Dirty addresses avoid scanning a 2-megapixel sky per pass.
 film(high){
  const factor=high?2:1;
  if(this.filmScale===factor&&this.radiance)return;
  this.filmScale=factor;
  const w=factor*960,h=factor*344;
  this.filmWidth=w;
  // Keep one backing store at the largest scale actually used. A resize
  // can cross the quality threshold repeatedly while portrait mode settles.
  let store=this.reservoir;
  const n=w*h;
  if(!store||store.sites<n){
   store=this.reservoir={sites:n,raw:new Float32Array(n*3),dirty:new Uint32Array(n/32),mask:new Uint8Array(n)};
   if(high){
    store.film=LakeFireworks.surface(w,h);
    store.image=store.film.createImageData(w,h);
    store.packed=new Uint32Array(store.image.data.buffer);
   }
  }else{
   store.raw.fill(0,0,n*3);store.dirty.fill(0,0,n/32);store.mask.fill(0,0,n);
  }
  this.radiance=store.raw.subarray(0,n*3);
  this.workList=store.dirty.subarray(0,n/32);
  this.coverage=store.mask.subarray(0,n);
  this.dirty=0;
  this.fine=high?store.film:null;
  this.negative=high?store.image:this.image;
  this.negative32=high?store.packed:this.words;
  this.negative32.fill(0xff000000);
  this.exposed={l:0,r:0,t:0,b:0};
  for(const k of this.occluders){
   const j=k>>2,p=high?((j/960|0)*1920+(j%960))*2:j;
   this.coverage[p]=1;
   if(high){this.coverage[p+1]=this.coverage[p+w]=this.coverage[p+w+1]=1}
  }
 }
 expose(left,right,top){
  const raw=this.radiance,film=this.negative32,cover=this.coverage,queue=this.workList;
  const high=this.filmScale>1,low=this.words;
  const reserve=this.neutralReserve||0;
  let l=1920,rim=0,t=688,base=0;
  // Whole pixels are accumulated independently. The low-resolution buffer
  // below is only the prefiltered light for bloom, never the core texture.
  // Walk the active bits in scanline order. Even with a full finale the
  // working set is contiguous instead of millions of scattered reads.
  for(let index=0;index<queue.length;index++){
   let mask=queue[index];if(!mask)continue;
   queue[index]=0;
   while(mask){
    const pos=(index<<5)+31-Math.clz32(mask&-mask),i=pos*3;
    mask&=mask-1;
    let r=raw[i],g=raw[i+1],b=raw[i+2];
    if(cover[pos]){r*=.17;g*=.17;b*=.17}
    raw[i]=raw[i+1]=raw[i+2]=0;
    const peak=Math.max(r,g,b);
    if(peak<.22)continue;
    const hot=peak/(peak+1400);
    // Preserve thin, sub-pixel filaments after the shoulder in the
    // final composite. The common gain keeps each powder's hue, with
    // a small neutral component only for incandescent cores.
    const neutral=Math.min(r,g,b)/peak;
    const f=(255-reserve*neutral)/(43+peak);
    // Inverse veiling glare. Subtract only a fraction of the shared
    // neutral floor along the existing hue axis. This leaves physically
    // white sparks and the peak channel intact, even in a dense volley.
    const white=hot*hot*.09-.36*neutral;
    const R=(r+(peak-r)*white)*f+.5|0,G=(g+(peak-g)*white)*f+.5|0,B=(b+(peak-b)*white)*f+.5|0;
    film[pos]=0xff000000|(B<<16)|(G<<8)|R;
    if(high){
     const y=pos/1920|0,x=pos-y*1920;
     if(x<l)l=x;if(x>rim)rim=x;
     if(y<t)t=y;if(y>base)base=y;
     const j=(y>>1)*960+(x>>1);
     // Only diffuse the residual headroom. Keep the direct image
     // sharp where several colours cross. A single-colour filament
     // retains its glow even beside a white ignition.
     const floor=Math.min(R,G,B);
     if(floor<16)low[j]+=(R>>2)|((G>>2)<<8)|((B>>2)<<16);
     else{
      // Reserve headroom early when complementary trails cross.
      // This only narrows the diffuse skirt, never the sharp direct ray.
      const d=floor-16,diffuse=.25-.147*d*d/(d*d+4510);
      low[j]+=(R*diffuse|0)|((G*diffuse|0)<<8)|((B*diffuse|0)<<16);
     }
    }
   }
  }
  if(high){
   // Filter taps must see the unlit margin around the current exposure,
   // never an old shell. Clear the full previous span even after a pan.
   const rect=this.exposed;
   rect.l=Math.max(0,l-4);rect.r=Math.min(1920,rim+5);
   rect.t=Math.max(0,t-4);rect.b=Math.min(688,base+5);
  }
  this.dirty=0;
 }
 // Integrate extended light across the whole visible lake. The shape of
 // the specular image and the diffuse illumination have different support:
 // hot fragments may cluster on one side, scattered light still reaches
 // both banks. Store the floor, the middle and the near response separately.
 lakeExposure(row,i){
  // A monotone shoulder per band for the diffuse return. A green
  // reflection must not dim a neighbouring red one on the same wave.
  const r=row[i],g=row[i+1],b=row[i+2];
  row[i]=r/Math.sqrt(1+(r/124)**2);
  row[i+1]=g/Math.sqrt(1+(g/124)**2);
  row[i+2]=b/Math.sqrt(1+(b/124)**2);
 }
 waterLight(){
  const band=this.waterBand||(this.waterBand=new Float32Array(320*9));
  band.fill(0);
  const gain=1/Math.max(.00001,this.intensity);
  for(const src of this.lights){
   const altitude=Math.max(0,src.bank-src.y);
   const sigma=33+src.radius*.164+altitude*.098;
   const h=altitude/(210+altitude*.42),base=src.strength*gain;
   const far=base*(.298-.161*h),middle=base*(.151+.116*h),near=base*(.069+.121*h);
   const {color:c}=src;
   for(let i=0,j=0;i<320;i++,j+=9){
    const dx=(i*3+1.5-src.x)/sigma,q=dx*dx;
    const a=far/(1+q*1.88),b=middle/(1+q*1.52),d=near/(1+q*1.09);
    band[j]+=c[0]*a;band[j+1]+=c[1]*a;band[j+2]+=c[2]*a;
    band[j+3]+=c[0]*b;band[j+4]+=c[1]*b;band[j+5]+=c[2]*b;
    band[j+6]+=c[0]*d;band[j+7]+=c[1]*d;band[j+8]+=c[2]*d;
   }
  }
  return band;
 }
 // Separable, symmetric scattering kernel. A wide faint lobe receives
 // light even when the narrow reflection has missed that particular wave.
 lakeScatter(){
  const a=this.field,b=this.scatter||(this.scatter=new Float32Array(a.length));
  b.set(a);
  for(let row=0;row<a.length;row+=768){
   const end=row+768;
   // Keep the three independent recurrences in registers. Match the
   // rounding of every original Float32 store, including at the turn.
   let r=b[row],g=b[row+1],l=b[row+2];
   for(let j=row+3;j<end;j+=3){
    b[j]=r=Math.fround(.29*b[j]+.71*r);
    b[j+1]=g=Math.fround(.29*b[j+1]+.71*g);
    b[j+2]=l=Math.fround(.29*b[j+2]+.71*l);
   }
   for(let j=end-6;j>=row;j-=3){
    b[j]=r=Math.fround(.29*b[j]+.71*r);
    b[j+1]=g=Math.fround(.29*b[j+1]+.71*g);
    b[j+2]=l=Math.fround(.29*b[j+2]+.71*l);
   }
  }
  for(let j=768;j<a.length;j++)b[j]=.185*b[j]+.815*b[j-768];
  for(let j=a.length-769;j>=0;j--)b[j]=.185*b[j]+.815*b[j+768];
  return b;
 }
 // Fine capillary ripples modulate the main wind waves. Phase is
 // continuous in world space, even on a paused or low-refresh display.
 static capillaries(){
  const grid=new Float32Array(320*128*4);
  for(let j=0;j<128;j++){
   const z=74*Math.log1p(j*.029);
   for(let x=0;x<320;x++){
    const i=(j*320+x)*4;
    const a=x*.415+z*1.325+.92*Math.sin(x*.186+z*.85)+.93*Math.cos(x*.057-z*.21),
     b=x*.283-z*.526+2.19*Math.sin(x*.109+z*.73)+1.12*Math.sin(x*.237-z*.19);
    grid[i]=Math.sin(a);grid[i+1]=Math.cos(a);
    grid[i+2]=Math.cos(b);grid[i+3]=Math.sin(b);
   }
  }
  return grid;
 }
 // Break each glint into an antialiased curved ribbon. The wave field
 // sets its colour, subpixel height, width and motion. Vertical coverage
 // is a compact quadratic spline with unit integral; an arbitrarily small
 // movement cannot make a horizontal row switch on or off.
 crests(row,y,left,right){
  const dst=this.sheen;
  for(let i=left;i<right;i++){
   const k=i*4,j=i+1===right?k:k+4;
   const r=row[k],g=row[k+1],b=row[k+2],shift=row[k+3];
   const r2=row[j],g2=row[j+1],b2=row[j+2];
   if(r+g+b+r2+g2+b2<.7)continue;
   const dr=(r2-r)/3,dg=(g2-g)/3,db=(b2-b)/3,ds=(row[j+3]-shift)/3;
   // Three consecutive subpixels of the curved ribbon. Keep the taps
   // explicit on this hot path, including their original clamped writes.
   const start=(y<<1)+.5+shift;
   {
    const center=start;
    const a=(center+.5)|0,f=center-a;
    if(a>=1&&a<=254){
     const upper=(.5-f)*(.5-f)*.5,lower=(.5+f)*(.5+f)*.5,mid=1-upper-lower;
     const p=(a*960+i*3)<<2;
     const R=r,G=g,B=b;
     dst[p-3840]+=upper*R;dst[p-3839]+=upper*G;dst[p-3838]+=upper*B;
     dst[p]+=mid*R;dst[p+1]+=mid*G;dst[p+2]+=mid*B;
     dst[p+3840]+=lower*R;dst[p+3841]+=lower*G;dst[p+3842]+=lower*B;
    }
   }
   {
    const center=start+ds;
    const a=(center+.5)|0,f=center-a;
    if(a>=1&&a<=254){
     const upper=(.5-f)*(.5-f)*.5,lower=(.5+f)*(.5+f)*.5,mid=1-upper-lower;
     const p=(a*960+i*3+1)<<2;
     const R=r+dr,G=g+dg,B=b+db;
     dst[p-3840]+=upper*R;dst[p-3839]+=upper*G;dst[p-3838]+=upper*B;
     dst[p]+=mid*R;dst[p+1]+=mid*G;dst[p+2]+=mid*B;
     dst[p+3840]+=lower*R;dst[p+3841]+=lower*G;dst[p+3842]+=lower*B;
    }
   }
   {
    const center=start+2*ds;
    const a=(center+.5)|0,f=center-a;
    if(a>=1&&a<=254){
     const upper=(.5-f)*(.5-f)*.5,lower=(.5+f)*(.5+f)*.5,mid=1-upper-lower;
     const p=(a*960+i*3+2)<<2;
     const R=r+dr*2,G=g+dg*2,B=b+db*2;
     dst[p-3840]+=upper*R;dst[p-3839]+=upper*G;dst[p-3838]+=upper*B;
     dst[p]+=mid*R;dst[p+1]+=mid*G;dst[p+2]+=mid*B;
     dst[p+3840]+=lower*R;dst[p+3841]+=lower*G;dst[p+3842]+=lower*B;
    }
   }
  }
 }
 // Daytime refraction skips a conservative rectangle around each new pad.
 // A luminous reflection must instead see the actual coverage of the two
 // evolving transparent plant layers, including the gaps under the stems.
 pondReceiver(g,world){
  const patches=this.patches||(this.patches=[]);patches.length=0;
  if(!world)return;
  const blend=world.worlds?world.amount:0;
  if(!this.pondTiles)this.pondTiles=[];
  for(let i=0;i<2;i++){
   const w=i?world.worlds?.[1]:(world.base||world),e=w?.ecology;
   if(!e?.layers||!e.model.pads.some(p=>p.stage>0))continue;
   const mix=(i?blend:1-blend)*w.clock.summer*(1-w.clock.ice);
   if(mix<.004)continue;
   const left=Math.round(e.model.patch.x)-84,source=left-(e.pondOffset||0);
   const tile=this.pondTiles[i]||(this.pondTiles[i]={g:LakeFireworks.surface(168,128)});
   const key=[e.pondStamp,e.model.waterRevision,left,source,i?world.viewKey:''].join('/');
   if(tile.e!==e||tile.key!==key){
    tile.e=e;tile.key=key;tile.left=left;
    const ctx=tile.g;ctx.clearRect(0,0,168,128);
    for(let m=1;m<=2;m++)ctx.drawImage(e.layers[m],source,344,168,128,0,0,168,128);
    if(i&&world.masks?.[1]){
     ctx.save();ctx.globalCompositeOperation='destination-in';
     const mask=world.masks[1];
     ctx.drawImage(mask,left,0,168,mask.height,0,0,168,128);ctx.restore();
    }
   }
   tile.alpha=mix;patches.push(tile);
   const p=this.sampleLight(left+84);
   g.save();g.globalCompositeOperation='source-over';
   g.globalAlpha=mix*this.dim*(.177+.27*p.level);
   g.drawImage(tile.g.canvas,left,344);g.restore();
  }
 }
 shadePond(ctx,scale){
  if(!this.patches?.length)return;
  ctx.save();ctx.globalCompositeOperation='destination-out';
  for(const tile of this.patches){
   ctx.globalAlpha=.973*tile.alpha;
   ctx.drawImage(tile.g.canvas,tile.left,scale===1?344:0,168,128*scale);
  }
  ctx.restore();
 }
 reflection(view){
  if(this.x1<this.x0&&!this.lights.length)return;
  const ambient=this.waterLight(),field=this.field;
  const scratch=this.blur||(this.blur=new Float32Array(field.length));
  // Filter the radiance itself once, not each colour after compositing.
  for(let k=3;k<field.length-3;k++)scratch[k]=(field[k-3]+2*field[k]+field[k+3])*.25;
  for(let k=768;k<field.length-768;k++)field[k]=(scratch[k-768]+2*scratch[k]+scratch[k+768])*.25;
  const wide=this.lakeScatter();
  const {lake,time,ox,W,s}=view,basis=lake?lake.field:LakeSurface.prepare();
  const {table,falloff}=basis,light=this.light;
  const left=Math.max(0,Math.floor((-ox/s-9)/3));
  const right=Math.min(320,Math.ceil(((W-ox)/s+9)/3));
  // Keep the diffuse return over the whole lake. Only cull the much
  // costlier refracted samples. The support comes from the filtered light,
  // independent of the position of the last visible spark. Twelve cells
  // cover the extreme wave slope and interpolation footprint on both sides.
  let min=256,max=-1;
  for(let row=0;row<field.length;row+=768){
   for(let i=0;i<min;i++){
    const p=row+3*i;if(field[p]+wide[p]+field[p+1]+wide[p+1]+field[p+2]+wide[p+2]>.31){min=i;break}
   }
   for(let i=255;i>max;i--){
    const p=row+3*i;if(field[p]+wide[p]+field[p+1]+wide[p+1]+field[p+2]+wide[p+2]>.31){max=i;break}
   }
  }
  const from=Math.max(left,Math.floor((min-21)*4/3)),to=Math.min(right,Math.ceil((max+5)*4/3));
  const pixels=this.words||(this.words=new Uint32Array(light.buffer,light.byteOffset,light.length>>2));
  const t=this.reduced?0:time,sm=LakeFireworks.ease;
  const ripples=this.grain||(this.grain=LakeFireworks.capillaries());
  const ca=Math.cos(t*1.83),sa=Math.sin(t*1.83),cb=Math.cos(t*1.21),sb=Math.sin(t*1.21);
  const a=Math.cos(t*1.54),b=-Math.sin(t*1.54),c=Math.cos(t*2.12),d=Math.sin(t*2.12),
   e=Math.cos(t*2.83),f=-Math.sin(t*2.83),u=Math.cos(t*.82),v=-Math.sin(t*.82);
  const widthGain=.47+.53*Math.min(1,W/s/600);
  // Interpolate the three subpixels of each surface cell. The former
  // repeated bright/dark triplets made a vertical comb on still water.
  const row=this.wetRow||(this.wetRow=new Float32Array(320*3));
  const crests=this.wetEdge||(this.wetEdge=new Float32Array(320*4));
  if(!this.sheen){
   this.sheen=new Uint8ClampedArray(960*256*4);
   this.sheenWords=new Uint32Array(this.sheen.buffer);
  }
  this.sheenWords.fill(0xff000000);
  for(let j=1;j<127;j++){
   // The daylight refraction guard spans entire clumps. Here the sky
   // remains visible in the gaps, right up to the actual waterline.
   const depth=j/128,offset=(344+j)*3840,bank=falloff[j]*sm((128-j)/9),Y=j/3+1;
   const near=sm((depth-.46)/.55),far=1-sm(depth/.51),mid=1-far-near;
   for(let i=left;i<right;i++){
    const id=j*320+i,k=id*8,idx=i*3;
    const mask=bank;
    if(mask<=.0001){
     row[idx]=row[idx+1]=row[idx+2]=0;
     const p=i*4;crests[p]=crests[p+1]=crests[p+2]=crests[p+3]=0;continue
    }
    let first=table[k]*a+table[k+1]*b,second=table[k+2]*c+table[k+3]*d;
    let third=table[k+4]*e+table[k+5]*f,fourth=table[k+6]*u+table[k+7]*v;
    const li=id*4;
    let small=ripples[li]*ca+ripples[li+1]*sa,cross=ripples[li+2]*cb+ripples[li+3]*sb;
    let slope=table[k+3]*c-table[k+2]*d;
    // The frozen surface keeps its facets while the light changes.
    // Blend slopes, including the quadrature and diffuse return, before
    // refraction. Bank attenuation and lily shadows are not ice.
    const mobility=lake?.strength?lake.strength[i]+lake.gap[i]*basis.iceGap[id]:1;
    if(mobility<.85){
     const ice=1-sm(mobility/.85);
     first+=ice*(table[k]-first);second+=ice*(table[k+2]-second);
     third+=ice*(table[k+4]-third);fourth+=ice*(table[k+6]-fourth);
     small+=ice*(ripples[li]-small);cross+=ice*(ripples[li+2]-cross);
     slope+=ice*(table[k+3]-slope);
    }
    const wave=first+second+third+fourth;
    const align=wave+.61*third+.26*small-.16*cross-.083;
    const ridge=1/(1+align*align*33);
    // Grazing rays catch the windward slope. At the near bank, capillary
    // troughs separate bright ribbons without changing their mean hue.
    const ripple=(.062+.068*depth)*(.74*small+.41*cross+.36*fourth);
    const bounce=.81+.058*ridge+.081*wave+.054*small+.033*cross+ripple;
    if(i<from||i>=to){
     const par=mask*bounce*1.34;
     for(let ch=0,h=i*9;ch<3;ch++,h++){
      const diffuse=par*(ambient[h]*far+ambient[h+3]*mid+ambient[h+6]*near);
      row[idx+ch]=diffuse;
     }
     this.lakeExposure(row,idx);
     continue;
    }
    const face=wave*.81+slope*.77+.23*fourth+.32*small+.39*cross;
    // Daytime refraction power already contains the padding around
    // each leaf. Reconstruct the open-water roughness before that mask.
    const fluid=lake?.strength?mobility*mask:lake?.power[id];
    const open=lake?.37+.63*Math.min(1,fluid*1.29):.54;
    const x=i*.75+8.375;
    const bend=first-second+.6*third+.29*small;
    const xx=Math.min(254.99,Math.max(0,x+bend*(1.1+4.25*depth)*(.14+open)));
    const height=Y+face*(1.69+depth*16.7)*(.23+open);
    const yy=Math.min(46.99,Math.max(0,height));
    const ix=xx|0,iy=yy|0,fx=xx-ix,fy=yy-iy,m=(iy*256+ix)*3;
    const pa=(1-fx)*(1-fy),pb=fx*(1-fy),pc=(1-fx)*fy,pd=fx*fy;
    const taper=sm(height*.55)*sm((47-height)*.33);
    // Coherent phase of the capillary wave, not random noise per row.
    // Ice admits a wider, softer return from the sky than open water.
    const gloss=widthGain*taper*(.045+open*(.071+2.02*ridge*ridge))*(.91+.34*cross+ripple);
    const roughness=widthGain*(.07+.047*open+.028*small+.096*ridge);
    const tx=Math.max(0,Math.min(254.99,x+bend*(.48+depth*1.45))),ty=Y+face*(1.3+3*depth);
    const px=tx|0,py=Math.max(0,Math.min(46,ty|0)),wi=(py*256+px)*3;
    const dx=tx-px,dy=Math.max(0,Math.min(1,ty-py)),wx=(1-dx)*(1-dy),wy=dx*(1-dy),wz=(1-dx)*dy,ww=dx*dy;
    const bit=i*4;
    // Sample RGB independently so that a bright reflection never
    // steals another hue's highlight. Unrolled for the full-lake pass.
    const ridgeLight=.033+(.175+1.36*open)*ridge*ridge;
    const fac=mask*(.57+.29*open);
    crests[bit+3]=(.33+depth*.87)*(.52*first+1.21*second-.65*cross+.71*small+.61*fourth)+.27*small;
    {
     const n=m,t=wi,h=i*9;
     const broad=ambient[h]*far+ambient[h+3]*mid+ambient[h+6]*near;
     const diff=wide[t]*wx+wide[t+3]*wy+wide[t+768]*wz+wide[t+771]*ww;
     const reflected=field[n]*pa+field[n+3]*pb+field[n+768]*pc+field[n+771]*pd;
     row[idx]=mask*(broad*bounce*1.34+1.24*diff*roughness+(.015+.043*(1-open))*reflected*taper);
     const core=fac*(reflected*gloss+diff*ridgeLight);
     crests[bit]=1.54*core/(1+core/118);
    }
    {
     const n=m+1,t=wi+1,h=i*9+1;
     const broad=ambient[h]*far+ambient[h+3]*mid+ambient[h+6]*near;
     const diff=wide[t]*wx+wide[t+3]*wy+wide[t+768]*wz+wide[t+771]*ww;
     const reflected=field[n]*pa+field[n+3]*pb+field[n+768]*pc+field[n+771]*pd;
     row[idx+1]=mask*(broad*bounce*1.34+1.24*diff*roughness+(.015+.043*(1-open))*reflected*taper);
     const core=fac*(reflected*gloss+diff*ridgeLight);
     crests[bit+1]=1.54*core/(1+core/118);
    }
    {
     const n=m+2,t=wi+2,h=i*9+2;
     const broad=ambient[h]*far+ambient[h+3]*mid+ambient[h+6]*near;
     const diff=wide[t]*wx+wide[t+3]*wy+wide[t+768]*wz+wide[t+771]*ww;
     const reflected=field[n]*pa+field[n+3]*pb+field[n+768]*pc+field[n+771]*pd;
     row[idx+2]=mask*(broad*bounce*1.34+1.24*diff*roughness+(.015+.043*(1-open))*reflected*taper);
     const core=fac*(reflected*gloss+diff*ridgeLight);
     crests[bit+2]=1.54*core/(1+core/118);
    }
    this.lakeExposure(row,idx);

   }
   // Pack the three samples without a second colour pass. Linear
   // interpolation of the soft return is independent of the narrow crests.
   if(from<to)this.crests(crests,j,from,to);
   let r0=row[left*3],g0=row[left*3+1],b0=row[left*3+2];
   for(let i=left,p=(offset>>2)+left*3;i<right;i++,p+=3){
    const n=i*3,r=row[n],g=row[n+1],b=row[n+2],m=i+1>=right?n:n+3;
    const r2=row[m],g2=row[m+1],b2=row[m+2];
    const R=r*2+1.5,G=g*2+1.5,B=b*2+1.5;
    pixels[p]=0xff000000|((R+r0)/3)|(((G+g0)/3)<<8)|(((B+b0)/3)<<16);
    pixels[p+1]=0xff000000|(r+.5)|((g+.5)<<8)|((b+.5)<<16);
    pixels[p+2]=0xff000000|((R+r2)/3)|(((G+g2)/3)<<8)|(((B+b2)/3)<<16);
    r0=r;g0=g;b0=b;
   }
  }
  this.lightReeds(ambient,left,right);
 }
 // Recover the stems and sunlit fibres from the ungraded painting. The
 // broad sunset bands have little local chroma contrast. Keep only
 // narrow edges and deep stalks, at the original one-pixel resolution.
 compileReeds(pixels){
  const plate=[],sm=LakeFireworks.ease;
  const warmth=k=>pixels[k]-pixels[k+2];
  for(let y=443;y<472;y++){
   const root=sm((y-464)/8);
   for(let x=0;x<960;x++){
    const k=(y*960+x)*4;
    const a=warmth(k-4*Math.min(x,3)),b=warmth(k+4*Math.min(959-x,3));
    const contrast=warmth(k)-.25*(a+b+warmth(k-11520)+warmth(k+11520));
    const stem=sm((111-pixels[k+2])/29)*sm((104-pixels[k+1])/38);
    const plume=sm((contrast-12)/46)*sm((warmth(k)-1)/42);
    const coverage=Math.max(stem,plume,root*sm((119-pixels[k+2])/29));
    if(coverage<.025)continue;
    const albedo=sm((pixels[k]*.47+pixels[k+1]*.4+pixels[k+2]*.13-48)/119);
    plate.push(k,.93*coverage,albedo,Math.max(-1,Math.min(1,(b-a)/90)));
   }
  }
  this.reedPlate=new Float32Array(plate);
 }
 // Occlude both the broad reflection and the displaced fine crests
 // after interpolation. The stems catch a softer, directional return.
 lightReeds(water,left,right){
  const plate=this.reedPlate;
  if(!plate)return;
  const light=this.light,glint=this.sheen,field=this.flux;
  for(let i=0;i<plate.length;i+=4){
   const k=plate[i],x=(k>>2)%960,column=x/3|0;
   if(column<left||column>=right)continue;
   const cover=plate[i+1],fibre=plate[i+2],slope=plate[i+3];
   const base=2*(k-344*3840);
   const j=37*729+(x/12|0)*9;
   for(let c=0;c<3;c++){
    const wet=water[column*9+6+c];
    const side=field&&this.lights.length?Math.max(0,field[j+c]+slope*field[j+3+c]):0;
    const incident=wet*(.24+.52*fibre)+side*(.036+.22*fibre);
    const bounce=incident/(1+incident/83);
    light[k+c]+=cover*(bounce-light[k+c]);
    glint[base+c]*=1-cover;
    glint[base+3840+c]*=1-cover;
   }
  }
 }
 // Estimate the radiating centre of the *surviving* hot grains. A willow
 // first lights the canopy above the burst, then the clouds below it.
 static emission(sh,geo,t,wind){
  if(t<=0)return this.ascent(sh,geo,t+sh.up);
  const {speed,gravity,r,scale,carry,axisX,axisY}=geo;
  let sx=0,sy=0,energy=0;
  const stride=Math.max(1,Math.floor(sh.stars.length/45));
  for(let i=0;i<sh.stars.length;i+=stride){
   const p=sh.stars[i],age=t-p.delay;
   if(age<=0||age>=p.lifetime)continue;
   const k=p.drag||speed,u=1-Math.exp(-age*k),fall=age-u/k,d=p.z*r;
   const heat=p.glow*this.ease(age/.05)*(p.thick?2:1)*(1-this.ease((age/p.lifetime-.45)/.55));
   const q=heat/(1-d*u/840);
   if(p.curl){
    const spin=p.phase+p.spinRate*age,reach=q*r*p.curl*u/(1+p.spinDrag*age*age);
    sx+=reach*Math.sin(spin);sy+=reach*Math.cos(spin);
   }
   sx+=q*((p.x*r+carry+d*axisX)*u+scale*(wind+p.wobble*6)*fall);
   sy+=q*((p.y*r-3.8*scale+d*axisY)*u+gravity*(1+p.wobble*.22)*fall);
   energy+=heat;
  }
  const f=this.ease(t/.42)*.84/(energy+1.4);
  return {x:geo.x+sx*f,y:Math.min(geo.bank-3,geo.y+sy*f)};
 }
 // The atmospheric return includes the hot, broad-spectrum combustion
 // products. The direct stars keep their own colour. More distant smoke
 // sees a larger share of scattered light as the faint embers cool.
 static returnLight(rgb,z,t){
  const lo=Math.min(...rgb),hi=Math.max(...rgb);
  const f=(.16+.18*LakeFireworks.ease((z-.93)/.98)+.16*LakeFireworks.ease((t-.34)/1.2))*(1-lo/Math.max(hi,1));
  const amber=rgb[0]*.34+rgb[1]*.46+rgb[2]*.20;
  return [rgb[0]+(amber*1.19-rgb[0])*f,rgb[1]+(amber*.94-rgb[1])*f,rgb[2]+(amber*.76-rgb[2])*f];
 }
 source(g,sh,geo,t,ink,accent){
  const sm=LakeFireworks.ease;
  const rise=sh.wait&&t>=0?0:sm((t+sh.up)/.16)*(1-sm((t+.08)/.32));
  const decay=sh.type==='willow'?1.93:sh.type==='crown'?1.67:1.11;
  const opening=sm(t/.22)*Math.exp(-Math.max(0,t-.19)/decay)*(1-sm((t-sh.life+.5)/.5));
  const after=sm((t-.04)/.32)*(1-sm((t-.43)/(sh.life-.51)));
  const secondary=sh.type==='stars'?sm((t-.76)/.35)*(1-sm((t-1.26)/.83)):0;
  const flash=sm(t/.098)*(1-sm((t-.096)/.39));
  // The initial flash transfers more light than its tiny image covers.
  // As a long shell expands the same hot material is distributed across
  // many more samples. Its longer lines do not imply a stronger blast.
  const impulse=sh.wait?2.23*flash+1.49*opening+.27*after:sh.solo?(1.24*flash+1.64*opening+.119*after)*(1-.64*sm((t-.71)/1.88)):
   .365*flash+.87*opening+.236*after+.135*secondary;
  const rainbow=sh.solo&&sh.at>LakeFireworks.lift;
  const breakEnergy=this.stopping&&sh.at>this.stopTime?0:impulse*(rainbow?.68:sh.last?.75:1);
  const ruby=sh.wait||sh.solo||sh.last||sh.type==='stars'||sh.type==='orchid';
  const strength=((sh.wait?.158:ruby?.271:.109)*rise+breakEnergy*Math.sqrt(sh.r/108))*this.intensity*Math.sqrt(geo.air);
  if(strength<.001)return;
  const spread=sm((t+.04)/.55),f=sm((t+.035)/.185);
  const base=f===1?ink:f===0?LakeFireworks.gold:ink.map((v,i)=>LakeFireworks.gold[i]*(1-f)+v*f);
  const tint=sh.wait?.042:sh.type==='stars'?.32:sh.type==='tide'?.21:.096;
  const flame=sm((t-.28)/1.28)*(1-sm((t-2.8)/2.31));
  const ember=rainbow?[230-44*flame,102+23*flame,42+108*flame]:
   sh.solo?[255,97+29*flame,7+23*flame]:base.map((v,i)=>v+(accent[i]-v)*tint*f);
  const spark=ruby&&f<1?ember.map((v,i)=>[255,15,26][i]*(1-f)+v*f):ember;
  const color=sh.solo||sh.wait||sh.last?spark:LakeFireworks.returnLight(spark,geo.z,t);
  const {x,y}=LakeFireworks.emission(sh,geo,t,this.wind);
  const radius=(geo.width*.085+83)/geo.z+geo.r*(.96+1.53*spread);
  // The light envelope comes from the growth and cooling of the shell.
  // Different materials receive the same emission with different normals.
  const haze=strength/this.intensity,high=Math.max(0,geo.bank-y);
  this.halo(g,x,y,radius,radius*.8,color,haze*.041,.62);
  this.halo(g,x,geo.bank-8,radius*.82,55/geo.z,color,haze*.038/(1+(high/228)**2),.55);

  const depth=462*geo.z;
  this.lights.push({x,y,color,strength,radius,depth,z:geo.z,bank:geo.bank});
  // The daughter stars briefly light different cloud banks. A nearer
  // split contributes more at the shore, with its own moving reflection.
  if(sh.splits?.length&&t>.36){
   for(const pt of sh.splits){
    const age=t-pt.delay,dt=age-pt.split;
    if(dt<=0||dt>.99||this.stopping&&sh.at+(pt.delay+pt.split)*sh.stretch>this.stopTime)continue;
    const f=LakeFireworks.splitPoint(pt,geo,age,this.wind);
    const watts=pt.late?.51:sh.r>100?.596:.72;
    const strength=(.159*f.flash+.082*sm(dt/.16)*(1-sm((dt-.14)/.85)))*watts*this.intensity;
    const c=LakeFireworks.splitColour(pt,ink,accent,sh);
    const tint=sh.solo||sh.last?c:LakeFireworks.returnLight(c,geo.z/f.q,dt);
    this.lights.push({x:f.cx,y:f.cy,color:tint,strength:strength*Math.sqrt(geo.air),radius:geo.r*f.q*.9+44/geo.z,
     depth:depth/f.q,z:geo.z/f.q,bank:geo.bank});
   }
  }
 }
 // Irradiance at a point on the near bank. Inverse-square attenuation,
 // projected solid angle of the area source, diffuse sky and lake bounce.
 sampleLight(x){
  let energy=0,lx=0,ly=0,r=0,b=0,g=0;
  const left=[0,0,0],right=[0,0,0],up=[0,0,0];
  for(const src of this.lights){
   const range=src.z||1,dx=(src.x-x)*range,h=Math.max(1,(src.bank??338)-src.y)*range,z=src.depth;
   const d2=dx*dx+h*h+z*z,inv=1/Math.sqrt(d2);
   const power=src.strength*256000/(d2+.10*src.radius*src.radius);
   const diffuse=power*(.31+1.14*h*inv+.14*z*inv);
   const nx=dx*inv,ny=h*inv;
   lx+=nx*diffuse;ly+=ny*diffuse;
   r+=diffuse*src.color[0];g+=diffuse*src.color[1];b+=diffuse*src.color[2];
   energy+=diffuse;
   // Accumulate light by incident hemisphere BEFORE projecting onto a
   // silhouette. Two equal side lights must not cancel to an overhead one.
   const softness=.052+.12*src.radius*inv;
   const a=diffuse*(Math.max(0,-nx)*2+softness);
   const c=diffuse*(Math.max(0,nx)*2+softness),v=diffuse*(.12+ny*1.71);
   for(let n=0;n<3;n++){
    left[n]+=a*src.color[n];right[n]+=c*src.color[n];up[n]+=v*src.color[n];
   }
  }
  const inv=energy>0?1/energy:0;
  return {r:r*inv,g:g*inv,b:b*inv,x:lx*inv,y:ly*inv,level:1-Math.exp(-energy*1.69),left,right,up};
 }
 // Tiny moving objects are composited above the shaded landscape. Reuse
 // the near-bank irradiance row, including the gaps between light sources.
 detailExposure(x){
  if(!this.dim)return 1;
  const dark=1-.59*this.dim;
  if(!this.lights.length||!this.flux)return dark;
  const u=Math.min(79.999,Math.max(0,x/12)),i=Math.floor(u);
  const j=37*729+i*9,f=this.flux;
  const a=f[j]*.28+f[j+1]*.57+f[j+2]*.15;
  const b=f[j+9]*.28+f[j+10]*.57+f[j+11]*.15;
  const light=a+(b-a)*(u-i);
  return dark+.52*this.dim*light/(light+78);
 }
 bladeColour(x,plume){
  const p=this.sampleLight(x),amount=p.level*(plume?.39:.25);
  const r=plume?164:72,g=plume?107:54,b=plume?119:79;
  return 'rgb('+Math.round(r*(1-.6*this.dim)+amount*p.r)+','+
   Math.round(g*(1-.55*this.dim)+amount*p.g)+','+
   Math.round(b*(1-.44*this.dim)+amount*p.b)+')';
 }
 shadowX(x,sun){
  const p=this.sampleLight(x);
  const solar=.82*(1-this.dim)+.115;
  const blend=p.level/(solar+p.level);
  return sun+(x+p.x*382-sun)*blend;
 }
 // The original shore painting provides the spatial detail. Compile a
 // shallow relief / albedo field once, never read the live frame back.
 materials(landscape){
  if(this.relief&&this.baseCanvas===landscape)return;
  this.baseCanvas=landscape;
  const w=320,h=180,ctx=this.diffuse=LakeFireworks.surface(w,h);
  const bytes=landscape.getContext('2d').getImageData(0,0,960,540).data;
  this.compileReeds(bytes);
  this.wash=ctx.createImageData(w,h);
  const relief=this.relief=new Float32Array(w*h*4);
  const lum=(x,y)=>{
   const k=(Math.max(0,Math.min(539,y))*960+Math.max(0,Math.min(959,x)))*4;
   const l=bytes[k]*.53+bytes[k+1]*.31+bytes[k+2]*.16;
   // Do not treat the sun in the source painting as a second set of
   // surface normals. Its rim would cast a circular shadow under side light.
   const d2=(x-598)**2+(y-246)**2;
   return d2>900?l:l+(182-.22*(y-246)-l)*LakeFireworks.ease((900-d2)/482);
  };
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=(j*w+i)*4,x=i*3+1,y=j*3+1,p=lum(x,y);
   const bank=y>303&&y<344,ground=y>=466,flat=y>=477&&y<504;
   const dx=(lum(x-3,y)-lum(x+3,y))*.017+(lum(x-10,y)-lum(x+10,y))*.012;
   const dy=(lum(x,y-3)-lum(x,y+3))*.017+(lum(x,y-10)-lum(x,y+10))*.012;
   const normal=1/Math.hypot(dx,dy,1);
   relief[k]=dx*normal;relief[k+1]=flat?-1:dy*normal;relief[k+2]=normal;
   const albedo=bank?.17+.94*LakeFireworks.ease((p-38)/91):ground?.065+1.21*LakeFireworks.ease((p-31)/124):
    .092+.89*LakeFireworks.ease((p-53)/131);
   relief[k+3]=albedo;
  }
  // Follow the actual mountain ridge in the background painting. Find
  // the strongest local contrast near the ridge, then reject thin aerials
  // and wires with a median. Nearer dots are hidden by the trees instead.
  this.skyline=new Float32Array(960);this.canopy=new Float32Array(960);
  const reference=[305,312,309,304,307,312,309,303,301,306,304,302,295,300,295,289,294];
  const raw=new Int16Array(960);
  for(let x=0;x<960;x++){
   const i=x/60|0,f=x/60-i,y0=Math.round(reference[i]*(1-f)+reference[i+1]*f);
   let edge=0,h=y0;
   for(let y=y0-7;y<=y0+7;y++){
    const contrast=lum(x,y-1)-lum(x,y+1)-Math.abs(y-y0)*2.8;
    if(contrast>edge){edge=contrast;h=y}
   }
   raw[x]=h;
  }
  for(let x=0;x<960;x++){
   const line=raw.slice(Math.max(0,x-2),x+3).sort();
   const ridge=line[line.length>>1];
   this.skyline[x]=ridge;
   let y=Math.min(324,ridge+9);
   while(y<330&&lum(x,y)>93)y++;
   this.canopy[x]=Math.max(ridge+4,y);
  }
  this.compileVeil(lum);
  // The steel lattice is closer than a distant shell. It continues to
  // silhouette the light when a comet ascends behind the tower.
  const cut=this.occluders=[];
  for(let y=198;y<338;y++)for(let x=65;x<=755;x++){
   if(Math.abs(x-710)>24&&Math.abs(x-111)>13)continue;
   const side=x>450,top=side?206:287;
   if(y<top)continue;
   const edge=((side?x-710:x-111)**2);
   if(y>top+42&&edge>(side?17:8)**2)continue;
   const p=lum(x,y);
   if(p<86&&lum(x-2,y)+lum(x+2,y)>2*p+34)cut.push((y*960+x)*4);
  }
 }
 // Cache a full-resolution transmittance plate. This is taken from the
 // landscape before the show, never from moving stars or the characters.
 // Small features (cables, leaves and the folds of backlit clouds) must
 // still occlude scattered light when a very bright shell is behind them.
 compileVeil(lum){
  const ctx=this.veil=LakeFireworks.surface(960,540),im=ctx.createImageData(960,540);
  const v=im.data,sm=LakeFireworks.ease;
  const l=new Float32Array(960*540);
  for(let i=0;i<l.length;i++)l[i]=lum(i%960,i/960|0);
  const get=(x,y)=>l[Math.max(0,Math.min(539,y))*960+Math.max(0,Math.min(959,x))];
  for(let y=0,u=0;y<540;y++){
   const lake=sm((y-339)/10)*(1-sm((y-461)/13)),road=sm((y-458)/15);
   const alt=sm((y-88)/208);
   for(let x=0;x<960;x++,u++){
    const p=l[u],fine=p-.25*(get(x-2,y)+get(x+2,y)+get(x,y-2)+get(x,y+2));
    const local=p-.25*(get(x-9,y)+get(x+9,y)+get(x,y-8)+get(x,y+8));
    const dx=x-598,d2=dx*dx+(y-246)**2;
    const sun=d2<1600?sm((1600-d2)/1150):0;
    const ridge=sm((y-this.skyline[x]+1.4)/3.4);
    const trees=sm((y-this.canopy[x]+1.8)/4);
    const edge=.0038*fine+.0028*local;
    // A darker negative appears on the steep side of a cloud, while a
    // warm shelf of light remains between the blue vault and distant ridge.
    const sky=.53+.435*sm((p-61-26*alt)/103)+edge;
    const hill=.33+.38*sm((p-42)/91)+edge;
    const forest=.37+.59*sm((p-40)/86)+edge;
    const ground=.75+.22*sm((p-38)/97)+edge*.58;
    // The cables in front of the solar disc are a few stops under
    // the sky. Continue them across the part overexposed in daylight.
    let air=sky;
    if(sun>0){
     const c=249-.211*dx-.00051*dx*dx;
     const wire=1-sm(Math.min(Math.abs(c-y),Math.abs(c+5.66+.01*dx-y),
      Math.abs(269.1-.181*dx-.00049*dx*dx-y))/1.13);
     air+=sun*(.979+edge*.42-air-.178*wire);
    }
    const land=air+(hill-air)*ridge+(forest-hill)*trees;
    const q=Math.min(1,Math.max(.215,land+lake*(1-land)+road*(ground-land)));
    const k=4*u;
    v[k]=255*q;v[k+1]=255*q;v[k+2]=255*(q+.092*(1-q));v[k+3]=255;
   }
  }
  ctx.putImageData(im,0,0);
 }
 occlude(g){
  if(!this.veil||this.dim<=.001)return;
  g.save();g.globalAlpha=this.dim;g.globalCompositeOperation='multiply';
  g.imageSmoothingEnabled=true;g.drawImage(this.veil.canvas,0,0,960,540);g.restore();
 }
 // Intermediate scattering from the actual moving light field. One
 // exposure of the coarse air volume is shared by all fireworks. The
 // first kernel models light caught close to the soot, the second the
 // much broader sky bounce. Interpolation is in energy, never 8-bit colour.
 scatterAir(){
  const near=this.cloudLight,far=this.skyBounce;
  const blur=(a,k)=>{
   const u=1-k;
   for(let j=0;j<a.length;j+=243){
    const to=j+243;
    for(let i=j+3;i<to;i++)a[i]=k*a[i]+u*a[i-3];
    for(let i=to-4;i>=j;i--)a[i]=k*a[i]+u*a[i+3];
   }
   for(let i=243;i<a.length;i++)a[i]=k*a[i]+u*a[i-243];
   for(let i=a.length-244;i>=0;i--)a[i]=k*a[i]+u*a[i+243];
  };
  blur(near,.515);far.set(near);blur(far,.211);
  const F=this.flux,brightness=this.intensity;
  for(let row=0,a=0,k=0;row<=30;row++){
   const lip=brightness*(1-LakeFireworks.ease((row-24)/6));
   for(let x=0;x<=80;x++,a+=3,k+=9){
    // Light entering a cloud saturates slowly. Keep the leading colour
    // through overlap rather than clipping each wavelength at the border.
    const r=near[a]*.119+far[a]*.023,g=near[a+1]*.119+far[a+1]*.023,b=near[a+2]*.119+far[a+2]*.023;
    const gain=lip/(1+Math.max(r,g,b)/182);
    F[k]+=r*gain;F[k+1]+=g*gain;F[k+2]+=b*gain;
   }
  }
 }
 // One incident field for the sky, hills and shaded grass. Accumulate a
 // constant and two first-order directional moments *for each wavelength*.
 // This preserves differently coloured lights on opposite sides of ridges,
 // even where their combined direction would be zero. The source radii are
 // broad relative to this grid; normals and albedo are sampled much finer.
 irradiance(){
  const sm=LakeFireworks.ease;
  const field=this.flux||(this.flux=new Float32Array(81*46*9));
  field.fill(0);
  for(const src of this.lights){
   const power=src.strength;
   if(power<.00015)continue;
   const rgb=src.color,r=src.radius,alt=Math.max(0,src.bank-src.y)*src.z;
   const depth=src.depth,haze=(.313*r+15)**2,cloud=1.48*haze;
   const groundD=alt*alt+depth*depth+.091*r*r;
   const broad=power*218000,red=rgb[0],green=rgb[1],blue=rgb[2],core=.212*Math.sqrt(cloud);
   for(let j=0;j<=37;j++){
    const y=j*12;
    if(y>366&&y<435)continue;
    const ground=y>=432;
    // Ground light has an unbounded inverse square tail. Earlier the
    // perimeter of the glow in the sky was also used to cut off the ground.
    const dY=ground?-alt:src.y-y;
    const base=ground?groundD:dY*dY+cloud,scale=ground?src.z:1;
    const bank=sm((y-274)/58);
    const edge=ground?1:1-sm((y-323)/47);
    const k=ground?broad:power*cloud*(.878+.47*bank)*edge;
    const baseLight=ground?.201:.331+.17*bank,norm=ground?.31*alt:core;
    const slopeX=ground?.465:.76,slopeY=ground?.648:.78;
    for(let i=0,p=j*729;i<=80;i++,p+=9){
     const dX=(src.x-i*12)*scale,d2=dX*dX+base;
     const inv=1/Math.sqrt(d2);
     const e=k/d2;
     const flat=e*(baseLight+norm*inv);
     const horizontal=e*inv*dX*slopeX,vertical=e*inv*dY*slopeY;
     field[p]+=flat*red;field[p+1]+=flat*green;field[p+2]+=flat*blue;
     field[p+3]+=horizontal*red;field[p+4]+=horizontal*green;field[p+5]+=horizontal*blue;
     field[p+6]+=vertical*red;field[p+7]+=vertical*green;field[p+8]+=vertical*blue;
    }
   }
  }
  // Heights on the path receive the same projected horizontal light.
  for(let j=38;j<=45;j++)field.copyWithin(j*729,37*729,38*729);
  this.scatterAir();
  return field;
 }
 illuminate(g,view,computed){
  if(!this.lights.length)return;
  const normals=this.relief,buf=this.wash.data,F=computed||this.irradiance();
  const fog=this.incident;
  // Two-way exponential diffusion. Include off-screen energy on both
  // edges, so a change of crop cannot cut a halo into a rectangle.
  if(fog){
   // Advance three independent colour recurrences per pixel.
   for(let j=0;j<fog.length;j+=960){
    for(let i=j+3;i<j+960;i+=3){
     fog[i]+=.434*fog[i-3];fog[i+1]+=.434*fog[i-2];fog[i+2]+=.434*fog[i-1];
    }
    for(let i=j+954;i>=j;i-=3){
     fog[i]+=.434*fog[i+3];fog[i+1]+=.434*fog[i+4];fog[i+2]+=.434*fog[i+5];
    }
   }
   for(let i=960;i<fog.length;i++)fog[i]+=.434*fog[i-960];
   for(let i=fog.length-961;i>=0;i--)fog[i]+=.434*fog[i+960];
  }
  const start=Math.max(0,Math.floor(-view.ox/view.s/3)-1),end=Math.min(320,Math.ceil((view.W-view.ox)/view.s/3)+1);
  const first=Math.max(0,Math.floor(-view.oy/view.s/3)-1);
  const line=this.line||(this.line=new Float32Array(729));
  // Interpolate incident radiance, then shade each surface, then roll off
  // highlights once. No per-light alpha clamp, no changing tile edges.
  for(let j=first;j<180;j++){
   const y=j*3+1.5,f=y/12,q=f|0,sy=f-q;
   const ground=y>=432;
   const lip=ground?LakeFireworks.ease((y-455)/21):1-LakeFireworks.ease((y-339)/33);
   if(lip===0)continue;
   for(let m=0,a=q*729;m<729;m++,a++)line[m]=F[a]+(F[a+729]-F[a])*sy;
   const bounce=ground?.135:.39,ratio=ground?1.14:1.27,cap=ground?111:139,plume=j<116&&fog?this.intensity*lip:0;
   for(let i=start,k=(j*320+start)*4;i<end;i++,k+=4){
    const p=(i>>2)*9,t=(i&3)*.25+.125;
    const nx=normals[k],ny=normals[k+1];
    const reflect=normals[k+3],sky=ground?.82:.89;
    const diffuse=lip*(.059+sky*reflect);
    const l0=diffuse*(1-t),l1=diffuse*t;
    const r=l0*(line[p]+nx*line[p+3]+ny*line[p+6])+l1*(line[p+9]+nx*line[p+12]+ny*line[p+15]);
    const gr=l0*(line[p+1]+nx*line[p+4]+ny*line[p+7])+l1*(line[p+10]+nx*line[p+13]+ny*line[p+16]);
    const b=l0*(line[p+2]+nx*line[p+5]+ny*line[p+8])+l1*(line[p+11]+nx*line[p+14]+ny*line[p+17]);
    const p3=i*3+j*960;
    const gain=plume*(.351+.36*reflect);
    const R=gain?r+gain*fog[p3]:r,G=gain?gr+gain*fog[p3+1]:gr,B=gain?b+gain*fog[p3+2]:b;
    const peak=Math.max(0,R,G,B),low=Math.max(0,Math.min(R,G,B));
    const neutral=low*bounce*peak/(peak+46);
    const film=ratio/(1+peak/cap);
    buf[k]=film*(R-neutral);buf[k+1]=film*(G-neutral);buf[k+2]=film*(B-neutral);buf[k+3]=255;
   }
  }
  this.diffuse.putImageData(this.wash,0,0,start,first,end-start,180-first);
  g.save();g.globalCompositeOperation='screen';g.imageSmoothingEnabled=true;
  g.drawImage(this.diffuse.canvas,0,0,960,540);g.restore();
 }
 // Optical bloom is derived from the live radiance of individual sparks,
 // including particles in motion. No static flare pasted at the burst centre.
 bloom(g,left,right,exposure=this.intensity){
  if(!this.glow)this.glow=[2,4,8].map(q=>LakeFireworks.surface(960/q,344/q));
  const l=Math.floor(left/8)*8,r=Math.ceil(right/8)*8,w=r-l;
  let input=this.layer.canvas,q=1;
  g.save();g.globalCompositeOperation='screen';g.imageSmoothingEnabled=true;
  for(const target of this.glow){
   target.drawImage(input,l/q,0,w/q,344/q,l/(q*2),0,w/(q*2),344/(q*2));
   q*=2;input=target.canvas;
   const clip=l>0?1:0,last=r<960?1:0;
   // Broad haloes overlap before the sharp cores do. Retain headroom
   // in that diffuse component while keeping single sparks crisp.
   g.globalAlpha=exposure*(q===2?.813:q===4?.438:.218)*(1-this.glareLoad*(q===2?.12:.22));
   g.drawImage(input,l/q+clip,0,w/q-clip-last,344/q,l+clip*q,0,w-(clip+last)*q,344);
  }
  g.restore();
 }
 // During the overlapping volleys, run the same particle, exposure and
 // irradiance loops off the UI thread. The lake, smoke, characters and
 // camera still composite onto the current scene, never a cached movie.
 releaseProjection(){
  if(this.projection){
   for(const slot of this.projection.slots)slot.worker.terminate();
   this.projection=null;
  }
 }
 static projectionWorker(){
  let fx,commands;
  self.onmessage=({data})=>{
   if(data.setup){
    const {seed,reduced,skyline,canopy,coverage,scale}=data.setup;
    fx=new LakeFireworks(reduced);fx.start(seed);
    const sites=960*344*scale*scale;
    fx.skyline=skyline;fx.canopy=canopy;fx.coverage=coverage;
    fx.filmScale=scale;fx.filmWidth=960*scale;fx.fine=scale===2;
    fx.radiance=new Float32Array(3*sites);fx.workList=new Uint32Array(sites/32);
    fx.cloudLight=new Float32Array(81*31*3);fx.skyBounce=new Float32Array(81*31*3);
    fx.opticalDepth=new Float32Array(160*58*3);
    // Preserve painter order and the lights present at each cloud.
    // Never send a shell's star tree through structured clone.
    fx.halo=(_,x,y,w,h,c,a,k)=>{
     if(a>=.001)commands.push([0,fx.range,fx.air,x,y,w,h,c,a,k]);
    };
    fx.smoke=(_,x,y,r,t,life,spin,c,level,sh,geo)=>{
     if(t>=.07&&t<life)commands.push([1,fx.range,fx.air,fx.lights.length,x,y,r,t,life,spin,c,level,sh?fx.shots.indexOf(sh):-1,geo]);
    };
    fx.fuseMist=(_,sh,geo,t)=>commands.push([2,fx.range,fx.air,fx.lights.length,fx.shots.indexOf(sh),geo,t]);
    return;
   }
   const {at,items,view,cameras,intensity}=data;
   fx.step(at-fx.elapsed,480);
   fx.intensity=intensity;
   for(let i=0;i<fx.jets.length;i++)fx.jets[i].camera=cameras[i];
   const active=items.map(([i,geo,age,ink,accent])=>({sh:fx.shots[i],geo,age,ink,accent}));
   // Each slot owns at most one transferable set. Raw radiance and the
   // coverage mask stay here. Only the finished pixels and light maps move.
   const buffers=data.buffers||[
    new Uint32Array(960*344),
    new Uint32Array(fx.fine?1920*688:0),
    new Float32Array(256*48*3),
    new Float32Array(320*116*3),
    new Float32Array(81*46*9)
   ];
   const [low,high,field,incident,flux]=buffers;
   fx.words=low;fx.negative32=fx.fine?high:low;fx.exposed={};
   low.fill(0xff000000);high.fill(0xff000000);
   fx.field=field;fx.incident=incident;fx.flux=flux;
   field.fill(0);incident.fill(0);fx.cloudLight.fill(0);
   fx.lights.length=0;fx.x0=960;fx.x1=-1;commands=[];
   fx.project(null,view,null,active);
   fx.irradiance();fx.expose(0,960,0);
   const {lights,refill,x0,x1,exposed,glareLoad,opticalDepth,nearSmoke}=fx;
   self.postMessage({at,commands,lights,refill,x0,x1,exposed,glareLoad,opticalDepth,nearSmoke,buffers},buffers.map(v=>v.buffer));
  };
 }
 openProjection(){
  const group=this.projection={slots:[],step:.032,previous:0,last:-1,scale:this.filmScale};
  const fail=()=>{
   if(this.projection===group){this.projectionDisabled=true;this.releaseProjection()}
  };
  const local=location.protocol==='file:';
  const url=local?URL.createObjectURL(new Blob(['"use strict";\n',LakeFireworks.toString(),'\nLakeFireworks.projectionWorker();'],{type:'text/javascript'})):
   new URL('fireworks.js?v=20270102',document.baseURI);
  try{
   const cores=navigator.hardwareConcurrency||2,ram=navigator.deviceMemory;
   const count=cores>=8&&ram>=8?3:cores>=4&&!(ram<=2)?2:1;
   for(let i=0;i<count;i++){
    const worker=new Worker(url),slot={worker,busy:false,frame:null,buffers:null};
    group.slots.push(slot);
    worker.onmessage=({data})=>{slot.busy=false;slot.frame=data};
    worker.onmessageerror=fail;
    worker.onerror=e=>{e.preventDefault();fail()};
    worker.postMessage({setup:{seed:this.seed,reduced:this.reduced,skyline:this.skyline,canopy:this.canopy,
     coverage:this.coverage,scale:this.filmScale}});
   }
  }finally{if(local)URL.revokeObjectURL(url)}
  return group;
 }
 scheduledFrame(t,view,world){
  if(this.stopping||t<50.8||t>=61.75||this.mix!==1||this.projectionDisabled||
     typeof Worker==='undefined'||typeof document==='undefined'||!this.coverage){
   this.releaseProjection();return null;
  }
  let frame=null;
  try{
   if(this.projection&&this.projection.scale!==this.filmScale)this.releaseProjection();
   const group=this.projection||this.openProjection();
   const {W,ox,oy,s}=view;
   const key=[W,ox,oy,s,world.amount,world.left,world.width,...(world.base||world).clock.weights].join('/');
   if(group.key!==undefined&&key!==group.key)group.resume=t+.10;
   group.key=key;
   if(t<group.resume){group.last=t;return null}
   const dt=t-group.previous;
   if(dt>0&&dt<.12)group.step+=.12*(Math.min(.041,Math.max(.015,dt))-group.step);
   group.previous=t;
   let selected=null;
   for(const slot of group.slots){
    const frame=slot.frame;
    if(!frame)continue;
    if(slot.key!==key||frame.at<=group.last||frame.at<t-.050){
     slot.buffers=frame.buffers;slot.frame=null;continue;
    }
    if(frame.at<=t+.024&&(!selected||frame.at<selected.frame.at))selected=slot;
   }
   // After copying the pixels, hand the underlying arrays straight back
   // to their worker. The display list remains available to the painter.
   frame=selected?.frame;
   if(frame){this.loadFrame(frame);selected.buffers=frame.buffers;selected.frame=null}
   // A slow or stalled worker must not compete with synchronous paint
   // through the entire volley on a memory- or CPU-constrained device.
   group.misses=frame?0:(group.misses||0)+1;
   if(group.misses>14){this.projectionDisabled=true;this.releaseProjection();return null}
   group.last=Math.max(group.last,frame?frame.at:t);
   let next=t+group.step;
   for(const slot of group.slots)if((slot.busy||slot.frame)&&slot.key===key)
    next=Math.max(next,slot.last+group.step);
   for(const slot of group.slots){
    if(slot.busy||slot.frame)continue;
    const at=Math.min(61.79,next);
    if(at<=slot.last||at<=group.last||at>t+.125)continue;
    const items=this.activeShells(at,view,world).map(({sh,geo,age,ink,accent})=>[this.shots.indexOf(sh),geo,age,ink,accent]);
    const buffers=slot.buffers;
    slot.key=key;slot.busy=true;slot.last=at;slot.buffers=null;
    slot.worker.postMessage({at,items,view:{W,ox,oy,s},intensity:this.intensity,
     cameras:this.jets.map(c=>c.camera??(W/2-ox)/s),buffers},buffers?buffers.map(v=>v.buffer):[]);
    next+=group.step;
   }
   return frame;
  }catch{
   this.projectionDisabled=true;this.releaseProjection();return frame;
  }
 }
 loadFrame(frame){
  const [low,high,field,incident,flux]=frame.buffers;
  this.words.set(low);if(this.fine)this.negative32.set(high);
  this.field.set(field);this.incident.set(incident);
  if(!this.flux)this.flux=new Float32Array(flux.length);
  this.flux.set(flux);
 }
 applyFrame(g,frame){
  this.exposed=frame.exposed;this.glareLoad=frame.glareLoad;
  this.neutralReserve=49*this.glareLoad;
  this.x0=frame.x0;this.x1=frame.x1;this.nearSmoke=frame.nearSmoke;
  this.opticalDepth.set(frame.opticalDepth);
  const lights=this.lights,all=frame.lights;
  for(const c of frame.commands){
   this.setPlane(LakeFireworks.plane(c[1]));
   if(c[0]===0){this.halo(g,c[3],c[4],c[5],c[6],c[7],c[8],c[9]);continue}
   while(lights.length<c[3])lights.push(all[lights.length]);
   if(c[0]===1)this.smoke(g,c[4],c[5],c[6],c[7],c[8],c[9],c[10],c[11],this.shots[c[12]],c[13]);
   else this.fuseMist(g,this.shots[c[4]],c[5],c[6]);
  }
  while(lights.length<all.length)lights.push(all[lights.length]);
  this.refill=frame.refill;
 }

 activeShells(t,view,world){
  const FX=LakeFireworks,active=[];
  for(const sh of this.shots){
   if(t>=FX.lift&&sh.at<FX.quiet)continue;
   if(t<sh.start||this.stopping&&sh.start>this.stopTime)continue;
   if(sh.wait&&t>=sh.at&&this.stopping&&this.stopTime<sh.at)continue;
   const age=t<sh.at?t-sh.at+sh.wait:(t-sh.at)/sh.stretch;
   if(age>sh.life+2.35)continue;
   const geo=LakeFireworks.geometry(sh,view);
   // Dyes carry over to the cloud, water and actors. The ambient
   // seasonal cast is still present in every bank of the display.
   const [ink,accent]=FX.spectra(sh,world,geo.x);
   active.push({sh,geo,age,ink,accent});
  }
  return active;
 }
 project(g,view,world,active){
  const FX=LakeFireworks,sm=FX.ease;
  // A luminous cloud of overlapping shells uses up the shoulder of
  // the response. Reserve a little room on neutral intersections only.
  // Integrate smoothly over flight age, independently of frame rate.
  let luminousLoad=0,closing=0;
  for(const {sh,age,geo} of active){
   if(age>0&&age<sh.life)luminousLoad+=sm(age/.26)*(1-sm((age-.45)/2.32))*geo.air;
   // The two large single shells overlap themselves. Protect the bright
   // intersections during expansion and release before the embers fade.
   if((sh.last||sh.solo&&sh.at>FX.lift)&&age>0&&(!this.stopping||sh.at<=this.stopTime)){
    const peak=sh.last?1:1+.64*(1-sm((age-.94)/.61));
    closing=Math.max(closing,peak*sm(age/.14)*(1-sm((age-(sh.last?3.46:2.28))/1.22)));
   }
  }
  this.glareLoad=Math.max(sm((luminousLoad-1.16)/4.1),.60*closing);
  const exposure=this.intensity*(1-.095*closing);
  this.neutralReserve=49*this.glareLoad;
  this.extinction(active);
  active.sort((a,b)=>b.geo.z-a.geo.z);
  for(const {sh,geo,age,ink,accent} of active){
   this.setPlane(geo);
   if(age<=sh.life&&sh.stars)this.source(g,sh,geo,age,ink,accent);
  }
  this.fans(g,view,world);
  const fill=this.refill;
  fill.length=0;
  let power=0;
  for(const {sh,geo,age,ink,accent} of active){
   this.setPlane(geo);
   const allowBreak=!this.stopping||sh.at<=this.stopTime;
   if(allowBreak)this.smoke(g,geo.x,geo.y,geo.r,age,sh.life+2.35,sh.spin,ink,1,sh,geo);
   this.smoke(g,geo.base,geo.bank-5,32/geo.z,age+sh.up+(age>=0?sh.wait:0),3.85,sh.spin,LakeFireworks.gold,.59);
   // A faint wake breaks up as the rising ember slows. The explosion
   // re-lights the rising smoke before the breeze disperses it.
   if(age<2.89&&(!sh.wait||age<0))this.fuseMist(g,sh,geo,age);
   if(!sh.stars||age>sh.life)continue;
   if(!sh.wait||age<0)this.launch(g,sh,geo,age);
   if(!allowBreak||age<=0)continue;
   const emission=this.emitter={x:0,y:0,r:0,g:0,b:0};
   this.burst(g,sh,geo,age,ink,accent);
   this.emitter=null;
   const {r,g:green,b,x,y}=emission,peak=Math.max(r,green,b);
   if(peak<140)continue;
   const luminous=r+green+b,norm=255/peak;
   const strength=(.36*r+.51*green+.27*b)/426000;
   power+=strength;
   fill.push({x:x/luminous,y:y/luminous,color:[norm*r,norm*green,norm*b],strength,
    radius:42*geo.scale+1.64*geo.r,z:geo.z,depth:472*geo.z,bank:geo.bank});
  }
  // Light from the expanding stars can outlive the initial flash. Expose
  // it once per frame after the smoke pass so changing depth order cannot
  // change which shells receive this return. Limit the combined peak.
  const gain=exposure*1.37/(1+.72*power);
  for(const src of fill){src.strength*=gain;this.lights.push(src)}
  return exposure;
 }
 sky(g,view,world,landscape){
  this.prepare();this.materials(landscape);
  const t=this.elapsed,sm=LakeFireworks.ease;
  // Let the last copper grains clear the horizon before restoring
  // daylight. Ease the onset so the sky doesn't race the cooling stars.
  const dawn=sm((t-LakeFireworks.duration+2.98)/2.98);
  this.dim=sm(this.duskAge/2.07)*(1-dawn*(.37+.63*dawn))*this.mix*(this.reduced?.73:1);
  this.intensity=this.mix*(1-sm((t-LakeFireworks.duration+1.98)/1.96))*(this.reduced?.66:1);
  this.lights.length=0;this.view=view;
  // Camera follow is damped for a second after the viewport changes. Keep
  // in-flight shots framed through that transition, then re-anchor to land.
  const width=view.W/view.s;
  if(this.viewWidth&&Math.abs(width-this.viewWidth)>.01)this.reframeUntil=t+1.65;
  this.viewWidth=width;
  if(t<=this.reframeUntil){
   const center=width/2-view.ox/view.s;
   for(const sh of this.shots)if(sh.camera!==null)sh.camera=center;
   for(const cue of this.jets)if(cue.camera!==null)cue.camera=center;
  }
  this.film(g.getTransform().a*view.s>.95);
  this.words.fill(0xff000000);
  if(this.fine){
   const a=this.exposed;
   if(a.r>a.l)for(let i=a.t*1920;i<a.b*1920;i+=1920)this.negative32.fill(0xff000000,i+a.l,i+a.r);
  }
  this.incident.fill(0);this.field.fill(0);this.cloudLight.fill(0);this.x0=960;this.x1=-1;
  g.save();g.translate(view.ox,view.oy);g.scale(view.s,view.s);
  this.dusk(g,world);
  g.globalCompositeOperation='screen';
  // The last embers die continuously before the four-second breath.
  // One chain of rising sparks burns out, coasts unlit, then breaks in silence.
  const FX=LakeFireworks;
  if((t>=FX.quiet&&t<FX.lift)||(t>=FX.reveal-2&&t<FX.reveal)){
   this.refill.length=0;
   this.occlude(g);this.pondReceiver(g,world);
   g.restore();return;
  }
  if(t<FX.quiet)this.intensity*=1-sm((t-FX.quiet+.88)/.88);
  if(t>=FX.lift&&t<FX.reveal)this.intensity*=1-sm((t-FX.reveal+2.32)/.32);
  const frame=this.scheduledFrame(t,view,world);
  let exposure=this.intensity;
  if(frame)this.applyFrame(g,frame);
  else exposure=this.project(g,view,world,this.activeShells(t,view,world));
  this.illuminate(g,view,frame?this.flux:null);this.occlude(g);this.pondReceiver(g,world);
  if(this.x1>=this.x0||this.lights.length||this.dirty){
   this.reflection(view);
   const L=Math.max(0,Math.floor(-view.ox/view.s)-10),R=Math.min(960,Math.ceil((view.W-view.ox)/view.s)+10);
   if(!frame)this.expose(L,R,-view.oy/view.s-10);
   this.layer.putImageData(this.image,0,0,L,0,R-L,472);
   this.shadePond(this.layer,1);
   this.bloom(g,L,R,exposure);
   g.globalAlpha=exposure;g.imageSmoothingEnabled=true;
   g.globalCompositeOperation='screen';
   if(this.fine){
    const n=R-L;
    // The narrow luminous core and its wider diffraction skirt fall on
    // different portions of the film response. Preserve the brilliant core
    // against illuminated cloud without bleaching its coloured fringe.
    g.globalAlpha=exposure*.609;
    g.drawImage(this.layer.canvas,L,0,n,344,L,0,n,344);
    const {l,r,t:top,b}=this.exposed,w=r-l,h=b-top;
    if(w>0&&h>0){
     this.fine.putImageData(this.negative,0,0,l,top,w,h);
     // The core shares finite channel headroom with its illuminated
     // background and diffraction skirt. Additive 8-bit compositing here
     // used to clip overlapping cyan stars to white on high-DPI canvases.
     g.globalCompositeOperation='screen';g.globalAlpha=exposure;
     g.drawImage(this.fine.canvas,l,top,w,h,l*.5,top*.5,w*.5,h*.5);
    }
    g.globalAlpha=exposure;g.globalCompositeOperation='screen';
    g.drawImage(this.layer.canvas,L,344,n,128,L,344,n,128);
   }else g.drawImage(this.layer.canvas,L,0,R-L,472,L,0,R-L,472);
   if(this.sheen&&(this.x1>=this.x0||this.lights.length)){
    if(!this.foil){
     this.foil=LakeFireworks.surface(960,256);
     this.flecks=new ImageData(this.sheen,960,256);
    }
    this.foil.putImageData(this.flecks,0,0,L,0,R-L,256);
    this.shadePond(this.foil,2);
    g.globalCompositeOperation='screen';
    g.drawImage(this.foil.canvas,L,0,R-L,256,L,344,R-L,128);
   }
  }
  g.restore();
 }
 // Albedo stays inside the original silhouette. The light arriving at
 // each point multiplies the material, including its dark threads. Adding a
 // white colour through an offset copy of the outline turned dark hair grey.
 beginForeground(g,ground,s,res,left=0,right=Infinity){
  const y=Math.max(0,Math.floor((ground-112*s)*res));
  const w=g.canvas.width,h=g.canvas.height-y;
  if(!this.actors)this.actors=LakeFireworks.surface(w,h,true);
  const ctx=this.actors;
  if(ctx.canvas.width!==w)ctx.canvas.width=w;
  if(ctx.canvas.height!==h)ctx.canvas.height=h;
  ctx.resetTransform();ctx.clearRect(0,0,w,h);
  ctx.setTransform(res,0,0,res,0,-y);ctx.imageSmoothingEnabled=true;
  this.stripY=y;this.res=res;
  this.startX=Math.max(0,Math.floor(left*res));
  this.endX=Math.min(w,Math.ceil(right*res));
  return ctx;
 }
 // Incident spectra on a strip of the bank. Propagate the red, green and
 // blue of each incident direction separately. The response has no
 // arbitrary white component, even under overlapping sources.
 bankSpectrum(l,w){
  const {ox,s}=this.view,scale=this.res*s;
  const count=Math.ceil(w/(18*scale))+1;
  if(!this.skyLine||this.skyLine.length<count*12)this.skyLine=new Float32Array(count*12);
  const data=this.skyLine;
  for(let i=0;i<count;i++){
   const p=this.sampleLight((l+i*w/(count-1)-this.res*ox)/scale),k=i*12;
   const broad=p.level*.414/255;
   data[k]=p.r*broad;data[k+1]=p.g*broad;data[k+2]=p.b*broad;
   for(let d=0;d<3;d++){
    const band=d===0?p.left:d===1?p.right:p.up;
    const gain=(d===2?.461:.342)/(Math.max(band[0],band[1],band[2])+198);
    const j=k+3+d*3;
    data[j]=gain*band[0];data[j+1]=gain*band[1];data[j+2]=gain*band[2];
   }
  }
  if(!this.samples||this.samples.length<w*12)this.samples=new Float32Array(w*12);
  const out=this.samples;
  for(let x=0,j=0;x<w;x++){
   const u=x/w*(count-1),i=u|0,t=u-i;
   for(let k=i*12; k<i*12+12;k++,j++)out[j]=data[k]+t*(data[k+12]-data[k]);
  }
  return out;
 }
 finishForeground(g){
  const ctx=this.actors,left=this.startX,w=this.endX-left,h=ctx.canvas.height;
  const zoom=this.res*this.view.s,dim=this.dim;
  if(w>0&&h>0&&(dim>.001||this.lights.length)){
   // A small bounded read of the active sprites only. Preserve coverage
   // exactly, including gaps in the rail, fine hairs and snow on the seat.
   const image=ctx.getImageData(left,0,w,h),pixels=image.data;
   const small=Math.max(1,Math.round(1.28*zoom)),big=Math.max(small+1,Math.round(3.45*zoom));
   const stride=w+2*big,n=stride*(h+2*big);
   if(!this.profile||this.profile.length<n)this.profile=new Uint8Array(n);
   const lum=this.profile;lum.fill(0,0,n);
   for(let y=0,k=0;y<h;y++){
    for(let x=0,p=(y+big)*stride+big;x<w;x++,p++,k+=4){
     if(!pixels[k+3])continue;
     lum[p]=(34+(pixels[k]*.266+pixels[k+1]*.397+pixels[k+2]*.102))*pixels[k+3]/255;
    }
   }
   const mat=this.bankSpectrum(left,w),dy=small*stride,dy2=big*stride;
   const red=1-.594*dim,green=1-.539*dim,blue=1-.449*dim;
   for(let y=0,k=0;y<h;y++){
    const sky=.78+.22*LakeFireworks.ease((107-y/zoom)/49);
    for(let x=0,p=(y+big)*stride+big;x<w;x++,p++,k+=4){
     if(!pixels[k+3])continue;
     // Normals from the luminance of folds and rails at two scales. A
     // downward-facing plane receives lake bounce but little direct light.
     const dx=(lum[p+small]-lum[p-small])*.55+(lum[p+big]-lum[p-big])*.45;
     const dh=(lum[p+dy]-lum[p-dy])*.55+(lum[p+dy2]-lum[p-dy2])*.45;
     const inv=1/Math.sqrt(dx*dx+dh*dh+98*98);
     const up=Math.max(0,.078+dh*inv),side=dx*inv;
     const a=Math.max(0,side),b=Math.max(0,-side),j=x*12;
     const scatter=sky*(.922+.063*dh*inv);
     const r=pixels[k],v=pixels[k+1],t=pixels[k+2];
     const lr=r*(scatter*mat[j]+a*mat[j+3]+b*mat[j+6]+up*mat[j+9]);
     const lg=v*(scatter*mat[j+1]+a*mat[j+4]+b*mat[j+7]+up*mat[j+10]);
     const lb=t*(scatter*mat[j+2]+a*mat[j+5]+b*mat[j+8]+up*mat[j+11]);
     // Roll off the RGB triplet together. A bright red flash stays warm
     // on pale clothing without turning the outline yellow or white.
     const m=Math.max(lr,lg,lb),gain=1/Math.sqrt(1+(m/126)**2);
     pixels[k]=red*r+3*dim+lr*gain;
     pixels[k+1]=green*v+4*dim+lg*gain;
     pixels[k+2]=blue*t+8*dim+lb*gain;
    }
   }
   ctx.putImageData(image,left,0);
  }
  g.save();g.resetTransform();g.drawImage(ctx.canvas,0,this.stripY);g.restore();
 }
}
if(typeof module!=='undefined')module.exports=LakeFireworks;else if(typeof window!=='undefined')window.LakeFireworks=LakeFireworks;
else if(typeof self!=='undefined')LakeFireworks.projectionWorker();
