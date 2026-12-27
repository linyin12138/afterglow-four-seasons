'use strict';
// Stateful contact animation shared by pointer, keyboard and automatic walking.
class BenchWalk {
 constructor(){this.x=610;this.bench=678;this.dock=658;this.futureSeat=698;this.face=1;this.state='idle';this.sit=0;this.velocity=0;this.cycle=0;this.distance=0;this.pace=22.4;this.thrust=0;this.trail=0;this.firstFoot=Math.PI*.5;this.strength=0;this.auto=false;this.target=null;this.wantSeat=false;this.armed=true;this.ignoredToken=-1;this.lastToken=0;this.standCommand=false;this.idleTime=2;this.transitionDuration=.88;
  // Azimuth is in quarter-turns. Keep it independent of standing speed.
  this.heading=0;this.angularSpeed=0;this.turnFlow=0;this.intent=0;this.lastBearing=0;
  this.home=null;this.balanceState={weight:0,gaze:0,twist:0,flex:0};
  this.gazeSeconds=1.21;this.stepOffset=0;this.boots=[{},{}];this.halt=this.pivot=this.collect=null;this.gaitDirection=0;
 }
 walkTo(x){if(!Number.isFinite(x))return;this.target=Math.max(30,Math.min(930,x));this.wantSeat=false;this.auto=false;if(this.sit>0||this.state==='sitting_down'||this.state==='seated')this.standCommand=true;}
 sitDown(){if(this.sit>0||this.state==='sitting_down'||this.state==='seated'){this.wantSeat=false;this.target=null;this.auto=false;this.standCommand=false;this.armed=true;if(this.state==='standing_up')this.state='sitting_down';return;}this.wantSeat=true;this.target=this.dock;this.auto=false;this.armed=true;if(this.state==='standing_up'){this.state='sitting_down';this.standCommand=false;}}
 cancelApproach(){
  const remaining=this.dock-this.x;
  // A stop can coast across the seat trigger. Keep the user's stop in
  // effect until she leaves the bench or explicitly asks to sit again.
  if(Math.abs(remaining)<=34){
   this.armed=false;
   if(Math.abs(remaining)<=4.68 && Math.abs(this.heading)<.98 && this.intent*remaining>=0)
    this.lastBearing=0;
  }
 }
 standUp(){this.cancelApproach();this.wantSeat=false;this.target=null;this.auto=false;this.standCommand=true;}
 setAuto(v){
  if(!v&&(this.auto||this.wantSeat))this.cancelApproach();
  this.auto=v;this.target=null;this.wantSeat=false;
  if(v&&(this.sit>0||this.state==='sitting_down'))this.standCommand=true;
 }
 beginSit(token){this.velocity=0;this.thrust=0;this.trail=0;this.strength=0;this.auto=false;this.target=null;this.wantSeat=false;this.state='sitting_down';this.ignoredToken=token;this.standCommand=false;this.idleTime=0;}
 // Normalized signed speed. The projected pose uses heading, never its sign.
 get turn(){return this.velocity/this.pace;}
 set turn(n){this.velocity=n*this.pace;this.heading=Math.sign(n);this.lastBearing=this.heading;this.angularSpeed=this.turnFlow=0;}
 steer(dt,goal,rate){
  if(!(dt>0))return;
  // Carry some angular momentum into loose cloth. It lives on the same
  // clock as the hips and is carried over on a change of mind.
  this.turnFlow+=(this.angularSpeed-this.turnFlow)*(1-Math.exp(-dt*14));
  if(!this.angularSpeed&&Math.abs(this.turnFlow)<.0002)this.turnFlow=0;
  const gap=goal-this.heading,d=Math.abs(gap);
  if(!d){this.angularSpeed=0;return;}
  // Inertia is integrated at the movement clock, including interruptions.
  // Slow slightly as the shoulders leave profile. More fabric is
  // coming into view per degree here than near a square-on back.
  const r=Math.max(0,Math.min(1,(.88-Math.abs(this.heading))/.46));
  const profile=goal*this.heading<0?1.84:2.20;
  const returning=goal===0&&this.home;
  const ease=r*r*(3-2*r);
  const leaving=Math.abs(goal)===1&&this.heading*goal>=0;
  const angularLimit=returning?2.48+.72*ease:Math.min(rate,profile+(3.08-profile)*ease-(leaving?.17:0)*ease);
  const target=Math.sign(gap)*Math.min(angularLimit,Math.sqrt((returning?48:46)*d),d*(returning?37:22));
  const limit=dt*(returning?27:goal===0?26:34);
  const v=this.angularSpeed+Math.max(-limit,Math.min(limit,target-this.angularSpeed));
  const inc=(v+this.angularSpeed)*.5*dt;
  if((inc*gap>=0&&Math.abs(inc)>=d)||d<.0013&&Math.abs(v)<.05){
   this.heading=goal;this.angularSpeed=0;
  }else{
   this.heading=Math.min(1,Math.max(-1,this.heading+inc));
   this.angularSpeed=Math.abs(this.heading)===1?0:v;
  }
 }
 faceLake(dt){
  this.lastBearing=0;this.intent=0;
  const n=Math.max(1,Math.ceil(dt*90));
  for(let i=0;i<n;i++)this.steer(dt/n,0,2.83);
  this.home=null;this.footwork(dt,0);this.balance(dt,0);
 }
 get onAxis(){return this.heading===0&&this.angularSpeed===0;}
 get movingPose(){return !this.onAxis||this.strength>0||this.velocity!==0;}

 paceFor(phase){
  return 22.37-.77*Math.cos(2*phase-.71)+.39*Math.sin(.513*phase+.4)+.28*Math.sin(.247*phase)-.17*Math.cos(phase-.26);
 }
 travel(dt,target){
  if(!(dt>0))return;
  const u=this.velocity/this.pace,gap=target-u,d=Math.abs(gap);
  const drive=Math.sign(gap)*Math.min(3.06,Math.sqrt(31.2*d),20.5*d);
  const limit=(this.thrust*drive<0?32:25)*dt;
  const a=this.thrust+Math.max(-limit,Math.min(limit,drive-this.thrust));
  const dv=dt*(this.thrust+a)*.5;
  const atGoal=(d<.0015&&Math.abs(a)<.18)||(dv*gap>0&&Math.abs(dv)>=d);
  const ratio=atGoal?target:Math.max(-1,Math.min(1,u+dv));
  this.thrust=atGoal||Math.abs(ratio)===1?0:a;
  this.pace=this.paceFor(this.phase);
  this.velocity=ratio*this.pace;
  this.trail+=(ratio-this.trail)*(1-Math.exp(-dt*14.8));
  if(Math.abs(ratio-this.trail)<.0001||!ratio&&!this.thrust)this.trail=ratio;
 }
 // A released key has no fixed destination. Choose the landing from
 // the two actual footprints. The front shoe never has to step back
 // just because the other leg happened to lead the previous stride.
 planHalt(){
  const d=Math.sign(this.turn),speed=Math.abs(this.velocity);
  const near=d>0?1:0,far=1-near,from=this.boots.map(b=>(b.pos-this.x)*d);
  const reach=Math.max(from[far]-1.03,from[near]-2.76);
  const duration=Math.max(.26+.15*Math.abs(this.turn),.492*Math.abs(this.turn),
   Math.min(.416+.297*Math.abs(this.turn),15.64/speed,2*reach/speed));
  const distance=.5*duration*speed;
  // Do not bring both heels forward to the same mark. Leave the
  // leading shoe in front if it is already past the pelvis.
  const front=from[far]>distance-.74&&from[near]<distance-1.14?far:near;
  const arriving=from.map((start,i)=>Math.max(start,distance+(i===front?2.32:-2.24)));
  const first=this.boots[0].air>1e-9?0:this.boots[1].air>1e-9?1:(from[0]<from[1]?0:1);
  const other=1-first;
  if(arriving[other]-from[other]<1.42&&Math.abs(distance-from[other])<3.72)arriving[other]=from[other];
  // A heel that has almost landed gets the remaining fraction of a
  // step. Keep the support leg still until that transfer is finished.
  const legs=this.boots.map((b,i)=>({from:from[i],to:arriving[i],air:b.air,angle:b.angle}));
  const lead=arriving[first]-from[first]+this.boots[first].air*1.4;
  const follow=arriving[other]-from[other];
  const cut=follow<.05?1:Math.max(.195,Math.min(.79,(lead+.6)/(lead+follow+1.2)));
  return {x:this.x,d,age:0,duration,distance,pace:this.pace,speed,legs,cut,first};
 }
 brake(dt){
  const h=this.halt;
  h.age=Math.min(h.duration,h.age+dt);
  const t=h.age/h.duration,v=1-t*t*(3-2*t);
  this.velocity=t===1?0:h.d*h.speed*v;
  this.thrust=t===1?0:-h.d*h.speed/h.pace*6*t*(1-t)/h.duration;
  this.trail+=(this.turn-this.trail)*(1-Math.exp(-dt*14.8));
  return h.x+h.d*h.distance*t*(2-t*t*(2-t));
 }
 place(foot,sign,position,air,angle,at,si,co,u){
  const side=sign*(6.5-.28*this.strength),base=sign*6.5*si/(1+co);
  const error=(position-this.x)/u-side*co-base*si;
  // Keep lateral ankle drift small while the leg still has room in depth.
  const plane=error/(co*co+1.53*si*si);
  const cross=co*plane;
  const depth=base+1.53*si*plane;
  foot.ankle=Math.max(-19.2,Math.min(19.2,depth));foot.cross=cross;
  foot.pos=this.x+u*((side+cross)*co+si*foot.ankle);
  foot.anchor=foot.pos;foot.air=foot.lift=air;foot.angle=foot.roll=angle;
  foot.targetYaw=null;foot.at=at;foot.gather=null;foot.add=0;
 }
 // A look back starts with the eyes, just before the shoes leave profile.
 // Keep the measured points of support, including arrivals by a path tap.
 prepareReturn(desired,seating){
  if(desired||seating||this.velocity||this.pivot||this.collect||this.onAxis){
   this.home=null;return;
  }
  if(this.home||this.idleTime<this.gazeSeconds-.125||Math.abs(this.heading)<.91)return;
  const start=this.heading,d=Math.sign(start);
  this.home={start,d,first:d>0?0:1,from:[this.boots[0].pos,this.boots[1].pos]};
 }
 // Transfer the load once, inside foot first, never revolve the pair of
 // soles under the jacket. The step is determined by hip angle, so a new
 // input can pick up either foot at its actual height and position.
 faceWater(si,co,u,cycle,smooth){
  const h=this.home,t=Math.max(0,Math.min(1,1-this.heading/h.start));
  for(let i=0;i<2;i++){
   const b=this.boots[i],s=i?1:-1,first=i===h.first,q=cycle+.5*i;
   const k=Math.min(1,Math.max(0,first?t/.465:(t-.535)/.465));
   const r=.19,f=k<r?.5*k*k/(r*(1-r)):k>1-r?1-.5*(1-k)**2/(r*(1-r)):(k-.5*r)/(1-r);
   const dist=this.x+s*6.5*u-h.from[i];
   const lift=Math.sin(Math.PI*k)**2;
   const roll=(first?.122:.086)*lift*(1.32-.88*k);
   const air=(first?1.77:1.78)*lift;
   this.place(b,s,h.from[i]+dist*f,air,roll,q-Math.floor(q),si,co,u);
   b.step=null;
   b.targetYaw=h.start*(1-smooth(first?t/.625:(t-.305)/.695));
  }
  if(this.onAxis){this.home=null;this.halt=null;}
 }
 balance(dt,goal){
  const state=this.balanceState,a=this.boots[0],b=this.boots[1],h=this.home;
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const lead=h?0:goal;
  const gap=lead-this.heading,sign=Math.sign(gap),u=Math.abs(gap);
  // The gaze moves first. In particular, braking out of profile is not
  // a separate picture: neck, shoulder girdle and feet can all disagree.
  const anticipate=h?smooth((this.idleTime-this.gazeSeconds+.125)/.168):1;
  const flow=1-Math.exp(-dt*24);
  // At rest let the gaze initiate the return. In active travel let the
  // shoulders follow the stride and ease both angles into the new profile.
  const fromProfile=smooth((Math.abs(this.heading)-.45)/.36);
  const rise=h?anticipate:Math.min(1,Math.abs(this.angularSpeed)*(.271+.158*fromProfile));
  const target=sign*(h?Math.min(.229,u*.75):.204*Math.tanh(u/.455))*rise;
  const delay=h?smooth((this.idleTime-this.gazeSeconds+.086)/.128):rise*rise;
  const shoulder=sign*(h?Math.min(.097,u*.385):.094*Math.tanh(u/.287))*delay;
  const base=this.heading;
  state.gaze+=(target-state.gaze)*(1-Math.exp(-dt*(h?29:10.1+12.6*fromProfile)));
  state.twist+=(shoulder-state.twist)*(h?flow:1-Math.exp(-dt*(9.3+12.8*fromProfile)));
  const heel=a.lift-b.lift;
  const bearing=heel>0?b:a;
  let load=Math.min(1,Math.abs(heel)*.7)*Math.max(-1.02,Math.min(1.02,(bearing.pos-this.x)*.255));
  let flex=Math.min(1,Math.abs(this.angularSpeed)*.32);
  if(h){
   const t=Math.max(0,Math.min(1,1-base/h.start));
   const cross=smooth((t-.139)/.367),settle=1-smooth((t-.526)/.412);
   const front=(h.from[1-h.first]-this.x)*h.d;
   const bias=Math.max(-.36,Math.min(1,front/3.5));
   load=h.d*(1.56*bias-(1.56*bias+2.25)*cross)*settle*anticipate;
   flex=anticipate*(.64+.36*Math.sin(Math.PI*t))*(1-smooth((t-.52)/.44));
  }else load*=.83*Math.min(1,Math.abs(this.angularSpeed)*.72)+.28;
  const recovery=h&&Math.abs(base)<.49;
  state.weight+=(load-state.weight)*(recovery?1-Math.exp(-dt*59):flow);
  state.flex+=(flex-state.flex)*(1-Math.exp(-dt*21));
  const finish=goal===0?smooth(Math.abs(this.heading)/.265):1;
  if(goal===0){
   // Ease into the exact line of sight. Decaying the lead independently
   // of the head used to produce a small glance back at the very end.
   const eye=.229*Math.tanh(u/.23),chest=.097*Math.tanh(u/.119);
   state.gaze=Math.max(-eye,Math.min(eye,state.gaze));
   state.twist=Math.max(-chest,Math.min(chest,state.twist));
   const follow=Math.pow(finish,dt*65);
   state.flex*=follow;
   if(!h)state.weight*=follow;
  }else{
   const eye=.222*Math.tanh(u/.273),chest=.095*Math.tanh(u/.162);
   state.gaze=Math.max(-eye,Math.min(eye,state.gaze));
   state.twist=Math.max(-chest,Math.min(chest,state.twist));
  }
  const align=this.onAxis&&!this.velocity&&!this.strength;
  if(align)state.gaze=state.twist=state.weight=state.flex=0;
  for(let i=0;i<2;i++){
   const boot=this.boots[i];
   const offset=boot.targetYaw===null?Math.min(.151,Math.max(-.151,this.angularSpeed*(boot.air>.12?.044:-.034))):boot.targetYaw-base;
   const previous=boot.swivel||0;
   boot.swivel=align?0:(previous+(offset-previous)*(boot.targetYaw===null?flow:1-Math.exp(-dt*95)))*finish;
   boot.bearing=base+Math.max(-1-base,Math.min(1-base,boot.swivel));
  }
 }
 finishHalt(si,co,u,cycle,smooth){
  const h=this.halt;
  const fraction=h.age/h.duration,back=this.lastBearing||fraction<1?0:1-Math.abs(this.heading);
  const near=h.d>0?1:0;
  for(let i=0;i<2;i++){
   const f=this.boots[i],s=i?1:-1,b=h.legs[i],q=cycle+i*.5;
   const window=i===h.first?fraction/h.cut:(fraction-h.cut)/Math.max(.0001,1-h.cut);
   const ease=smooth(window),reach=b.to-b.from;
   const off=Math.min(1,reach/9)*Math.sin(Math.PI*ease)**2;
   const standing=h.x+h.d*(b.from+reach*ease);
   const loc=this.x+s*6.5*u;
   const swing=smooth(i===near?(back-.518)/.455:(back-.02)/.46);
   const turnLift=Math.sin(Math.PI*swing)**2*Math.min(1,Math.abs(loc-standing)/5.5);
   const lift=b.air*(1-ease)+(b.air>.12?.76:1.64)*off+turnLift*.72;
   const angle=b.angle*(1-ease)+.073*off+.036*turnLift;
   this.place(f,s,standing+(loc-standing)*swing,lift,angle,q-Math.floor(q),si,co,u);
  }
  if(this.onAxis&&fraction===1)this.halt=null;
 }
 // Releasing a tap can occur before the first full stride, or partway
 // through a reversal. Predict the remaining coast with the same travel
 // integrator, so a stale swing cannot reappear on the last frame.
 settleTap(dt){
  const trial=this.motionSnapshot(),h=Math.max(1/180,dt);
  let time=0;
  do {
   trial.travel(h,0);
   trial.x+=trial.velocity*h;
   trial.distance+=Math.abs(trial.velocity*h);time+=h;
  }while((trial.velocity||trial.thrust)&&time<.97);
  const landing=Math.max(30,Math.min(930,trial.x));
  const legs=this.boots.map((b,i)=>({
   from:b.pos,to:landing+(i?1:-1)*6.5*75/112,air:b.air,angle:b.angle
  }));
  const span=legs.map(b=>Math.abs(b.from-b.to)+1.5*b.air);
  const first=legs[0].air>1e-9?0:legs[1].air>1e-9?1:span[0]>span[1]?0:1;
  const cut=Math.min(.85,Math.max(.15,(span[first]+1)/(span[0]+span[1]+2)));
  return {first,legs,cut,time:Math.max(.12,time,(span[0]+span[1])*.013),age:0,stopping:true};
 }
 motionSnapshot(){
  const trial=Object.create(BenchWalk.prototype);
  for(const n of ['x','pace','velocity','distance','trail','thrust','firstFoot','heading','angularSpeed','turnFlow'])trial[n]=this[n];
  return trial;
 }
 // Determine when the pelvis will pass the lake-facing axis using the
 // same steering and braking laws as this walk. Only the two support
 // points are planned, never a second sequence of pictures or poses.
 turningFootprints(dt,d){
  const trial=this.motionSnapshot();
  const h=Math.max(1/180,dt);
  let time=0;
  do{
   trial.steer(h,d,3.38);
   trial.travel(h,d*trial.forwardLimit(d));
   trial.x+=trial.velocity*h;
   trial.distance+=Math.abs(trial.velocity*h);time+=h;
  }while(trial.heading*d<0&&time<.68);
  const x=trial.x;
  const legs=this.boots.map((b,i)=>({
   from:b.pos,to:x+(i?.5:-.5)*13*75/112,air:b.air,angle:b.angle
  }));
  const span=legs.map(b=>Math.abs(b.to-b.from));
  const first=this.boots[0].air>.064?0:this.boots[1].air>.064?1:
   legs[0].from>legs[1].from?(d<0?1:0):(span[0]>span[1]?0:1);
  legs[1-first].air=0;
  const cut=Math.max(.12,Math.min(.88,(span[first]+1.25)/(span[0]+span[1]+2.5)));
  // If the far leg is ahead, get the new support under the pelvis a
  // little earlier so the ankles clear one another before a back view.
  const crossed=Math.max(0,Math.min(1,(legs[0].from-legs[1].from)/9));
  const finish=1-0.172*crossed*Math.min(1,Math.abs(this.heading)*1.3);
  // If an input interrupts the second half of the turn, the toe may
  // be above the path even though the new foothold is very close.
  const up=legs[first].air+10.84*Math.abs(legs[first].angle);
  const landing=Math.min(.155,.047*Math.sqrt(up)/cut);
  return {legs,first,cut,d,reverse:true,crossed:this.gaitDirection===-d?crossed*this.strength:0,time:Math.max(.09,landing,time*finish),age:0};
 }
 forwardLimit(d){
  const f=Math.max(0,Math.min(1,(this.heading*d+.06)/.81));
  return .193+.807*f*f*(3-2*f);
 }
 // Resume from the foot carrying weight. This also works if the other
 // slipper was still airborne when a second key or path tap arrived.
 strideFromHere(d){
  const f=this.boots;
  const load=f[0].air>1e-9?1:f[1].air>1e-9?0:d*(f[0].pos-f[1].pos)>0?0:1;
  // Leave enough swing time for the distance still to cover. A late
  // reversal can put the unloaded shoe almost level with the heel.
  const range=Math.max(0,9.32-d*(f[1-load].pos-this.x));
  const latest=Math.max(.11,Math.min(.461,.5-0.575*range/33.4));
  const at=Math.max(f[1-load].air>.01?.095:.012,Math.min(latest,.279-d*(f[load].pos-this.x)/33.4));
  const chosen=at+.5*load,turns=this.stridePhase/(2*Math.PI);
  const offset=(chosen+Math.round(turns-chosen)-turns)*2*Math.PI;
  if(this.strength>.002)this.swayPhase=(this.swayPhase||0)-offset;
  this.stepOffset+=offset;
  for(let i=0;i<2;i++){
   const b=f[i];b.anchor=b.pos;b.step=null;b.restart=true;
   b.settle=null;b.at=(chosen+i*.5)%1;
  }
  this.gaitDirection=d;
 }
 // Both placements share the same time base. The first foot takes the
 // weight before the other toe is free to advance.
 placePair(pair,progress,si,co,u,cycle,smooth){
  for(let i=0;i<2;i++){
   const foot=this.boots[i],s=i?1:-1,q=cycle+i*.5,b=pair.legs[i];
   foot.step=null;foot.settle=null;
   // A brief double support interval keeps one foot planted even
   // when a display frame straddles the change of support.
   const load=pair.time?Math.min(.07,.006/pair.time):0;
   const t=Math.max(0,Math.min(1,i===pair.first?progress/(pair.cut-load):(progress-pair.cut-load)/(1-pair.cut-load)));
   const r=pair.time?.229:.236;
   const ease=t<r?.5*t*t/(r*(1-r)):t>1-r?1-.5*(1-t)**2/(r*(1-r)):(t-.5*r)/(1-r);
   const span=b.to-b.from;
   const swing=Math.sin(Math.PI*t);
   const arc=Math.min(1,Math.abs(span)/9)*swing*swing;
   // While the two silhouettes cross, roll the trailing slipper over
   // the supporting heel. Short corrections keep their original lift.
   const timeFree=pair.time*(i===pair.first?pair.cut:1-pair.cut);
   const clearance=pair.crossed?pair.crossed*smooth((timeFree-.084)/.108)*
    Math.min(1,Math.abs(span)/8)*Math.pow(swing,1.27):0;
   const lift=b.air*(1-smooth(t))+(b.air>.3?.47:pair.time?.88:1.12)*arc+1.14*clearance;
   const roll=b.angle*(1-smooth(t))+(pair.time?.039:.044)*arc;
   this.place(foot,s,b.from+span*ease,lift,roll,q-Math.floor(q),si,co,u);
   if(pair.reverse){
    // The turning step opens from the swinging foot. Keep the loaded
    // heel pointing along the old path until the other toe has landed.
    const step=i===pair.first;
    const held=step?0:.26*(1-smooth(t/.64));
    const open=(step?.32:.23)*smooth(t/.64)*(1-smooth((progress-.69)/.31));
    const spread=smooth(Math.abs(this.heading)/.29);
    foot.targetYaw=this.heading+pair.d*(open-held)*spread;
   }
  }
 }
 // Actual distance drives swing and stance. Never reconstruct an
 // in-progress swing from the new direction after an interruption.
 footwork(dt,desired,stop=null){
  const theta=this.heading*Math.PI*.5,co=Math.cos(theta),si=Math.sin(theta),u=75/112;
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  const cycle=this.stridePhase/(2*Math.PI);
  if(this.home&&this.lastBearing===0)return this.faceWater(si,co,u,cycle,smooth);
  if(this.halt)return this.finishHalt(si,co,u,cycle,smooth);
  const pivot=this.pivot;
  if(pivot){
   pivot.age+=dt;
   this.placePair(pivot,Math.min(1,pivot.age/pivot.time),si,co,u,cycle,smooth);
   if(pivot.age>=pivot.time-1e-7&&(!pivot.stopping||!this.velocity)){
    this.pivot=null;this.gaitDirection=0;
   }
   return;
  }
  const remain=stop===null?Infinity:Math.abs(stop-this.x);
  if(!this.collect&&remain<11.3&&this.velocity*desired>=0&&(desired||this.velocity)){
   const legs=this.boots.map((b,i)=>({from:b.pos,air:b.air,angle:b.angle,to:stop+(i?1:-1)*6.5*u}));
   const span=legs.map(b=>Math.abs(b.to-b.from)+b.air*1.7);
   const first=legs[0].air>1e-9?0:legs[1].air>1e-9?1:span[0]>span[1]?0:1;
   const cut=Math.max(.175,Math.min(.825,(span[first]+1)/(span[0]+span[1]+2)));
   // A late tap can be closer than the remaining swing. Bound each
   // heel's speed independently of how soon the position is reached.
   const duration=Math.max(.136,(span[0]+span[1])*.014);
   this.collect={legs,first,cut,distance:Math.max(.001,remain),goal:stop,progress:0,duration};
  }
  if(this.collect){
   const c=this.collect;
   const path=1-Math.pow(Math.min(1,remain/c.distance),.813);
   const f=c.progress=Math.min(path,c.progress+dt/c.duration);
   this.placePair(this.collect,f,si,co,u,cycle,smooth);
   if(f===1){this.collect=null;this.gaitDirection=0;}
   return;
  }
  for(let i=0;i<2;i++){
   const foot=this.boots[i],q=cycle+i*.5,at=q-Math.floor(q),s=i?1:-1;
   if(!desired&&!this.velocity){
    this.place(foot,s,this.x+s*6.5*u,0,0,at,si,co,u);
    foot.step=null;continue;
   }
   const a=this.strength;
   const part=Math.max(0,(at-.558)/.442),late=smooth(part),wave=Math.sin(Math.PI*part)**2;
   const release=smooth((at-.455)/.158)*(1-smooth((part-.02)/.474));
   const contact=at>.75?smooth((at-.863)/.137):1-smooth(at/.102);
   let angle=(.204*release-.071*contact)*a,air=0;
   let x=foot.pos;
   if(at<=.558){
    if(foot.step){
     x=foot.step.to;foot.step=null;
    }
    if(foot.restart)foot.settle={offset:foot.angle-angle,start:this.distance};
    if(foot.settle)angle+=foot.settle.offset*(1-smooth((this.distance-foot.settle.start)/3.5));
    foot.anchor=x;
   }else{
    if(!foot.step){
     const begin=Math.max(.558,Math.min(at,foot.at));
     const from=foot.pos;
     const to=this.x+desired*(1.279-at)*33.4;
     foot.step={begin,from,to,up:foot.air,roll:foot.angle,target:angle,adjust:foot.restart};
    }
    const stride=foot.step,t=Math.min(1,(at-stride.begin)/(1-stride.begin));
    const blend=smooth(t-.014*Math.sin(Math.PI*t)**2);
    const reach=Math.min(1,(1-stride.begin)/.324,Math.abs(stride.to-stride.from)/19.2);
    x=stride.from+(stride.to-stride.from)*blend;
    air=stride.up*(1-blend)+Math.sin(Math.PI*t)**2*(2.02+1.03*(1-late))*a*reach;
    if(stride.adjust)angle+=(stride.roll-stride.target)*(1-smooth(t*(1+3*reach)));
    foot.anchor=null;foot.settle=null;
   }
   this.place(foot,s,x,air,angle,at,si,co,u);
   foot.restart=false;
  }
 }
 step(dt,dir=0,token=0){
  if(!Number.isFinite(dt)||!Number.isFinite(dir))return;
  dt=Math.min(.05,Math.max(0,dt));dir=Math.sign(dir);
  if(dt>1/90+.000001){
   const frames=Math.ceil(dt*90);
   for(let k=0;k<frames;k++)this.step(dt/frames,dir,token);
   return;
  }
  const fresh=dir!==0&&token!==this.ignoredToken;
  if(Math.abs(this.x-this.dock)>34)this.armed=true;
  if(dir&&token!==this.lastToken){this.auto=false;this.target=null;this.wantSeat=false;}
  this.lastToken=token;
  if(this.state==='sitting_down'||this.state==='seated'||this.state==='standing_up'){
   if(fresh||this.standCommand)this.state='standing_up';
   this.velocity=this.thrust=this.trail=0;
   this.faceLake(dt);
   if(this.state==='standing_up'){
    this.sit=Math.max(0,this.sit-dt/this.transitionDuration);
    if(this.sit===0){
     this.state='idle';this.armed=false;this.standCommand=false;
     this.ignoredToken=-1;this.idleTime=0;
    }
   }else if(this.onAxis){
    this.sit=Math.min(1,this.sit+dt/this.transitionDuration);
    if(this.sit===1)this.state='seated';
   }
   this.velocity=0;return;
  }
  this.standCommand=false;
  const prev=this.x,remaining=this.dock-prev;
  let desired=dir;
  // A path tap beyond the bench is a pass, a tap beside the seat is a
  // request to settle. Don't move to the tap and then backtrack a few pixels.
  if(!desired&&this.target!==null){
   if(this.armed&&Math.abs(this.target-this.dock)<12){this.wantSeat=true;this.target=this.dock;}
   desired=Math.sign(this.target-prev);
   if(!desired&&!this.velocity)this.target=null;
  }
  if(!desired&&this.auto)desired=this.face;
  if(!desired&&this.armed&&Math.abs(remaining)<12){
   this.wantSeat=true;this.target=this.dock;desired=Math.sign(remaining);
  }
  const seating=this.armed&&(this.target===null||this.wantSeat)
   &&(remaining===0||desired*remaining>0);
  const stop=seating?this.dock:this.target??(desired?(desired>0?930:30):
   this.collect?.goal===prev?prev:null);
  const d=stop===null?Infinity:Math.abs(stop-prev);
  if(this.collect&&(this.collect.goal!==stop||d>this.collect.distance+.001)){
   this.collect=null;this.gaitDirection=0;
  }
  // Brake through a reversal and swivel over the supporting foot.
  // A stopped walker keeps her gaze before settling towards the water.
  this.intent=desired;
  if(desired)this.lastBearing=desired;
  let goal=this.lastBearing;
  if(seating&&d<4.68)goal=0;
  else if(!desired&&this.idleTime>=this.gazeSeconds&&!this.velocity){goal=0;this.lastBearing=0;}
  if(!Number.isFinite(this.boots[0].pos)||Math.abs(this.boots[0].pos-this.x)>24){
   this.halt=this.pivot=this.collect=null;this.gaitDirection=0;this.turnFlow=0;
   for(let i=0;i<2;i++)Object.assign(this.boots[i],{pos:this.x+(i?1:-1)*6.5*75/112,air:0,angle:0,at:0,step:null});
  }
  this.prepareReturn(desired,seating);
  if(this.pivot&&desired&&this.pivot.d!==desired){this.pivot=null;this.gaitDirection=0;}
  if(desired){
   if(this.halt){this.halt=null;this.gaitDirection=0;}
   if(!this.pivot&&desired*this.heading<-.015&&this.gaitDirection!==desired){
    this.pivot=this.turningFootprints(dt,desired);this.collect=null;this.gaitDirection=desired;
   }
   if(!this.pivot&&this.gaitDirection!==desired)this.strideFromHere(desired);
  }else if(stop===null&&!this.halt&&!this.pivot?.stopping&&(this.velocity||this.thrust||this.pivot)){
   // A cancelled approach can already face the lake. In that case use
   // the actual rear footprints while coasting, never a profile stop
   // followed by a one-frame snap to the wider rear stance.
   if(!this.pivot&&this.lastBearing&&this.heading*Math.sign(this.turn)>.78&&Math.abs(this.turn)>.28)this.halt=this.planHalt();
   else this.pivot=this.settleTap(dt);
   this.collect=null;this.gaitDirection=0;
  }
  this.steer(dt,goal,goal===0?(seating?2.47:2.68):3.38);
  // This limit is part of travel itself. Near an intended foothold,
  // both the speed and its slope tend to zero before support changes.
  const along=Math.max(0,1-d/7.26);
  const cap=Math.min(Math.pow(1-along*along,.68),desired&&(!seating||d>4.68)?this.forwardLimit(desired):1);
  const was=this.turn;
  if(!this.halt)this.travel(dt,desired*cap);
  if(dt&&desired&&along&&this.turn*desired>cap){
   const nextSpeed=Math.max(cap,was*desired-dt*3.12);
   this.velocity=desired*nextSpeed*this.pace;
   this.thrust=(desired*nextSpeed-was)/dt;
  }
  let next=this.halt?this.brake(dt):prev+this.velocity*dt;
  if(stop!==null&&((prev-stop)*(next-stop)<=0||d<.012)&&Math.abs(this.turn)<.003){
   next=stop;this.velocity=this.thrust=this.trail=0;this.target=null;
  }
  if(stop!==null&&(prev-stop)*(next-stop)<=0)next=stop;
  this.x=Math.max(30,Math.min(930,next));
  const moved=Math.abs(this.x-prev);
  this.distance+=moved;
  this.cycle=this.distance/3;
  const releaseFloor=Math.max(0,this.strength-dt*3.74);
  const weight=Math.min(1,Math.hypot(this.turn,.068*this.thrust));
  this.strength+=(weight-this.strength)*(1-Math.exp(-dt*12.6));
  // A free stop needs the same support transfer as a target. Let the
  // swinging leg return with the slowing foot, before velocity reaches zero.
  if(!desired){
   const u=Math.abs(this.turn);
   this.strength=Math.min(this.strength,u*(2-u));
  }
  // Finish the step as the destination approaches. Zeroing a lifted
  // heel at the exact moment of contact caused the old jump into sitting.
  if(stop!==null&&(!desired||desired*this.turn>=0)){
   const land=Math.min(1,Math.abs(this.x-stop)/4.14);
   this.strength=Math.min(this.strength,land*land*(3-2*land));
  }
  this.strength=Math.max(releaseFloor,this.strength);
  if(this.strength<.0001&&!this.velocity)this.strength=0;
  this.footwork(dt,desired,stop);
  this.balance(dt,goal);
  if(this.swayPhase){
   const follow=1-Math.exp(-dt*3.84);
   this.swayPhase-=Math.max(-3.3*dt,Math.min(3.3*dt,this.swayPhase*follow));
  }
  if(seating&&this.x===this.dock&&!this.velocity&&!this.strength&&!this.pivot&&!this.collect){this.beginSit(token);return;}
  if(this.velocity!==0){
   this.face=desired||this.face;this.state='walking';this.idleTime=0;
  }else{this.state='idle';if(!desired)this.gaitDirection=0;this.idleTime+=dt;}
  if((this.x===30||this.x===930)&&!this.velocity){
   this.velocity=0;
   if(this.auto)this.face=this.x===30?1:-1;
   this.target=null;
  }
 }
 get stridePhase(){return this.phase+this.stepOffset;}
 get phase(){return this.distance*2*Math.PI/33.4+this.firstFoot;}
 get pose(){if(this.state==='sitting_down'||this.state==='standing_up'||this.state==='seated')return 4+Math.min(8,Math.floor(this.sit*8+.00001));if(this.state==='walking')return Math.floor(this.cycle)%4;return this.idleTime>2?13:15;}
 get seated(){return this.state==='seated';}
}
if(typeof module!=='undefined')module.exports=BenchWalk;else window.BenchWalk=BenchWalk;
