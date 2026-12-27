'use strict';
// The atlas contains complete drawings. A pose changes only at an exposure
// mark. The space beneath the seated girl and the cat's free jump are solved
// in the same ground coordinates as the regular walk.
const LapDuet=(()=>{
 const names=['起身蹭脸','双手托高','抬爪碰掌','趴腿顺背','抱在怀里','轻揉耳边'];
 const cols=8,rows=14,unit=75/224;
 const limit=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=limit(x);return x*x*(3-2*x)};
 // Durations are relative beats. Quick shifts of the paw, slow weight
 // transfer, and periods of stillness each have their own rhythm.
 function score(...sections){
  let t=0;const events=[];
  for(const [id,span] of sections.flat()){
   if(events.at(-1)?.[1]!==id)events.push([t,id]);
   t+=span;
  }
  return events.map(([a,id])=>[a/t,id]);
 }
 const versions=[0,1].map(second=>[
  // The cat reaches up first. Hold the hind paws while it rubs its cheek.
  score([[32,19],[40,11],[41,9],[42,11],[43,14],[44,16],[45,13],[46,17],[47,28]],
   second?[[46,21],[45,15],[46,14],[47,25],[46,16]]:[[46,19],[47,20],[46,15]],
   [[45,11],[44,13],[43,12],[42,10],[41,13],[40,16],[32,16]]),
  // The lower hand arrives before the animal leaves the knee. Do not use
  // the illustration with dangling feet and both hands on the chest.
  score([[32,18],[33,12],[34,12],[35,12],[36,10],[37,18],[38,28]],
   second?[[37,26],[38,22],[37,14]]:[[37,14],[38,27],[37,19],[36,18],[37,22]],
   [[36,15],[35,14],[34,15],[33,18],[32,20]]),
  // Offer the palm, wait for the paw, let the wrist give a little.
  score([[32,17],[48,12],[49,17],[50,9],[51,20],[52,9],[53,12],[54,16],[55,18]],
   second?[[54,10],[53,8],[52,9],[51,19],[52,10],[53,13],[54,14],[55,16],[54,11],[53,10]]:[[54,17],[53,12]],
   [[52,9],[51,14],[50,10],[49,17],[48,12],[32,12]]),
  // Rub from crown to shoulders. Let the hand rest at the far end before
  // returning to the ears. Skip 23: it puts the opposite hand at the ear.
  // The tail tucks when the kitten falls asleep.
  score([[32,18],[20,12],[21,12],[22,17],[24,12],[25,13],[26,14],[27,16],[28,17],[29,16],[30,21],[31,29]],
   second?[[30,19],[29,23],[30,28],[31,98],[30,23],[29,21],[28,20]]:[[30,15],[29,13],[28,21],[29,12],[30,19],[31,25],[30,18],[29,17]],
   [[28,13],[27,16],[26,16],[25,13],[24,13],[22,11],[21,14],[20,14],[32,16]]),
  score([[32,20],[56,17],[57,16],[58,13],[59,18],[60,15],[61,15],[62,21],[63,26]],
   second?[[62,15],[61,15],[62,17],[63,30],[62,17],[61,14]]:[[62,22],[61,16],[60,18],[61,16]],
   [[60,17],[59,16],[58,13],[57,15],[56,18],[32,19]]),
  // A sniff is not a scratch: the hand stops; the nose closes the gap.
  score([[32,14],[84,15],[85,10],[86,17],[87,18],[88,14],[89,13],[90,15],[91,16]],
   second?[[90,16],[89,15],[88,11],[89,14],[90,16],[91,17],[90,14],[89,14]]:[[90,15],[89,14],[90,14],[89,15]],
   [[88,12],[87,13],[86,10],[85,11],[84,14],[32,14]])
 ]);
 const tracks=versions[0];
 // Project crossed legs a little closer to the camera while the hips sink.
 // Keep the seat itself over the original footprint, fixed once settled.
 function contact(bend){
  const load=ease((bend-.44)/.53);
  return {load,depth:3.8*load,width:8.1+10.7*load};
 }
 // Exposure boundaries in bend space, converted from PixelRest.load.
 // Leave at least 0.052 of the standing-up interval per drawing so even
 // a 24 Hz playback crosses no two adjacent thresholds in one refresh.
 const weights=[.00206,.01335,.04344,.09691,.16567,.23387,.32346,.42822,.54793,.65662,.7531,.83235,.89791,.95233,.98824];
 // A planted hind paw and raised chest connect the landing to the upright rest.
 const settleLeft=[96,97,98,18,108,32],settleRight=[77,102,101,100,104,32];
 function frameAt(line,t){
  let i=0;while(i+1<line.length&&t>=line[i+1][0])i++;return line[i][1];
 }
 function gesture(v){
  if(v.restLeft>0)return 32;
  if(v.cycle===0&&v.clock<.54){
   const seq=v.side<0?settleLeft:settleRight;
   return seq[Math.floor(v.clock/.54*seq.length)];
  }
  // Once the kitten turns around, let it find its footing before the
  // first chin rub. Skipping straight to mid-stroke jerks both shoulders.
  const t=v.cycle===0?(v.clock-.54)/(v.duration-.54):v.clock/v.duration;
  return frameAt(versions[v.variant][v.style],t);
 }
 // Drawings which return weight to the thighs, in order of decreasing
 // height. This also handles leaving during the second tap or an ear rub.
 const putBack=[
  [47,46,45,44,43,42,41,40,32],[38,37,36,35,34,33,32],
  [55,54,53,52,51,50,49,48,32],[95,94,93,92,28,27,26,25,24,22,21,20,32],
  [31,30,29,28,27,26,25,24,22,21,20,32],[63,62,61,60,59,58,57,56,32],
  [91,90,89,88,87,86,85,84,32],[16,17,74,18,19,32],[76,77,78,79,32],
  [32]
 ];
 function lower(v,id){
  const turn=v.side<0?[105,106,107]:[108,109,110,111];
  if(!v.lower)return id;
  if(!v.returnPath){
   const line=v.cycle===0&&v.clock<.54?(v.side<0?settleLeft:settleRight):putBack.find(a=>a.includes(id));
   const path=line.slice(line.indexOf(id));
   // Follow every support pose on the way down. Short stops must not
   // cut directly from raised paws to a different gesture.
   v.returnPath=path.concat(turn);
  }
  return v.returnPath[Math.min(v.returnPath.length-1,Math.floor(v.returnPath.length*v.lower/v.releaseTime))];
 }
 function invitation(side,t){
  if(t<1.48)return 15;
  if(side<0)return t<1.61?15:t<1.79?81:t<1.94?82:t<2.16?83:82;
  return t<1.62?64:t<1.76?65:t<1.89?66:t<2.02?67:t<2.16?71:t<2.29?67:66;
 }
 function pose(v,bend){
  if(bend<1){
   let i=0;while(i<weights.length&&bend>=weights[i])i++;return i;
  }
  if(v.lap===1){
   const id=gesture(v);return v.leaving?lower(v,id):id;
  }
  if(v.leaving&&!v.landing){
   if(!v.leapt){
    if(v.groundTime<.046)return invitation(v.side,v.stopAge);
    if(v.groundTime<.146&&v.stopAge>1.73)return v.side<0?82:66;
    return 15;
   }
   if(v.lap>.964)return v.side<0?107:111;
   return v.lap>.29?(v.side<0?82:66):64;
  }
  if(v.lap>0){
   if(v.lap>.951)return v.side<0?settleLeft[0]:settleRight[0];
   return v.side<0?82:66;
  }
  return invitation(v.side,v.age);
 }
 // Coordinates are kitten chest centres, not the centre of the whole cel.
 const points=[
  [87,201],[108,201],[111,199],[114,193],[115,193],[116,193],[115,193],[116,193],
  [115,194],[111,200],[109,202],[107,204],[107,204],[107,204],[107,204],[107,204],
  [117,193],[117,192],[117,188],[118,179],[119,173],[122,165],[123,160],[132,151],
  [117,193],[113,189],[113,184],[113,178],[113,174],[113,173],[113,172],[112,172],
  [117,193],[110,194],[108,194],[107,194],[107,191],[107,190],[107,190],[107,193],
  [117,193],[119,192],[121,187],[122,183],[121,182],[120,179],[121,177],[120,173]
 ];
 points[72-16]=[78,199];points[73-16]=[112,201];points[74-16]=[116,204];points[75-16]=[117,193];
 points[76-16]=[133,201];points[77-16]=[115,201];points[78-16]=[105,204];points[79-16]=[117,193];
 for(let i=84;i<96;i++)points[i-16]=i<92?[117,194]:[108,205];
 points.push([108,201],[109,201],[111,201],[114,204],[122,198],[116,201],[112,201],[108,205],
  [117,193],[115,198],[112,202],[104,204],[114,193],[116,198],[119,201],[120,204]);
 const together=id=>id>=16&&id<=63||id>=72&&id<=79||id>=84;
 // Calibrate the solid area and lateral balance of the jumping poses
 // against the resting sprite. A stretched-out tail is allowed to grow
 // wider, while the rest of the animal keeps its apparent weight.
 const catProfiles=[7886,7616,7132,7878,7159,6872,7897,6094].map((area,i)=>({
  scale:Math.sqrt(5740/area),balance:[-10,-15,-6,-1,-10,9,2,-15][i]
 }));
 const resting={scale:1,balance:-15};
 function loose(v,bend){
  const q=v.lap,away=v.leaving&&v.leapt&&!v.landing;
  const {depth}=contact(bend);
  const flip=away?-v.side:v.side;
  // Leave the path in one smooth arc. Paw height and shadow share exactly
  // the same take-off point. Feet reach the knee before she cups her hands.
  const up=4*q*(1-q),y=244-(2+depth)/unit+(216-244+(2+depth)/unit)*q-(away?12:17)*up+(away?12*q**4:0);
  const progress=away?Math.max(0,1-q/.964):Math.min(1,q/.951);
  const land=away&&!q;
  let action=-1;
  if(q>0)action=progress<.22?2:progress<.54?3:progress<.88?4:5;
  else if(land)action=bend>.97?5:bend>.83?6:bend>.68?7:-1;
  else if(!v.leaving&&v.age>2.14)action=v.age>2.29?1:0;
  else if(!away&&v.stopAge>2.14&&v.groundTime<.152)action=v.groundTime<.058&&v.stopAge>2.29?1:6;
  const profile=catProfiles[action]||resting;
  const base=(20/112)/unit,ratio=base*profile.scale*(1-.06*q);
  const centre=112+v.offset+flip*resting.balance*base*(1-q);
  const x=centre-flip*profile.balance*ratio;
  return {x,centre,y,action,ratio,flip};
 }
 function position(v,bend){
  const i=pose(v,bend);
  if(together(i))return points[i-16];
  const {centre,y,action,ratio}=loose(v,bend);
  return [centre,y-(action<0?54:action===1||action===5?36:53)*ratio];
 }
 // Mean luma above the common slippers in the registered sheet. Measured by
 // scripts/cel-motion.cjs once instead of reading the canvas on every pose.
 const ink=[
  143,147,153,155,152,149,147,145,143,144,152,151,147,144,142,142,
  140,139,139,141,142,144,144,143,144,143,141,140,141,141,141,141,
  145,145,143,143,142,142,142,143,145,143,143,144,143,144,144,145,
  147,146,147,148,148,148,148,148,146,147,149,150,150,150,148,149,
  148,147,147,147,148,148,148,149,145,144,143,146,145,142,143,146,
  145,145,144,145,143,142,142,141,142,143,143,143,142,141,141,141,
  144,145,145,146,145,145,144,145,146,147,144,143,144,144,145,144
 ];
 const tint=w=>w[0]*.44+w[1]*.11+w[2]*.18+w[3];
 // Measured crown positions while she sits down. Once seated all
 // gestures share the same shoulder line, independent of the cat.
 const crown=[21,20,21,23,24,28,39,50,65,72,81,93,96,100,104];
 function light(world,x){
  if(!world)return 3;
  if(world.clock.weights)return Math.round(tint(world.clock.weights)*16);
  const local=tint(SeasonPanorama.weights((x-world.left)/world.width));
  return Math.round(16*(world.base?local*world.amount+tint(world.base.clock.weights)*(1-world.amount):local));
 }
 let surface,last='',generation=-1;
 function draw(v,bend,atlas,world,x){
  const id=pose(v,bend),mirror=id<3&&v.bearing<0,sky=light(world,x),key=id*2+Number(mirror)+sky*256;
  if(surface&&last===key&&generation===SceneSurface.generation)return surface;
  if(!surface){
   surface=SceneSurface.watch(document.createElement('canvas'));surface.width=224;surface.height=256;
  }
  last=key;surface.visitExposure=key;generation=SceneSurface.generation;
  const g=surface.getContext('2d',{willReadFrequently:true});g.clearRect(0,0,224,256);
  g.imageSmoothingEnabled=false;g.save();
  if(mirror){g.translate(224,0);g.scale(-1,1)}
  const sx=id%cols*224,sy=Math.floor(id/cols)*256;
  g.drawImage(atlas,sx,sy,224,256,0,0,224,256);
  // The walking sprite already has deeper shadows. Match the *dark*
  // part of the hair without crushing the face or washing out the folds.
  // Overlay keeps the original highlights. Restore atlas alpha exactly.
  const top=crown[id]??105;
  const depth=g.createLinearGradient(0,top+24,0,top+85);
  depth.addColorStop(0,id<3?'#58545a':'#5f5862');
  depth.addColorStop(.34,'#675e67');
  // Retain the side-lit walking exposure through the first weight shift.
  // The lower folds face away from the sky as her knees come up.
  const ambient=[15,11,7,5,3,2,3,4,5,4,2,1][id]||0;
  depth.addColorStop(.76,'rgb('+(121+ambient)+','+(115+ambient)+','+(121+ambient)+')');
  depth.addColorStop(1,'rgb('+(123+ambient)+','+(119+ambient)+','+(125+ambient)+')');
  g.globalCompositeOperation='overlay';
  g.fillStyle=depth;g.fillRect(0,0,224,256);
  g.globalCompositeOperation='destination-in';
  g.drawImage(atlas,sx,sy,224,256,0,0,224,256);
  g.globalCompositeOperation='source-atop';
  // The same warm bounce from the shore, cooler open sky above it.
  // The shared lower edge keeps the same exposure throughout the visit.
  const cool=sky/16,load=limit(id/14);
  const fall=limit((ink[id]-142.4+5.3*load)/(ink[id]-58));
  const color=(r,b,a)=>'rgba('+Math.round(r-22*cool)+','+Math.round(42+9*cool)+','+Math.round(b+36*cool)+','+limit(a)+')';
  const shade=g.createLinearGradient(0,96,0,239);
  shade.addColorStop(0,color(92,64,fall*.8));
  shade.addColorStop(.5,color(94,61,fall));
  shade.addColorStop(.78,color(84,56,fall+.012));
  shade.addColorStop(.88,color(75,53,.08+.089*load));
  shade.addColorStop(1,color(64,53,.112+.11*load));
  g.fillStyle=shade;g.fillRect(0,0,224,256);g.restore();
  return surface;
 }
 function drawCat(g,v,bend,x,y,s,cats,actions){
  if(together(pose(v,bend)))return;
  const a=loose(v,bend),u=s*unit;
  g.save();g.translate(x+(a.x-112)*u,y+(a.y-244)*u);
  g.imageSmoothingEnabled=true;g.scale(a.flip*a.ratio*u,a.ratio*u);
  const f=a.action<0?cats[0]:actions[a.action];
  const w=a.action<0?128:448,h=a.action<0?128:176;
  g.drawImage(f.image,f.x,f.y,w,h,-w/2,a.action<0?-120:-160,w,h);
  g.restore();
 }
 return {names,cols,rows,draw,drawCat,pose,position,tracks,versions,contact,together};
})();
if(typeof module!=='undefined')module.exports=LapDuet;
