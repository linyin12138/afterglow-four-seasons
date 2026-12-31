'use strict';
const poseEase=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
// Supported by the knees. A tap to leave first returns the cat to the path.
class LapVisit{
 static spread=24;
 static tempo(style,ease){return [4.8,5.48,4.5,6.28,5.4,4.71][style]+.72*ease;}
 begin(){
  // A quiet first greeting, never a high lift straight from a jump.
  this.style=[0,5,3][Math.min(2,Math.floor(this.random()*3))];
  this.order=[0,1,2,3,4,5].filter(i=>i!==this.style);
  this.duration=LapVisit.tempo(this.style,this.random())+.54;
 }
 constructor(side,random,bearing=side){
  this.bearing=bearing<0?-1:1;this.variant=0;
  this.side=side;this.random=random;this.lap=0;this.style=0;this.stroke=0;
  this.age=0;this.clock=0;this.duration=5.35;this.order=[1,2,3,4,5];this.leaving=false;this.restLeft=0;
  this.lower=this.groundTime=this.remaining=0;this.cycle=0;
 }
 get offset(){
  // In drawing pixels. The paws touch the nearer knee before the cat
  // settles between the hands. Keep the landing side when interrupted.
  const edge=this.side*LapVisit.spread*224/75;
  const touch=this.side*8;
  return edge+(touch-edge)*this.lap;
 }
 step(dt,leave){if(!Number.isFinite(dt)||dt<0)return;
  this.age+=dt;
  if(leave&&!this.leaving){
   this.leaving=true;this.stopAge=this.age-dt;
   this.landing=this.lap>0&&this.lap<1;
   this.releaseTime=this.landing?.28:this.lap===1?.46+.27*this.stroke:0;
   if(this.lap===1&&this.style===3&&!this.restLeft)this.releaseTime=.76;
   this.leapt=this.lap>0;
  }
  if(this.leaving){
   if(this.landing){
    const left=(1-this.lap)*.52;
    if(dt<left){this.lap+=dt/.52;return false}
    this.lap=1;this.landing=false;dt-=left;
   }
   // Freeze the gesture clock while returning the load to the lap, then
   // let the paws leave. Never start the leap from cheek / chest height.
   if(this.lower<this.releaseTime){
    const left=this.releaseTime-this.lower;
    this.lower+=Math.min(left,dt);
    if(dt<=left)return false;
    dt-=left;
   }
   const airborne=this.lap*.48;
   this.stroke=0;
   this.lap=Math.max(0,this.lap-dt/.48);
   if(this.lap>0)return false;
   // A frame can straddle touchdown. Only the part after touchdown counts
   // towards the pause before she gathers her knees.
   this.groundTime+=Math.max(0,dt-airborne);
   const pause=this.leapt?.105:this.stopAge>=1.48?.205:0;
   this.remaining=Math.max(0,this.groundTime-pause);
   return this.groundTime>=pause;
  }
  const was=this.lap;
  this.lap=Math.max(0,Math.min(1,(this.age-2.45)/.52));
  if(this.lap===1){
   let live=was===1?dt:Math.max(0,this.age-2.97);
   if(this.restLeft>0){
    const used=Math.min(this.restLeft,live);
    this.restLeft-=used;live-=used;
    if(this.restLeft>0)return false;
   }
   this.clock+=live;
   if(this.clock>=this.duration){
    const overshoot=this.clock-this.duration,previous=this.style;
    this.cycle++;
    const ease=this.random();
    if(!this.order.length)this.order=[0,1,2,3,4,5];
    const pick=this.order.filter(i=>i!==previous);
    this.style=pick[Math.min(pick.length-1,Math.floor(this.random()*pick.length))];
    this.order.splice(this.order.indexOf(this.style),1);
    this.variant=ease<.48?0:1;
    this.duration=LapVisit.tempo(this.style,ease);
    // Let the kitten sit quietly between strokes. After carrying its weight
    // or a cluster of short encounters, allow a longer unhurried break.
    const long=previous===1||previous===4||this.cycle%3===0||ease>.84;
    const pause=long?4.2+2.6*ease:1.55+1.8*ease;
    this.restLeft=Math.max(0,pause-overshoot);
    this.clock=Math.max(0,overshoot-pause);
    this.stroke=0;
    return false;
   }
   const p=this.clock/this.duration;
   // The cat initiates each exchange. Rest between strokes.
   this.stroke=poseEase((p-.13)/.19)*poseEase((.84-p)/.23);
  }
  return false;
 }
}
class PixelRest{
 static probability=.0521;
 constructor(random=Math.random){
  this.random=random;this.wait=1;this.action=null;this.time=0;
  this.recovering=false;this.wasEligible=false;this.bend=this.reach=0;this.phrase='';
 }
 startPet(side,bearing=side){
  this.action='pet';this.visit=new LapVisit(side,this.random,bearing);this.visit.begin();this.time=0;this.hold=Infinity;
  this.recovering=false;this.text=this.phrase='';this.bend=0;
 }
 get rise(){
  if(!this.action)return 0;
  if(this.recovering)return Math.max(this.originRise,Math.min(1,this.time/.21));
  return Math.max(0,Math.min(1,(this.time-1.4-this.hold)/.25));
 }
 get settle(){
  if(!this.action)return 0;
  if(this.recovering)return this.originSettle*(1-poseEase(this.time/.32));
  const pause=this.time-1.4;
  if(pause<=0)return 0;
  const load=poseEase(pause/.39),release=1-poseEase((pause-this.hold)/.3);
  // Weight settles over the knees, then only the shoulders breathe.
  return load*release*(.73+.27*Math.cos(pause*1.57-.4));
 }
 step(dt,eligible){
  if(!Number.isFinite(dt)||dt<0)return;
  dt=Math.max(0,Math.min(.5,dt));
  if(!this.action){
   if(!eligible){if(this.wasEligible)this.wait=1;this.wasEligible=false;return;}
   this.wasEligible=true;this.wait-=dt;
   if(this.wait>1e-10)return;
   // Retain the fraction of the current frame past the one-second boundary.
   this.wait+=1;
   if(this.random()>=PixelRest.probability)return;
   this.action='crouch';this.hold=5+this.random()*10;this.text=this.random()<.5?'我好累啊':'累了';
   this.time=0;this.bend=this.reach=0;this.recovering=false;return;
  }
  if(this.visit&&!this.recovering){
   const done=this.visit.step(dt,!eligible);
   if(this.visit.leaving&&!done)return;
   if(done){eligible=false;dt=this.visit.remaining;}
  }
  this.wasEligible=eligible;
  // Do not re-ease a rise that is already in motion.
  if(!eligible&&!this.recovering&&this.time<1.4+this.hold){
   this.originRise=this.rise;this.originSettle=this.settle;
   this.originBend=this.bend;this.originReach=this.reach;
   const gather=this.visit?.leapt ? .63 : .74;
   this.recoveryDuration=.23+gather*Math.sqrt(Math.max(this.bend,this.reach));
   this.recovering=true;this.time=0;this.phrase='';
  }
  this.time+=dt;
  if(this.recovering){
   const p=PixelRest.load(1-this.time/this.recoveryDuration);
   this.bend=this.originBend*p;this.reach=this.originReach*p;
   if(this.time>=this.recoveryDuration)this.finish();return;
  }
  const down=this.time/1.4,stand=(this.time-1.4-this.hold)/1.1;
  this.bend=down<1?PixelRest.load(down):stand<=0?1:PixelRest.load(1-stand);
  this.phrase=down>=1&&stand<0?this.text:'';
  if(stand>=1)this.finish();
 }
 static load(u){
  // Soft start in joint angle as well as vertical travel. The knee angle
  // near full extension scales with the square root of hip displacement.
  return poseEase(u)*(.19+.81*poseEase(u/.28));
 }
 finish(){this.visit=null;this.action=null;this.bend=this.reach=0;this.phrase='';this.wait=1;this.recovering=false;}
}
class SeatedLean{
 constructor(){this.value=0;}
 step(dt,eligible){if(!Number.isFinite(dt)||dt<0)return;const target=eligible?1:0;dt=Math.max(0,Math.min(.5,dt));this.value+=(target-this.value)*(1-Math.exp(-dt*(eligible?1.6:5)));if(Math.abs(target-this.value)<.002)this.value=target;}
 get amount(){return Math.round(this.value*32)/32;}
}
class PixelPose{
 static seated(t,height=75,nearby=0){
  const progress=Math.max(0,Math.min(1,t)),settle=poseEase(progress/.943);
  t=poseEase(progress);
  const unit=height/112,legFit=Math.max(0,Math.min(1,(height-75)/11)),relax=1-legFit,companionLean=Math.max(0,Math.min(1,nearby))*t;
  const hip={x:0,y:-52+(52-25/unit)*settle};
  // As the seat takes the load, each shoe rolls onto its heel and glides
  // forward into the lake plane. It never gets transplanted after contact.
  const knees=[],ankles=[];
  for(let j=0;j<2;j++){
   const side=j?1:-1,x=side*6.5,advance=poseEase((progress-.085-.046*j)/.821);
   const heel=poseEase((progress-.226-.054*j)/.64);
   knees.push({x:x+(.42-.34*side)*advance*relax,y:-21+(-28.125/unit+21)*settle});
   ankles.push({x:x+(.43+.65*side)*advance*relax,
    y:-6-((3.68-.71*side)*relax+legFit*(6.9/unit-6))*heel,z:(9.45-side*1.55)*advance*relax});
  }
  return {hip,knees,ankles,legFit,bend:0,reach:0,lean:.025*legFit*settle+.009*Math.sin(Math.PI*settle)+.185*companionLean*relax,
   torsoScale:1,armRest:settle,seat:t,companionLean,headTilt:0,headShift:0};
 }
 static onBench(plan){
  const t=plan.armRest,flex=Math.sin(Math.PI*t),rest=plan.seat,sideLean=plan.lean;
  const relaxed=t*(1-plan.companionLean);
  const hip={x:0,y:plan.hip.y,z:-9.02*t-4.06*flex};
  const pitch=.225*flex+.085*t+.365*relaxed,bow=.068*flex+.061*t+.179*relaxed;
  const along=(start,len,a)=>({x:0,y:start.y-len*Math.cos(a),z:start.z+len*Math.sin(a)});
  const belt=along(hip,15,pitch-.58*bow);
  const center=along(belt,18,pitch+.48*bow);
  const neck=along(center,6,.61*pitch+bow);
  const head=along(neck,11.72,.147*flex+.069*t+.25*relaxed);
  head.radius=9.28;
  const arms=[],ankles=[],knees=[];
  for(let j=0;j<2;j++){
   const side=j?1:-1,ankle=plan.ankles[j];
   const h=ankle.y-hip.y,dz=hip.z-ankle.z,d=Math.hypot(h,dz);
   const v=(22*22-24*24+d*d)/(2*d),w=Math.sqrt(Math.max(0,22*22-v*v));
   const knee={x:plan.knees[j].x,y:ankle.y-(h*v-dz*w)/d,z:ankle.z+(dz*v+h*w)/d};
   knees.push(knee);ankles.push(ankle);
   const shoulder={x:side*(13.03-.94*t),y:center.y+(.37*t-.46*relaxed)*side,z:center.z+.55*side*relaxed};
   const dx=side*(2.04-.91*t+.94*relaxed+.6*side*relaxed),reach=Math.sqrt(17*17-dx*dx);
   const back=.255*flex+.30*t+.082*side*t;
   const elbow={x:shoulder.x+dx,y:shoulder.y+reach*Math.cos(back),z:shoulder.z+reach*Math.sin(back)};
   const angle=.39*flex+(1.21+.09*side)*t,across=(1.12+(7.2+1.3*side)*rest)/18;
   const forward=Math.sqrt(1-across*across);
   const wrist={x:elbow.x-side*18*across,y:elbow.y+18*forward*Math.cos(angle),z:elbow.z+18*forward*Math.sin(angle)};
   // Turn the forearm inwards as the knee comes up to support the hand.
   const acrossHand=(4.26+.18*side)*t,hand=Math.sqrt(36-acrossHand*acrossHand);
   const handAngle=.34*flex+(.955+.065*side)*t;
   const fingers={x:-side*acrossHand,y:hand*Math.cos(handAngle),z:hand*Math.sin(handAngle)};
   const lap=.53+.265*relaxed+.035*side;
   const target={x:side*(4.2+.77*side),y:hip.y+(knee.y-hip.y)*lap-5.88,z:hip.z+(knee.z-hip.z)*lap};
   const place=poseEase((t-.12)/.88);
   if(place>0)this.supportArm(shoulder,elbow,wrist,fingers,target,side,place);
   const palm={x:wrist.x+fingers.x,y:wrist.y+fingers.y,z:wrist.z+fingers.z};
   arms.push({shoulder,elbow,wrist,palm});
  }
  return {hip,belt,neck,head,arms,ankles,knees,bend:.46*t,pitch,bow,tuck:.38*flex+.166*t+.317*relaxed,
   seat:rest,sideLean,hug:0,rise:0,settle:0};
 }
 // Two fixed lengths, solved about the wrist axis. The elbow points
 // slightly out and back; its pole follows the unloaded arm at first.
 static supportArm(root,elbow,wrist,fingers,lap,side,t){
  const x=wrist.x+(lap.x-fingers.x-wrist.x)*t-root.x;
  const y=wrist.y+(lap.y-fingers.y-wrist.y)*t-root.y;
  const z=wrist.z+(lap.z-fingers.z-wrist.z)*t-root.z;
  const length=Math.hypot(x,y,z),d=Math.min(34.999,length);
  const ux=x/length,uy=y/length,uz=z/length;
  const along=(d*d+17*17-18*18)/(2*d);
  const off=Math.sqrt(Math.max(0,17*17-along*along));
  const dx=(elbow.x-root.x)*(1-t)+(3.9-7.2*(1-t))*side*t;
  const dy=(elbow.y-root.y)*(1-t),dz=(elbow.z-root.z)*(1-t)-10.3*t;
  const dot=dx*ux+dy*uy+dz*uz;
  const vx=dx-ux*dot,vy=dy-uy*dot,vz=dz-uz*dot;
  const k=off/Math.max(1e-9,Math.hypot(vx,vy,vz));
  elbow.x=root.x+along*ux+k*vx;elbow.y=root.y+along*uy+k*vy;elbow.z=root.z+along*uz+k*vz;
  wrist.x=root.x+d*ux;wrist.y=root.y+d*uy;wrist.z=root.z+d*uz;
 }
 static crouch(t,rise=0,settle=0){
  // Sagittal coordinates: +z runs into the lake, +y towards the ground.
  // Move the pelvis, then solve both linked segments on a planted foot.
  const ease=poseEase;t=Math.max(0,Math.min(1,t));rise=ease(rise);
  const a=Math.sqrt(t),mid=4*t*(1-t),load=t*(.66+.34*t);
  const weight=settle*ease((t-.77)/.23);
  const hip={x:0,y:-52+33.78*load,z:-9.27*Math.sqrt(load)-6.9*Math.sin(Math.PI*Math.sqrt(load))+1.55*mid*rise};
  const up=-6-hip.y,d=Math.hypot(up,hip.z);
  const along=(22*22-24*24+d*d)/(2*d),across=Math.sqrt(Math.max(0,22*22-along*along));
  const kz=(hip.z*along+up*across)/d,ky=-6-(up*along-hip.z*across)/d;
  // The chest leads the descent. Rising starts with a subtle forward rock;
  // the hips then lead, followed by shoulders and head.
  const hug=ease((t-.46)/.52),knees=[],ankles=[],arms=[];
  const loadUp=rise*mid*(.48+.82*t);
  const pitch=.87*a+.30*Math.sin(Math.PI*a)+.136*hug+loadUp*.10+weight*.034;
  const bow=.244*mid+.304*t+.07*loadUp+weight*.049;
  const tuck=ease((a-.025)/.75)*.87+.13*hug+.06*loadUp+weight*.046;
  // Rotate the lumbar and upper back successively. The neck starts to
  // bow before the knees reach full flexion, with no lateral turn.
  const belt={x:0,y:hip.y-15*Math.cos(pitch-.58*bow),z:hip.z+15*Math.sin(pitch-.58*bow)};
  const shoulderY=belt.y-18*Math.cos(pitch+.48*bow),shoulderZ=belt.z+18*Math.sin(pitch+.48*bow);
  const neck={x:0,y:shoulderY-6*Math.cos(.61*pitch+bow),z:shoulderZ+6*Math.sin(.61*pitch+bow)};
  // Keep the skull rigid. Rotate the upper neck over the thorax, rather
  // than varying the height of the head with the distance to the belt.
  const look=.61*tuck+.184*mid+.075*weight+.04*loadUp;
  const head={x:0,y:neck.y-11.72*Math.cos(look),z:neck.z+11.72*Math.sin(look),radius:9.28};
  // Arms reach ahead for balance and then curve around the outer knees.
  for(const side of [-1,1]){
   const ankle={x:side*6.5,y:-6,z:0},knee={x:side*6.5,y:ky,z:kz};
   knees.push(knee);ankles.push(ankle);
   const shoulder={x:side*(13.03-1.14*tuck-.43*hug-.15*weight),y:shoulderY+(.38*mid-.73*hug)*side,z:shoulderZ};
   // Extend for balance, then wrap the forearms around the shins. The
   // wrists pass at different heights, without raising or flaring the elbows.
   const close=ease((t-.39+.064*loadUp)/.60);
   const ex=side*(2.04+1.32*mid+.51*side*mid)*(1-close)
          +(side*(17.17+.41*side)-shoulder.x)*close;
   const upper=Math.sqrt(17*17-ex*ex);
   const balance=.316*Math.sin(Math.PI*t)+.038*side*mid;
   const arm=balance*(1-close)+Math.asin(Math.max(-1,Math.min(1,(kz+2.7+.86*side-shoulder.z)/upper)))*close;
   const elbow={x:shoulder.x+ex,y:shoulder.y+upper*Math.cos(arm),z:shoulder.z+upper*Math.sin(arm)};
   const wy=ky+5.16-2.42*side,wz=kz+9.75+1.31*side;
   // Ease into extension before the cuff reaches its travel limit.
   // A hard clamp makes the wrist snap sideways at half depth.
   const d=Math.hypot(wy-elbow.y,wz-elbow.z),limit=17.91;
   const axial=d<limit-3?d:limit-Math.max(0,limit+3-d)**2/12;
   const wind=Math.asin((1.12+1.47*mid)/18),wrap=Math.acos(axial/18);
   const across=wind+(wrap-wind)*close;
   const curl=1.02*ease((a+.049*side*mid)/.82)+.033*side*mid-.065*mid*rise;
   const fore=curl+(Math.atan2(wz-elbow.z,wy-elbow.y)-curl)*close;
   const wrist={x:elbow.x-side*18*Math.sin(across),y:elbow.y+18*Math.cos(across)*Math.cos(fore),
     z:elbow.z+18*Math.cos(across)*Math.sin(fore)};
   const turn=1.76*close,reach=6*Math.sin(turn);
   const palm={x:wrist.x-side*reach*.756,y:wrist.y+6*Math.cos(turn),z:wrist.z-reach*Math.sqrt(1-.756**2)};
   arms.push({shoulder,elbow,wrist,palm});
  }
  return {fold:true,hip,knees,ankles,arms,neck,head,belt,pitch,bow,hug,tuck,settle,bend:t,reach:0,lean:0,seat:0,rise};
 }
 // One step is measured in path units. Phase does not reset on release,
 // reversal, or arrival at the bench. All poses use the same body dimensions.
 static cycle=33.4;
 static walk(w){
  return this.gait((w.stridePhase??w.phase)+(w.swayPhase||0),w.strength,w.heading,w.turn-w.trail,w.angularSpeed,w.turn,w.boots,w.turnFlow,w.balanceState);
 }
 static gait(phase,amount=1,yaw=1,trail=0,rotation=0,speed=yaw,boots=null,flow=0,motion=null){
  const sin=Math.sin,cos=Math.cos,pi=Math.PI,clamp=x=>Math.max(-1,Math.min(1,x));
  const a=Math.max(0,Math.min(1,amount));
  const facing=Math.sign(yaw),drive=Math.abs(speed);
  const carry=clamp(trail)*Math.sin(yaw*pi*.5);
  // Start looking in the new direction while weight is still on
  // the outside leg. Cloth carries the previous angular velocity.
  const spin=clamp(rotation/3.38),swirl=clamp(flow/3.38);
  const edge=poseEase((1-Math.abs(yaw))/.176);
  const leading=motion?.gaze??(spin*(.087+.009*yaw*yaw)*edge);
  const upper=motion?.twist??(.425*leading),weight=motion?.weight||0,flex=motion?.flex||0;
  const leanX=weight*cos(yaw*pi*.5),leanZ=weight*sin(yaw*pi*.5);
  const hairSlip=1.57*swirl*(.64+.36*cos(yaw*pi*.5))*Math.min(1,Math.abs(spin)*1.9+Math.abs(yaw)*2.2);
  const quarter=sin(pi*Math.abs(yaw));
  const pivot=quarter*quarter;
  const soft=boots?.length?((.105+.094*a)*sin(pi*.5*yaw)**2+.24*pivot)*(1-.57*a):0;
  const stride=this.cycle*112/75,stance=.558,beat=2*phase-.46;
  // Pelvis travels over the loaded heel. The other foot can swivel while
  // lifted. Its toe and heel do not trace the same arc as the shoulders.
  const bias=sin(phase-.18),step=sin(.447*phase+.51),breath=sin(.231*phase+.4);
  const shift=.74*bias*a+.31*swirl*pivot;
  const hip={x:shift+leanX,y:-52,z:leanZ},feet=[];
  let minHip=-55;
  for(let i=0;i<2;i++){
   const sign=i?1:-1,q=phase+i*pi,at=q/(2*pi)-Math.floor(q/(2*pi));
   const part=Math.max(0,(at-stance)/(1-stance));
   const release=poseEase((at-.455)/.158)*(1-poseEase((part-.02)/.474));
   const contact=at>.75?poseEase((at-.863)/.137):1-poseEase(at/.102);
   const arc=sin(pi*part)**2,late=poseEase(part-.016*arc);
   // The heel lifts around the planted toe. On the return stroke the
   // first touch travels from heel to sole before the other foot leaves.
   const foot=boots?.[i];
   const angle=foot?.roll??(.204*release-.071*contact)*a;
   const h=foot?.lift??arc*(2.26+1.04*(1-late))*a;
   const lift=h+Math.max(0,angle)*10.84-Math.min(0,angle)*5.36;
   const root={x:sign*6.46+hip.x,y:.26*sign*bias*a,z:hip.z+cos(q-.095)*1.63*a};
   const az=foot?.ankle??(stride*(stance*.5-at+late)*a);
   const ankle={x:sign*(6.5-.28*a)+(foot?.cross||0),y:-6-lift,z:az,roll:angle,swivel:0};
   const limit=ankle.y-Math.sqrt(46**2-(root.z-az)**2)-root.y;
   // Share load across the overlap of the two supported steps. A hard
   // max makes the hip and hair suddenly pop at heel contact.
   const overlap=1.5*a+.72*soft;
   minHip=Math.max(minHip,limit)+(overlap?Math.max(0,overlap-Math.abs(minHip-limit))**2/(4*overlap):0);
   feet.push({root,ankle,angle,lift,above:h,contact:h<.00001,at});
  }
  // Smooth the transfer of support. The minimum comes from both leg
  // lengths. A soft knee carries the load instead of snapping to extension.
  const r=Math.min(1,a/.48),bob=a*r*(2-r);
  // Anticipate double support instead of bouncing when the other knee
  // becomes the limiting leg for just one sample.
  const settle=.35*flex*(1-a);
  const load=-52+settle+(.954+.857*cos(beat-.312)+.058*sin(phase+.67))*bob;
  const gap=load-minHip,blend=1.34*a+soft;
  hip.y=soft+.35*flex-settle+Math.max(load,minHip)+(blend?Math.max(0,blend-Math.abs(gap))**2/(4*blend):0);
  const pitch=(.057+.011*sin(beat-.89)+.010*breath+.006*sin(phase-.57))*a+.018*carry*a+.018*flex;
  // As the body pivots, both arms settle beside the rib cage.
  // Apply the change to joint rotations (including the clavicle), not
  // to projected limb lengths or the scale of the character.
  const oblique=4*Math.abs(yaw)*(1-Math.abs(yaw));
  const arc=oblique*(1.38-.38*oblique);
  const swing=a*(1-.855*arc);
  const bow=.041*a,twist=.079*cos(phase-.26)*swing-.015*swirl*pivot;
  const along=(k,x,r,b)=>({x,y:k.y-r*cos(b),z:k.z+r*sin(b)});
  const belt=along(hip,leanX+shift*.55,15,pitch-.58*bow);
  const center=along(belt,leanX-shift*.35,18,pitch+.48*bow);
  const neck=along(center,leanX-shift*.51,6,pitch*.61+bow);
  const head=along(neck,leanX-shift*.49,11.72,(.043+.014*sin(beat-1.09)-.022*step)*a);
  head.radius=9.28;
  const knees=[],ankles=[],arms=[],legs=[],roots=[];
  for(let i=0;i<2;i++){
   const sign=i?1:-1,q=phase+i*pi;
   const {root,ankle,angle,lift}=feet[i];root.y+=hip.y;
   const az=ankle.z,up=ankle.y-root.y,dz=root.z-az,d=Math.hypot(up,dz);
   const reach=(22*22-24*24+d*d)/(2*d),k=Math.sqrt(Math.max(0,22*22-reach*reach));
   const knee={x:sign*(6.5-.72*a)+hip.x*.38+(boots?.[i]?.cross||0)*.53,y:ankle.y-(up*reach-dz*k)/d,z:az+(dz*reach+up*k)/d};
   roots.push(root);knees.push(knee);ankles.push(ankle);
   const bearing=boots?.[i]?.bearing??yaw;
   // Project the knee toward the moving toe during the change of support.
   const bendPlane=(bearing-yaw)*pi*.34;
   const bowOut=(knee.z-(root.z+az)*.5)*(sin(yaw*pi*.5+bendPlane)-sin(yaw*pi*.5));
   legs.push({hip:root,knee,ankle,lift,roll:angle,bearing,bowOut,above:feet[i].above,contact:feet[i].contact,at:feet[i].at});
   // The upper arm follows the opposite leg. Let a bent elbow and then
   // the hand follow through as weight changes; the two sides differ a little.
   const amplitude=.955+.019*sign+.057*step-.038*breath;
   const trailArm=.055*sin(phase*.37-.71)+.029*sign;
   const easeIn=sign*(1-drive)*a*.31;
   const roll=sign*(.41*bias-.13)*a+.17*sign*swirl*pivot-.24*leanX*sign;
   const shoulder={x:sign*13.03+center.x,y:center.y-roll,z:center.z+sign*twist*13-.65*easeIn};
   // Rotation starts in the shoulder, reaches the sleeve and finally the
   // relaxed fingers. The far cuff comes into view as that foot unloads.
   const reachArm=amplitude*cos(q-.19-trailArm);
   const follow=amplitude*cos(q-.716-trailArm);
   // Let the forearm trail the sleeve on the backswing. As the torso
   // turns a relaxed hand keeps its line slightly longer than the elbow.
   const wind=swirl*sign*(.58*pivot+.21*a+.38*flex);
   const upper=-swing*(.157+.313*reachArm+.011*sin(beat-.67))-.052*easeIn-.041*wind;
   const fore=swing*(.208-.257*follow-.018*sin(beat-.39)+.029*reachArm*reachArm)+.041*easeIn-.054*wind;
   const ex=sign*(2.04+.48*swing*sin(q+.13)-.57*arc);
   const elbow=along(shoulder,shoulder.x+ex,-Math.sqrt(289-ex*ex),-upper);
   const wx=-sign*(1.12+.58*swing*cos(q-.86));
   const wrist=along(elbow,elbow.x+wx,-Math.sqrt(324-wx*wx),-fore);
   const palm=along(wrist,wrist.x,-6,-(.434*fore-.093*swing*cos(q-1.22-trailArm)+.019*a*breath));
   arms.push({shoulder,elbow,wrist,palm});
  }
  return {fold:true,hip,roots,head,neck,belt,knees,ankles,arms,legs,pitch,bow,tuck:.12*a,hug:0,rise:0,settle:0,bend:0,seat:0,
   bank:0,nod:(.042+.014*sin(beat-1.04)-.021*step)*a,
   phase,amount:a,yaw,facing,trail:carry,drive,rotation,
   hairSlip,weight,flex,upperYaw:clamp(yaw+upper),look:clamp(yaw+leading),
   locks:(.54*sin(phase-1.18)-.53*sin(beat-1.36)-.38)*a-1.95*carry*a};
 }
}
// Every patch comes from the original rear-standing sprite. No alternate character atlas.
class PixelRig{
 static embraceJoints(p,amount){
  const a=Math.max(0,Math.min(1,amount)),u=poseEase(a),rest=p.armRest||0,shoulder={x:-15+3*u,y:-27+1.2*rest+(-6-1.2*rest)*u};
  const angle=-rest*.22,elbow0={x:shoulder.x-Math.sin(angle)*17,y:shoulder.y+Math.cos(angle)*17},wrist0={x:elbow0.x-Math.sin(angle-rest)*18,y:elbow0.y+Math.cos(angle-rest)*18};
  // Modest projection shortening lets the arm wrap around her back in depth.
  // Neither limb can exceed its original anatomical length.
  const endElbow={x:-28,y:-28},endWrist={x:-38,y:-16},endUpperLength=Math.hypot(endElbow.x-shoulder.x,endElbow.y-shoulder.y),endLowerLength=Math.hypot(endWrist.x-endElbow.x,endWrist.y-endElbow.y);
  const upperLength=17+(endUpperLength-17)*u,lowerLength=18+(endLowerLength-18)*u,endUpper=Math.atan2(shoulder.x-endElbow.x,endElbow.y-shoulder.y),endLower=Math.atan2(endElbow.x-endWrist.x,endWrist.y-endElbow.y),upper=angle+(endUpper-angle)*u,lower=angle-rest+(endLower-angle+rest)*u;
  const elbow={x:shoulder.x-Math.sin(upper)*upperLength,y:shoulder.y+Math.cos(upper)*upperLength};
  return {shoulder,elbow,wrist:{x:elbow.x-Math.sin(lower)*lowerLength,y:elbow.y+Math.cos(lower)*lowerLength},upperDepth:Math.sqrt(Math.max(0,17*17-upperLength*upperLength)),lowerDepth:Math.sqrt(Math.max(0,18*18-lowerLength*lowerLength))};
 }
 constructor(frame){
  this.frame=frame;this.texture=frame.original||frame;this.density=this.texture.width/112;
  this.parts=SceneSurface.watch(document.createElement('canvas'));this.blend=SceneSurface.watch(document.createElement('canvas'));
  for(const c of [this.parts,this.blend]){
   c.width=112*this.density;c.height=128*this.density;
   // Actor material is sampled in the lake lighting pass. Keeping only
   // these small plates CPU-readable avoids a GPU fence on every frame.
   c.getContext('2d',{willReadFrequently:true}).imageSmoothingEnabled=false;
  }
  this.key='';this.stance=PixelPose.crouch(0);
 }
 patch(g,x,y,w,h,dx,dy,dw=w,dh=h){
  const f=this.texture,k=this.density;g.drawImage(f.image,f.x+k*x,f.y+k*y,w*k,h*k,dx,dy,dw,dh);
 }
 limb(g,x,y,w,h,a,b){const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(length<.1)return;g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(dy,dx)-Math.PI/2);this.patch(g,x,y,w,h,-w/2,-1,w,length+2);g.restore();}
 draw(g,x,y,height,p,image=this.raster(p)){
  const u=height/112;
  g.drawImage(image,x-56*u,y-122*u,112*u,128*u);
 }
 raster(p){
  const k=this.density;
  // Standing at the water and every depth of the squat use the same rig.
  // Keep the native texel grid until the final screen projection. In
  // particular, a stationary heel cannot change its sampling origin.
  const transfer=this.frame.original&&p.seat>0;
  const folded=p.fold||(this.frame.original&&!(p.seat||p.reach||p.bend));
  const amount=Math.max(p.bend||0,p.reach||0,p.seat||0);
  const key=p.yaw!==undefined?'path'+[p.yaw,p.phase,p.amount,p.trail,p.drive||0,p.rotation||0,p.hairSlip||0,p.weight||0,p.flex||0,p.look,p.upperYaw,p.legs[0].bearing,p.legs[1].bearing,p.ankles[0].z,p.ankles[1].z,p.legs[0].above,p.legs[1].above,p.legs[0].roll,p.legs[1].roll,p.ankles[0].x,p.ankles[1].x].map(v=>Math.round(v*10000)).join(':'):transfer?'seat'+[p.seat,p.armRest,p.companionLean,p.ankles[0].y].map(v=>Math.round(v*8192)).join(':'):folded?(amount===0?'lake-neutral':'lake'+Math.round(amount*8192)+':'+Math.round((p.rise||0)*256)+':'+Math.round((p.settle||0)*32)):
   [p.bend,p.reach,p.seat,p.companionLean,p.legFit,p.embrace,p.lean].map(v=>Math.round((v||0)*4096)).join(':');
  if(key!==this.key||this.lastWinter!==this.winter){
   this.lastWinter=this.winter;if(this.cloth)this.cloth.winter=this.winter||0;
   this.key=key;
   const parts=this.parts.getContext('2d'),blend=this.blend.getContext('2d');
   parts.setTransform(k,0,0,k,0,0);blend.setTransform(k,0,0,k,0,0);
   parts.imageSmoothingEnabled=blend.imageSmoothingEnabled=false;
   parts.clearRect(0,0,112,128);
   if(transfer)this.foldDown(parts,PixelPose.onBench(p));
   else if(folded)this.foldDown(parts,p.fold?p:this.stance);
   else{
    const weight=poseEase(amount/.12);
    this.drawParts(parts,56,122,112,p);blend.clearRect(0,0,112,128);
    if(weight<1){
     blend.globalAlpha=1-weight;
     if(this.frame.original)this.foldDown(blend,this.stance);
     else this.patch(blend,0,0,112,128,0,0);
    }
    blend.globalCompositeOperation='lighter';blend.globalAlpha=weight;
    blend.drawImage(this.parts,0,0,112,128);blend.globalAlpha=1;blend.globalCompositeOperation='source-over';
   }
  }
  return transfer||folded?this.parts:this.blend;
 }
 prepareTravel(frame){
  this.prepareCloth(this.parts.getContext('2d'));
  if(this.cloth.profile)return;
  this.cloth.profile=new ProfileCloth(this.cloth,frame.original||frame);
  this.cloth.surface=new GarmentSurface(this.cloth,this.cloth.profile,this.stance);
  this.neutralWinter=-1;
  this.sunShade=new ShoreShadow();
  const g=this.parts.getContext('2d');
  this.cloth.draw(g,PixelPose.gait(Math.PI*.5,.65,.61,.11));
  this.cloth.draw(g,PixelPose.gait(.84,.9,1,.018));
  this.cloth.draw(g,PixelPose.onBench(PixelPose.seated(.57,75)));
  this.key='';
 }
 prepareCloth(g){
  if(!this.cloth){
   this.cloth=new RestCloth(this.texture,g);
   // The neutral frame is shared with the first frame of sitting. Use
   // drawImage for blends because putImageData ignores globalAlpha.
   this.neutral=SceneSurface.watch(document.createElement('canvas'));
   this.neutral.width=224;this.neutral.height=256;
   this.cloth.draw(this.neutral.getContext('2d',{willReadFrequently:true}),this.stance);this.neutralWinter=0;
  }
 }
 foldDown(g,p){
  this.prepareCloth(g);
  if(!p.bend&&!p.seat&&p.yaw===undefined){
   const cold=this.winter||0;
   if(this.neutralWinter!==cold){
    this.cloth.winter=cold;this.cloth.draw(this.neutral.getContext('2d'),this.stance);
    this.neutralWinter=cold;
   }
   g.drawImage(this.neutral,0,0,112,128);return;
  }
  if(this.density===2){this.cloth.draw(g,p);return;}
  if(!this.resample){
   this.resample=SceneSurface.watch(document.createElement('canvas'));
   this.resample.width=224;this.resample.height=256;
  }
  this.cloth.draw(this.resample.getContext('2d',{willReadFrequently:true}),p);
  g.drawImage(this.resample,0,0,112,128);
 }
 drawEmbrace(g,x,y,height,p,front=false){
  if(!front||!(p.embrace>0))return;const j=PixelRig.embraceJoints(p,p.embrace);
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(height/112,height/112);g.imageSmoothingEnabled=false;g.translate(p.hip.x,p.hip.y);g.rotate(p.lean||0);
  // The sleeve crosses her upper back, then the forearm drapes down her
  // outer upper arm. Keeping the whole chain visible explains whose hand it is.
  if(front){this.limb(g,39,43,6,17,j.shoulder,j.elbow);this.limb(g,39,60,6,18,j.elbow,j.wrist);this.patch(g,40,54,5,5,j.elbow.x-2.5,j.elbow.y-2.5);}g.restore();
 }
 drawUpperBody(g,p){
  // Draw hair and jacket in ONE sampling operation. Two touching transformed images
  // produce fractional edge coverage even with nearest-neighbor image sampling.
  // This outer silhouette excludes the independently articulated sleeves; its
  // interior has no clipping edge at the hair/jacket joint.
  g.save();g.beginPath();g.moveTo(-18,-60);g.lineTo(19,-60);g.lineTo(19,-27);
  g.lineTo(13,-27);g.lineTo(13,9);g.lineTo(-12,9);g.lineTo(-12,-27);
  g.lineTo(-18,-27);g.closePath();g.clip();
  this.patch(g,38,10,37,69,-18,-60);g.restore();
 }
 drawParts(g,x,y,height,p){g.save();g.translate(Math.round(x),Math.round(y));g.scale(height/112,height/112);g.imageSmoothingEnabled=false;
  for(let i=0;i<2;i++){const a=p.ankles[i];this.limb(g,43+i*13,79,13,22,{x:(i?6.5:-6.5),y:p.hip.y+9},p.knees[i]);this.limb(g,43+i*13,101,13,15,p.knees[i],a);this.patch(g,43+i*13,116,13,8,a.x-6.5,a.y,13,8);}
  this.patch(g,43,79,26,8,-13,p.hip.y+9,26,8);
  g.save();g.translate(p.hip.x,p.hip.y);g.rotate(p.lean||0);
  for(let i=0;i<2;i++){if(i===0&&p.embrace>0)continue;const side=i?1:-1,shoulder={x:i?16:-15,y:-27+(i?-.4:1.2)*(p.armRest||0)},angle=-side*(p.reach||0)*2.85+side*(p.armRest||0)*.22,elbow={x:shoulder.x-Math.sin(angle)*17,y:shoulder.y+Math.cos(angle)*17},wristAngle=angle-side*(p.reach||0)*.12+side*(p.armRest||0),wrist={x:elbow.x-Math.sin(wristAngle)*18,y:elbow.y+Math.cos(wristAngle)*18};const source=this.frame.armX?.[i]??(i?69:38);this.limb(g,source,43,6,17,shoulder,elbow);this.limb(g,source,60,6,18,elbow,wrist);}
  this.drawUpperBody(g,p);g.restore();g.restore();
 }
}
// Tiny, pose-local depth buffer. The scene is still a Canvas 2D scene.
// Cloth is sampled from the existing standing atlas once, in its native
// texels. A bent thigh can turn through horizontal and cover the shin,
// without ever reducing a whole leg to a vertical strip of pixels.
class RestCloth{
 // Remove the baked-in copper streak at its source, before the same
 // strands are bent by sitting or turning. No screen-space paint over
 // the face, butterfly or other actors. The side atlas faces right.
 static hair(tex,profile){
  for(let y=8;y<(profile?106:66);y++)for(let x=64;x<164;x++){
   const i=(224*y+x)*4;if(!tex[i+3])continue;
   const edge=profile?Math.max(90,114-.37*(y-23)):124;
   const zone=(1-poseEase((x-edge+1)/6))*(1-poseEase((y-37)/26)+(profile?.69*poseEase((y-52)/13)*(1-poseEase((y-97)/7)):0));
   if(!zone)continue;
   const r=tex[i],g=tex[i+1],b=tex[i+2];
   const warm=poseEase((r-b-19)/39);
   const tint=zone*Math.max(warm,poseEase((r-85)/69));
   const value=64+.156*(r-64);
   tex[i]+=(value-r)*tint;
   tex[i+1]+=(value*.695-g)*tint;
   tex[i+2]+=(value*.60-b)*tint;
  }
 }
 constructor(frame,ctx){
  const surface=document.createElement('canvas');surface.width=224;surface.height=256;
  const ref=surface.getContext('2d',{willReadFrequently:true});
  ref.drawImage(frame.image,frame.x,frame.y,frame.width,frame.height,0,0,224,256);
  this.source=ref.getImageData(0,0,224,256).data;
  RestCloth.hair(this.source,false);
  this.material=this.source;this.makeCreases(frame,ref);
  this.image=ctx.createImageData(224,256);this.texels=this.image.data;this.depth=new Float32Array(224*256);
  // Angular samples are shared by all the sleeve, shoe and trouser rings.
  this.ring=Array.from({length:17},(_,i)=>{
   const x=Math.sin(Math.PI*i/8),z=Math.cos(Math.PI*i/8),rim=Math.max(0,-x)**4;
   return {x,z,leg:1-.115*(1-z)+.103*rim,arm:1-.20*(1-Math.max(0,z))+.11*rim};
  });
  this.rowA=Array.from({length:25},()=>new Float64Array(6));
  this.rowB=Array.from({length:25},()=>new Float64Array(6));
 }
 // Derive a cloth-only light map from the creases in the same pair of
 // trousers. Bind it to the leg UVs once. No pose or outline is copied.
 makeCreases(frame,ctx){
  const i=frame.image;
  if(frame.x!==0||frame.y!==0||frame.width!==224||i.width<672)return;
  ctx.clearRect(0,0,224,256);ctx.drawImage(i,448,0,224,256,0,0,224,256);
  const page=ctx.getImageData(0,0,224,256).data;
  const map=new Uint8ClampedArray(this.source);
  const guides=[
   [153,166,98,119],[162,171,100,122],[172,179,102,125],
   [181,185,105,128],[188,190,106,130],[194,194,105,130],
   [200,200,103,127],[207,208,100,124],[217,218,97,119],[228,229,94,115]
  ];
  for(let v=153,k=1;v<=228;v++){
   if(v>guides[k][0])k++;
   const lo=guides[k-1],hi=guides[k],t=(v-lo[0])/(hi[0]-lo[0]);
   const line=lo[1]+(hi[1]-lo[1])*t;
   for(let u=87;u<=136;u++){
    const j=u<112?2:3,a=u-(j===2?99:124);
    const x=lo[j]+(hi[j]-lo[j])*t+a*.69;
    const idx=4*(224*v+u),src=4*(224*Math.round(line)+Math.round(x));
    if(!page[src+3])continue;
    const shade=poseEase((v-153)/29)*poseEase((228-v)/23);
    for(let h=0;h<3;h++)map[idx+h]=this.source[idx+h]+(page[src+h]-this.source[idx+h])*shade*.92;
   }
  }
  this.wrinkle=map;this.cloth=new Uint8ClampedArray(this.source);
  // Extract just the fabric above the thigh crease. Both legs use the
  // same lit linen as the standing atlas; only the local folds change.
  if(i.width<896)return;
  ctx.clearRect(0,0,224,256);ctx.drawImage(i,672,0,224,256,0,0,224,256);
  const joined=ctx.getImageData(0,0,224,256).data;
  this.panel=new Uint8ClampedArray(224*33*4);
  this.panelA=new Uint8ClampedArray(this.panel.length);
  this.panelB=new Uint8ClampedArray(this.panel.length);
  for(let y=0;y<32;y++)for(let x=0;x<64;x++){
   const m=(x-31.5)/31.5,w=Math.abs(m),h=y/31;
   const u=poseEase((h-.32)/.71);
   const row=173+u*18.2+w*w*(3.14-7.92*u)+.85*m;
   const col=105.5+(row-174)*.292-w*(18.9-.72*u)+m*m*m;
   const a=4*(Math.round(149+13*h+w*2)*224+Math.round(111.5+22.9*m));
   const b=4*(Math.round(row)*224+Math.round(col)),o=(y*224+x)*4;
   for(let j=0;j<3;j++){
    this.panelA[o+j]=this.source[a+j];
    this.panelB[o+j]=joined[b+j]*.9+this.source[a+j]*.1;
   }
   this.panel[o+3]=255;
  }
 }
 bendKnees(t){
  if(!this.wrinkle)return;
  const a=this.source,b=this.wrinkle,d=this.cloth,w=poseEase(Math.sqrt(t)*2.42);
  if(this.panel){
   const f=poseEase((t-.18)/.54);
   if(f!==this.priorPanel){
    this.priorPanel=f;
    const out=this.panel,flat=this.panelA,folded=this.panelB;
    for(let y=0;y<32;y++)for(let x=0;x<64;x++){
     const q=4*(y*224+x);
     for(let n=q;n<q+3;n++)out[n]=flat[n]+(folded[n]-flat[n])*f;
    }
   }
  }
  if(w===this.prevWrinkle)return;
  this.prevWrinkle=w;
  for(let y=154;y<228;y++){
   const q=(224*y+87)*4;
   for(let i=q;i<q+200;i+=4){
    if(!a[i+3])continue;
    d[i]=a[i]+(b[i]-a[i])*w;d[i+1]=a[i+1]+(b[i+1]-a[i+1])*w;d[i+2]=a[i+2]+(b[i+2]-a[i+2])*w;
   }
  }
 }
 vertex(a,x,y,z,u,v,light=1){
  if(this.sideLean){
   const dy=y-this.originY;
   y=this.originY+dy*this.cosine+x*this.sine;
   x=x*this.cosine-dy*this.sine;
  }
  const k=460/(460+z);
  a[0]=112+2*x*k;a[1]=244+2*((y+143)*k-143);
  a[2]=this.spine?z-29:z;a[3]=2*u-.5;a[4]=2*v-.5;a[5]=light;
 }
 triangle(a,b,c){
  const vx=b[0]-a[0],vy=b[1]-a[1],wx=c[0]-a[0],wy=c[1]-a[1],det=vx*wy-vy*wx;
  if(Math.abs(det)<.00001)return;
  const x0=Math.ceil(Math.min(a[0],b[0],c[0])-.5),x1=Math.floor(Math.max(a[0],b[0],c[0])-.5);
  const y0=Math.ceil(Math.min(a[1],b[1],c[1])-.5),y1=Math.min(243,Math.floor(Math.max(a[1],b[1],c[1])-.5));
  const panel=this.material===this.panel;
  const s=this.material,z=this.depth,p=this.texels,ix=wy/det,iy=-wx/det,jx=-vy/det,jy=vx/det;
  for(let y=y0;y<=y1;y++){
   const dy=y+.5-a[1],dx=x0+.5-a[0];
   let i=dx*ix+dy*iy,j=dx*jx+dy*jy;
   for(let x=x0,m=y*224+x;x<=x1;x++,m++,i+=ix,j+=jx){
    const h=1-i-j;
    if(i<-.0001||j<-.0001||h<-.0001)continue;
    const d=a[2]*h+b[2]*i+c[2]*j;if(d>=z[m])continue;
    const U=a[3]*h+b[3]*i+c[3]*j,V=a[4]*h+b[4]*i+c[4]*j;
    const X=U|0,Y=V|0,A=(Y*224+X)*4,fadeX=U-X,fadeY=V-Y;
    const tl=(1-fadeX)*(1-fadeY),tr=fadeX*(1-fadeY),bl=(1-fadeX)*fadeY,br=fadeX*fadeY;
    const alpha=s[A+3]*tl+s[A+7]*tr+s[A+899]*bl+s[A+903]*br;
    if(alpha<125)continue;
    // Fabric atlases use binary coverage. Discard the transparent samples
    // from the colour average, independent of illumination and silhouette.
    const illumination=h*a[5]+i*b[5]+j*c[5];
    const light=illumination*(255/alpha),dst=m*4,shadow=(1-illumination)*17;
    const mix=panel&&p[dst+3]===255?this.panelWeight:1;
    p[dst]=(1-mix)*p[dst]+mix*((s[A]*tl+s[A+4]*tr+s[A+896]*bl+s[A+900]*br)*light+shadow);
    p[dst+1]=(1-mix)*p[dst+1]+mix*(s[A+1]*tl+s[A+5]*tr+s[A+897]*bl+s[A+901]*br)*light;
    p[dst+2]=(1-mix)*p[dst+2]+mix*((s[A+2]*tl+s[A+6]*tr+s[A+898]*bl+s[A+902]*br)*light+shadow);
    p[dst+3]=255;z[m]=d;
   }
  }
 }
 row(count,connect){
  const prev=this.rowA,next=this.rowB;
  if(connect)for(let i=0;i<count;i++){
   this.triangle(prev[i],prev[i+1],next[i]);
   this.triangle(next[i],prev[i+1],next[i+1]);
  }
  this.rowA=next;this.rowB=prev;
 }
 tube(from,to,place,rings,side,bend,light=1){
  const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z;
  const len=Math.hypot(dx,dy,dz),yz=Math.hypot(dy,dz),ct=dy/yz,st=dz/yz;
  let row=0;
  for(const [u,rx,rz,v,factor=1,pleat=0]of rings){
   const cx=from.x+dx*u,cy=from.y+dy*u,cz=from.z+dz*u;
   for(let i=0;i<=16;i++){
    const {x:across,z:back,arm}=this.ring[i];
    const fold=pleat*bend*(.44+.56*back)*across*side;
    const depth=rz*back-pleat*bend*.78*(.6+.4*across*side);
    const x=rx*across,y=st*depth-ct*dx*x/len,z=-ct*depth-st*dx*x/len;
    const lighting=arm*factor*light;
    this.vertex(this.rowB[i],cx+x*yz/len,cy+y+ct*fold,cz+z+st*fold,
     this.sleeveTexture?56+side*20+across*7.5:place[0]+across*place[1],v+fold*.32,lighting);
   }
   this.row(16,row++>0);
  }
 }
 trousers(p,side){
  const i=side>0?1:0,H=p.roots?p.roots[i]:p.hip,K=p.knees[i],A=p.ankles[i],t=p.bend;
  const f=Math.atan2(K.z-H.z,K.y-H.y),s=Math.atan2(A.z-K.z,A.y-K.y);
  const flex=Math.sin((f-s)*.5),gather=flex*flex;
  let band=0;
  // A continuous tube through hip, thigh, knee, shin and cuff. Rings below
  // and above the fold are hidden by the nearer surface as the knee bends.
  const section=(y,z,angle,v,r,rz,shade,bias,skew=0)=>{
   const front=Math.sin(angle),down=Math.cos(angle);
   // Keep the grazing samples just inside the outer seam at the hip.
   // The old UV reached the baked hand outline on one side of the atlas.
   const inset=(side>0?.865:.54)*(1-poseEase((v-88)/9));
   // The outer crease bridges the kneecap. Leave some cloth hanging past
   // the joint so the leg does not narrow to a hinge as it folds away.
   const kneeSmooth=poseEase((v-83)/9)*(1-poseEase((v-97)/12))*(p.roots?1:flex*.84);
   for(let j=0;j<=16;j++){
    const {x:n,z:back,leg}=this.ring[j],outer=side*n;
    const pleat=skew*flex*(.32+back*.68)*(p.roots?.45:1);
    const d=(rz+(6.28-rz)*kneeSmooth*.8)*back,along=pleat*(.32+outer)+.34*side*flex*poseEase((v-75)/8)*poseEase((114-v)/7);
    const dx=p.seat?(K.x-6.5*side)*poseEase((v-76)/18)+(A.x-K.x)*poseEase((v-94)/21):0;
    const x=side*(6.47+bias*flex+.51*kneeSmooth)+n*(r+.68*kneeSmooth)+dx+(p.roots?(H.x-side*6.46)*(1-poseEase((v-77)/26)):0);
    const Y=y+front*d+down*along,Z=z-down*d+front*along;
    // A broad shadow between the two folds gives the compressed calf
    // depth. Drift it towards the ankle as the hip approaches the heels.
    const lower=poseEase((v-93)/5)*poseEase((115-v)/7);
    const pocket=poseEase((t-.38)/.35)*lower*(.06+.13*(1-Math.max(0,outer)));
    const tangent=n;
    const fall=poseEase((v-108)/5.9);
    const cuffLight=1+.055*fall-.135*fall*poseEase((v-112.4)/2.6);
    const light=leg*cuffLight*(shade+.047*kneeSmooth)*(1-pocket);
    this.vertex(this.rowB[j],x,Y,Z,56+side*6.37+tangent*5.75-side*inset*poseEase((side*tangent-.63)/.34),v+along*.39,light);
   }
   this.row(16,band++>0);
  };
  const thigh=(q,v,r,w,l,dx,fold,theta=f)=>section(H.y+q*(K.y-H.y),H.z+q*(K.z-H.z),theta,v,r,w,l,dx,fold);
  const calf=(q,v,r,w,l,dx,fold,theta=s)=>section(K.y+q*(A.y-K.y),K.z+q*(A.z-K.z),theta,v,r,w,l,dx,fold);
  const stack=poseEase((t-.20)/.47);
  thigh(-.24,76,.25,.35,.72,.15,0);
  thigh(-.19,76.6,4.9,4.4,.80,.33,0);
  thigh(-.123,77,6.18,6.25,.92,.43,0);
  thigh(-.04,77.3,6.45+.7*flex,7.1,.97,.5,0);
  thigh(.11,77.6,6.43+.79*flex,6.8,.995,.58,.25);
  thigh(.25,78.3,6.38+.77*flex,6.37,1-.141*flex,.62,-.62);
  thigh(.4,81,6.46+.64*flex,6.24,1-.094*flex,.56,.95);
  thigh(.58,84.4,6.33+.09*flex,6.4,1-.15*flex,.02,.84);
  thigh(.67,86,6.51-.21*flex,5.88,1-.17*flex,-.23,-.86);
  thigh(.735,87.5,6.49-.41*flex,6.46,1-.06*flex,-.29,-1.46);
  thigh(.79,88.92,6.35-.83*flex,5.35,1-.25*flex,-.56,-1.97);
  thigh(.862,90.5,6.32-.72*flex,6.29,.99-.18*flex,-.72,-1.34,f*.89+s*.11);
  thigh(.936,92.4,6.31-.92*flex,5.42,1-.208*flex,-.83,-1.76,f*.75+s*.25);
  section(K.y,K.z,(f+s)*.5,94,6.32-1.15*flex,5.46,1-.175*flex,-.84,-2.37);
  calf(.06,95.5,6.32-1.03*flex,5.57,.99-.11*flex,-.83,-2.47,f*.25+s*.75);
  calf(.14,97,6.48-.74*flex,6.78,1+.02*flex-.32*stack,-.69,-2.55,f*.11+s*.89);
  calf(.23,99,6.45-.55*flex,5.67,1-.17*flex-.12*stack,-.54,-1.57);
  calf(.32,101,6.59-.6*flex,6.52,1+.03*flex-.32*stack,-.21,-.82);
  calf(.48,104.2,6.7-1.13*flex,6.07,.99-.24*stack,-.34,1.24);
  calf(.62,107,6.77-.72*flex,6.23,.99-.14*gather,-.02,1.37);
  calf(.74,108.9,6.81-.61*flex,6.37,1+.044*flex-.16*gather,.18,1.85);
  calf(.805,110,6.65-.71*t,5.66,.99-.17*flex,.11,1.59);
  calf(.88,111.5,6.47-.51*t,5.88,1+.021*flex,.16,.63,s*.78);
  calf(.94,113,6.27-.66*t,5.2,.96-.08*gather,0,.64,s*.42);
  calf(.98,114.2,6.03-.55*t,4.7,.94-.13*gather,0,.24,0);
  calf(1,115,5.71-.59*t,4.3,.93-.19*gather,0,0,0);
 }
 hips(p){
  const a=p.hip,b=p.bend,f=poseEase((b-.18)/.63),width=12.33+2.46*f;
  const drop=3.04+3.34*f,offset=.41*b;
  this.panelWeight=poseEase((b-.37)/.34);
  if(this.panel)this.material=this.panel;
  for(let r=0;r<=8;r++){
   const h=r/8;
   for(let i=0;i<=24;i++){
    const m=(i-12)/12,w=Math.abs(m),w2=w*w,c=Math.sqrt(1-.84*w2);
    const drape=.5*Math.sin(3*h)*b;
    const x=a.x+(width+drape-.94*h**3)*m;
    const y=a.y-6+(drop+6)*h-(2.96+1.51*f)*w2*w2*h*h-(.9-.08*f)*Math.exp(-w2*39)*h*h+offset*m;
    const z=a.z-c*(8+1.18*Math.sin(Math.PI*h))+.91*h**4;
    const v=78.43+6.4*h+1.17*w2+(2.21*b-.2)*Math.sin(w*7-h*2);
    const under=poseEase((h-.49)/.5)*poseEase((b-.12)/.45);
    const light=.95+.055*Math.sin(Math.PI*h)-(.032+.206*f)*h**4-.127*w2+.088*(m<0?w**5:0)
     +under*(.043*Math.sin(w*8+h*4)-.054+.19*Math.exp(-w2*80));
    if(this.panel)this.vertex(this.rowB[i],x,y,z,16+15.46*m,.49+15*h,light+.114*f*h*h);
    else this.vertex(this.rowB[i],x,y,z,56+(10.95-1.13*f)*m+f*(.34-h*.29),v,light);
   }
   this.row(24,r>0);
  }
 }
 sleeve(p,side){
  const i=side>0?1:0,{shoulder,elbow,wrist}=p.arms[i],b=p.bend,hug=p.hug;
  const place=side>0?[70.15,2.41]:[41.85,2.41];
  if(this.sleeveTexture)this.material=this.sleeveTexture;
  const hand=p.arms[i].palm;
  this.tube(wrist,hand,side>0?[70.2,2]:[41.65,2],[
   [-.26,2.35,2,70.1],[.31,2.65,2.14,72.6],[.86,1.83,1.5,76.1],[1.06,.1,.1,77.3]
  ],side,b);
  this.tube(elbow,wrist,place,[
   [-.11,2.7,3,52],[-.04,3.66,3.52,53],[.19,4.12,4.31,56],[.36,4.15,4.29,59,.98,.68],[.58,4.01,4.32,61,1.01,.54],
   [.74,3.86,4.07,63.5,.98],[.83,3.81,3.91,65,1.06],[.87,3.18,3.25,66,.93],
   [.99,2.8,3.2,69.9,.96],[1.02,2.6,2.7,70.5,.87]
  ],side,b,.99-.052*hug);
  this.tube(shoulder,elbow,side>0?[69,2.75]:[43,2.75],[
   [-.28,.22,.4,33.5],[-.18,2.85,2.79,34.5],[-.06,3.67,3.82,35.9],
   [.24,3.88+.21*b,4.06,39.6,.98],[.54,4.04+.18*b,4.22,45.3,1.01],
   [.72,4.02+.17*b,4.17,49.5,1,.87],[.81,3.93+.13*b,3.86,50.8,1-.11*hug,1.31],
   [.89,4.11+.39*hug,4.16,52.1,1+.074*hug,-.55],[.988,4.21+.26*hug,4.36,53.4,1,-.6],[1.069,3.89,4.02,54,.88,-.26],
   [1.125,3.73,3.88,54.8,.99,-.18],[1.193,2.96,2.87,55,.93],[1.246,1.9,2.16,56,.83],[1.258,.19,.19,56,.79]
  ],side,b);
 }
 back(p){
  const t=p.bend,mid=4*t*(1-t),h=p.hip,b=p.hug,tuck=p.tuck;
  const view=(point,offset=0)=>(point.y+143)*460/(460+point.z+offset)-143;
  const r=p.head.radius*460/(460+p.head.z);
  const top=view(p.head)-r;
  const clavicle={y:(p.arms[0].shoulder.y+p.arms[1].shoulder.y)*.5,z:(p.arms[0].shoulder.z+p.arms[1].shoulder.z)*.5};
  const hinged=Math.sin(p.pitch);
  // Distinct landmarks matter in a rear view. The ribbed hem rides on the
  // pelvis, the hood follows the shoulder girdle. A raised belt compresses
  // the back panel without squashing the skull or shortening the sleeves.
  const hem=view(h,-8)+2.31-.88*mid-2.56*t;
  const headEnd=top+(1.47+.11*tuck)*r;
  const shoulderLine=Math.max(headEnd+3.82,view(clavicle,-6)-4.86-.42*mid);
  const collarTop=shoulderLine-2.84;
  const lumbar=view(p.belt,-8.45)-1.77*hinged-1.14*mid+.62*t;
  const rib=hem-4.41+.44*hinged;
  const nape=shoulderLine+(lumbar-shoulderLine)*.34;
  const rows=[
   [9,13,top-1,p.head.z-1],[17,13,top+(.76+.084*tuck)*r,p.head.z-5],
   [25,13,headEnd,p.head.z-7],[31,14,collarTop,p.neck.z-6],
   [34,16,shoulderLine,clavicle.z-6],
   [37,16.12,shoulderLine*.625+nape*.375,clavicle.z-8],
   [41,14.59,nape,clavicle.z*.76+p.belt.z*.24-8],
   [46,12.39,nape*.61+lumbar*.39,clavicle.z*.48+p.belt.z*.52-8],
   [52,12.23,nape*.18+lumbar*.82,clavicle.z*.17+p.belt.z*.83-8.45],
   [55,12.54,lumbar,p.belt.z-8.45],
   [61,12.88,lumbar*.58+rib*.42,p.belt.z*.57+h.z*.43-8.23],
   [65,13.44,lumbar*.24+rib*.76,p.belt.z*.29+h.z*.71-8.83],
   [68,13.36,rib,h.z-8.93],
   [71,13.24,hem-1.46,h.z-8.55],[72.45,13.01,hem,h.z-8]
  ];
  let band=0;
  for(const [v,radius,at,z]of rows){
   const jacket=poseEase((v-34)/27),crown=1-poseEase((v-22)/9);
   const collar=poseEase((v-24)/11)*(1-poseEase((v-39)/13));
   const arch=poseEase((v-29)/16)*(1-poseEase((v-52)/20));
   const drape=.086*tuck*arch+.096*t*jacket+.054*mid*jacket;
   for(let i=0;i<=20;i++){
    const m=(i-10)/10,w=Math.abs(m),cx=radius*m;
    const hair=1-poseEase((Math.abs(cx)-6.2)/2.9);
    const drift=(.4*mid-.44*t)-.83*(mid+.61*b)*Math.sin(v/10)
        +p.rise*.83*mid*Math.sin((v-35)*.096);
    const along=poseEase((v-20)/52),side=p.upperYaw||0;
    const offset=(p.head.z*(1-along)+p.hip.z*along)*side+(p.head.x*(1-along)+p.hip.x*along);
    const nod=(p.nod||0)*side*(1-poseEase((v-23)/15));
    const X=offset+(p.bank||0)*(1-along)+nod*(26-v)+cx*(1+drape-.038*collar*tuck+.025*crown*t-.013*crown*mid)+drift*(1-jacket)*tuck;
    const ridge=(1.11-2.07*Math.sin(3.01*w))*collar*tuck;
    const creases=(.96*Math.sin(7.2*m+.6)-.11)*t*jacket;
    const looseHem=(.38-.78*w*w+.115*Math.sin(m*8+.71))*poseEase((v-51)/18);
    const cy=at+cx*(nod+(p.bank||0)*.018*(1-along))+ridge+(2.46*w*w-.74)*arch*tuck+(1.13-2.59*w*w)*jacket*t
        +looseHem+creases*.41+hair*arch*(.66+.38*mid)*tuck;
    const Z=z+(3.5-1.15*crown)*m*m;
    const Y=(cy+143)*(460+Z)/460-143;
    const dome=poseEase((v-9)/7)*(1-poseEase((v-17)/14));
    const light=1+jacket*t*(.015-.20*w*w)+collar*tuck*(.123*w-.024)
     +arch*tuck*(.083-.167*w**4)-(v>71?.24:0)
     +tuck*hair*(.165*dome-.124*collar-.085*arch)
     +jacket*tuck*(1-hair)*.079*Math.sin(.93*v+4.73*w+m*.75);
    this.vertex(this.rowB[i],X,Y,Z,56+cx,v,light);
    // Loose lower hem rests over the waistband, even in side view.
   }
   this.row(20,band++>0);
  }
 }
 shoes(p,side){
  const j=side===1?1:0,A=p.ankles[j],shade=.97-.03*p.bend;
  const swipe=A.swivel||0,sw=Math.sin(swipe),cw=Math.cos(swipe);
  const beta=A.roll||-(p.seat||0)*(.113+side*.045),ca=Math.cos(beta),sa=Math.sin(beta);
  this.material=this.source;
  let band=0;
  for(const [v,rx,tail,toe,value]of [[-8.6,5.4,4,3,.86],[-6.2,5.62,4.1,4,.9],[-4.5,5.76,4.2,5.2,.91],
   [-3.5,5.95,4.26,10.8,1],[-2.91,6.1,4.38,13,1.17],[-1.6,5.91,4.34,14,.98],[-.2,5.92,4.26,14.45,.94],
   [1.6,5.99,4.26,14.7,.99],[3.22,5.85,4.2,14.55,1.05],[4.16,5.68,4.16,14.4,.99],[4.72,5.62,4.03,14.28,.79],[5.34,5.46,3.9,13.71,.83],[5.83,5.14,3.8,13.1,.68]]){
   for(let i=0;i<=16;i++){
    const {x:n,z:b}=this.ring[i],d=.5*(tail+toe),z=d*(1-b)-tail;
    const vx=n*rx;
    const y=A.y+v*ca+sa*z,forward=ca*z-sa*v;
    const X=A.x+vx*cw+forward*sw,Z=A.z+forward*cw-vx*sw;
    const u=(side<0?49.6:62.45)+n*5.72;
    // The cuff throws a soft shadow onto the back of the slipper. Its
    // rounded heel and the line of the sole remain distinct below the rail.
    const cuff=poseEase((v+2)/2.2)*(1-poseEase((v-.68)/1.58));
    const welt=poseEase((v-4.06)/.63);
    const nap=poseEase((v-.68)/1.1)*(1-poseEase((v-3.18)/.94));
    const edge=1-.19*cuff-.075*welt+nap*(.075+.031*Math.cos(i*2+.38*side)-.083*n*n);
    this.vertex(this.rowB[i],X,y,Z,u,Math.min(120.66,116+v),value*shade*edge);
   }
   this.row(16,band++>0);
  }
 }
 draw(g,p){
  this.texels.fill(0);this.depth.fill(1e4);this.spine=false;
  if(p.yaw!==undefined&&this.surface)this.surface.draw(p);
  else{
   const mid=Math.round(112+p.ankles[0].x+p.ankles[1].x);
   for(let y=Math.round(244+2*p.hip.y);y<244+2*p.ankles[0].y-11*(p.seat||0);y++)for(let x=mid-2;x<mid+2;x++){
    const o=4*(y*224+x);this.texels[o]=135;this.texels[o+1]=94;this.texels[o+2]=78;this.texels[o+3]=255;
   }
   this.bendKnees(p.bend);this.material=this.cloth||this.source;
   this.trousers(p,-1);this.trousers(p,1);
   this.material=this.source;this.hips(p);this.material=this.source;
   this.shoes(p,-1);this.shoes(p,1);this.sideLean=p.sideLean;
   if(this.sideLean){this.originY=p.hip.y;this.sine=Math.sin(this.sideLean);this.cosine=Math.cos(this.sideLean);}
   this.sleeve(p,-1);this.sleeve(p,1);
   this.spine=true;this.material=this.source;
   this.back(p);this.sideLean=0;
  }
  // The same light reaches every pose. Warm lake bounce on upper contours,
  // reflected snow at ground level. Work on occupied pixels of a cached pose.
  const out=this.texels,cold=this.winter||0;
  // Cache exact channel rounding for interior texels. Contour lighting
  // still depends on the silhouette and is evaluated per pixel.
  if(this.litWinter!==cold){
   const lut=this.lit||(this.lit=new Uint8ClampedArray(80*768));
   for(let y=0,i=0;y<80;y++){
    const g=y/79,b=cold*g,s=.976-.062*g;
    for(let x=0;x<256;x++,i++){
     lut[i]=x*(s-.022-.041*cold)+8+5*b;
     lut[i+256]=x*(s-.066)+4+8*b+5*cold;
     lut[i+512]=x*(s-.052)+8+12*b+12*cold;
    }
    i+=512;
   }
   this.litWinter=cold;
  }
  const lut=this.lit;
  let crown=245;
  for(let j=15;j<=244;j++){
   const row=Math.max(0,j-165),base=row*768,ground=row/79,bounce=cold*ground;
   for(let n=(224*j+46)*4,end=n+132*4;n<end;n+=4){
    if(!out[n+3]){
     // Fill a one-pixel sampling gap only when the same silhouette
     // surrounds it on all four sides. Keep all open outlines intact.
     if(!(p.facing&&out[n-1]&&out[n+7]&&out[n-893]&&out[n+899]))continue;
     for(let k=0;k<3;k++)out[n+k]=(out[n+k-4]+out[n+k+4]+out[n+k-896]+out[n+k+896])*.25;
     out[n+3]=255;
    }
    if(j<crown)crown=j;
    const edge=!out[n-893]||!out[n-1];
    if(!edge){
     out[n]=lut[base+out[n]];out[n+1]=lut[base+256+out[n+1]];out[n+2]=lut[base+512+out[n+2]];
     continue;
    }
    const rim=edge?.115*poseEase((out[n]-105)/65)*(1-.69*cold)*poseEase((j-crown-41)/19):0;
    const shade=.976-.062*ground-.029*edge;
    out[n]=out[n]*(shade-.022-.041*cold-rim)+238*rim+8+5*bounce;
    out[n+1]=out[n+1]*(shade-.066-rim)+138*rim+4+8*bounce+5*cold;
    out[n+2]=out[n+2]*(shade-.052-rim)+86*rim+8+12*bounce+12*cold;
   }
  }
  
  g.putImageData(this.image,0,0,34,10,156,239);
 }
}
// One standing profile supplies the entire walking figure. The original
// outline, face, curls on the slippers and sleeve cuffs stay in the same
// pixel grid. Only the positions of joints, hems and locks change with load.
class ProfileCloth{
 constructor(rig,frame){
  this.rig=rig;
  const sheet=document.createElement('canvas');sheet.width=224;sheet.height=256;
  const c=sheet.getContext('2d',{willReadFrequently:true});
  c.drawImage(frame.image,frame.x,frame.y,frame.width,frame.height,0,0,224,256);
  const tex=c.getImageData(0,0,224,256).data;
  RestCloth.hair(tex,true);
  this.side=tex;
  this.backing=new Uint8ClampedArray(tex);
  this.leg=new Uint8ClampedArray(tex);
  // Reconstruct only the material normally hidden by the hanging arm.
  // The uninterrupted zipper, waistband, face and hair remain original.
  const pink=[233,182,166],crease=[148,91,79],rose=[190,136,119];
  for(let y=65;y<143;y++){
   const belt=poseEase((y-132)/3),under=poseEase((y-139)/2);
   const side=poseEase((y-100)/5),pocket=poseEase((y-98)/8)*poseEase((133-y)/7);
   for(let x=91;x<125;x++){
    const at=(x+224*y)*4;
    // Remove the sleeve imprint right from the shoulder cap. Keep
    // the upper line of the hood, and shade the material under it.
    const crest=67+.033*(x-106)*(x-106);
    const fade=poseEase((x-91)/6)*poseEase((125-x)/6)*poseEase((y-crest)/6);
    if(!fade||!tex[at+3])continue;
    const phi=(x+y*.068)*.29;
    const fold=.9+.058*Math.cos(phi)+.024*Math.sin(phi*.61+y*.19)+
     .027*Math.sin((x+y*.24)*1.13)*side+.09*Math.cos(y*.83+x*.16)*poseEase((y-117)/9);
    const slit=x-118-(111-y)*.56;
    const seam=pocket*(.48*Math.exp(-slit*slit*.44)-.2*Math.exp(-((slit-2)**2)*.7));
    const rib=.1*(1-Math.cos(y*1.3))+.032*Math.cos(x*2.12)+.57*under;
    for(let n=0;n<3;n++){
     const tint=pink[n]*fold+seam*(crease[n]-pink[n]);
     const hem=rose[n]+(pink[n]-rose[n])*.5-rib*(pink[n]-crease[n]);
     const color=tint+(hem-tint)*belt;
     this.backing[at+n]=tex[at+n]+(color-tex[at+n])*fade;
    }
   }
  }
  // The pants and the shoe share a single surface from hip to sole.
  // The standing hand covers a small part of the upper trouser panel.
  for(let y=128;y<164;y++)for(let x=87;x<126;x++){
   const u=Math.max(93,Math.min(121,x)),v=Math.round(161+Math.max(0,163-y)*.37);
   const src=(v*224+u)*4,at=(y*224+x)*4;
   const w=poseEase((164-y)/8),shade=.94+.06*poseEase((y-143)/16);
   for(let n=0;n<4;n++)this.leg[at+n]=w*tex[src+n]*(n<3?shade:1)+(1-w)*tex[at+n];
  }
  // At the cuff the sleeve and the fingers share the original shading.
  // Extend the jacket colour under the ribbing, leaving only a thin seam.
  for(let y=137;y<155;y++)for(let x=104;x<=118;x++){
   const i=4*(224*y+x);if(!tex[i+3])continue;
   const crease=poseEase((y-137)/3)*(1-poseEase((y-141)/3));
   const rim=Math.max(0,1-Math.abs((y-148)/6))*poseEase((x-108)/7);
   const edge=1-poseEase((tex[i]-87)/82);
   tex[i]+=(182-tex[i])*(.19*crease+.33*edge)+3*rim;
   tex[i+1]+=(114-tex[i+1])*(.18*crease+.27*edge)+3*rim;
   tex[i+2]+=(102-tex[i+2])*(.24*crease+.27*edge)+4*rim;
  }
  this.pixels=new Uint32Array(rig.texels.buffer);
 }
 // The textile runs continuously around each joint. No rectangle is
 // pasted at an elbow, the shin or a foot. Perspective is shared by the
 // two sides and a left step is an exact reflection of a right step.
 strip(connect,depth,l,r,y,mx,my,x0,y0,x1,y1,shade=1,round=.08,arc=0){
  const rig=this.rig;
  for(let i=0;i<=12;i++){
   const t=i/12,b=rig.rowB[i],f=t*2-1;
   b[0]=x0+(x1-x0)*t;b[1]=y0+(y1-y0)*t+arc*(1-f*f);b[2]=depth;
   b[3]=l+(r-l)*t-.5;b[4]=y-.5;
   b[5]=shade*(1-round*f**4+.012*Math.sin(mx*t+my));
  }
  rig.row(12,connect);
 }
 limb(joints,u,y,l,r,depth,shade,first,round=.105,scale=1){
  let k=1;while(k<joints.length-1&&y>joints[k][0])k++;
  const a=joints[k-1],b=joints[k];
  const f=(y-a[0])/(b[0]-a[0]);
  const x=112+2*(a[1]+(b[1]-a[1])*f),v=244+2*(a[2]+(b[2]-a[2])*f);
  const theta=a[3]+(b[3]-a[3])*poseEase(f);
  const cs=Math.cos(theta)*scale,sn=Math.sin(theta)*scale;
  this.strip(!first,depth,l,r,y,6.28,y*.01,x+(l-u)*cs,v+(l-u)*sn,x+(r-u)*cs,v+(r-u)*sn,shade,round);
 }
 trousers(leg,near){
  this.rig.material=this.leg;
  const {hip:h,knee:k,ankle:a,roll}=leg;
  const upper=-Math.atan2(k.z-h.z,k.y-h.y),lower=-Math.atan2(a.z-k.z,a.y-k.y);
  const load=Math.min(1,Math.abs(upper-lower)*1.53);
  const mix=(y,t,angle)=>[y,k.z+(a.z-k.z)*t,k.y+(a.y-k.y)*t,angle];
  const joints=[[140,h.z,h.y,upper*.42],
   [169,h.z+(k.z-h.z)*.6,h.y+(k.y-h.y)*.6,upper],
   [188,k.z,k.y,.54*lower+.46*upper],mix(201,.295,lower),
   mix(212,.545,lower*.91),[224,a.z+4*Math.sin(roll),a.y-4*Math.cos(roll),roll],
   [232,a.z,a.y,roll],[245,a.z-6.5*Math.sin(roll),a.y+6.5*Math.cos(roll),roll]];
  for(const v of [130,139,148,158,170,178,183,187,190,195,201,208,212,216,219,222,224,227,231,236,241,245]){
   const foot=poseEase((v-213)/13),legWidth=.967-.105*foot;
   const left=90.6+2.22*poseEase((v-133)/58)*(1-poseEase((v-185)/40))-5.3*foot;
   const right=123.1-1.92*poseEase((v-132)/29)+15*foot;
   const crease=(1-.066*load*poseEase((v-177)/9)*(1-poseEase((v-188)/7)));
   const light=(near?.998:.862)*(1-.086*(1-poseEase((v-142)/10)))*crease;
   this.limb(joints,106.4,v,left,right,near?4:7,light,v===130,.115-.07*foot,legWidth);
  }
 }
 arm(arm,near){
  const {shoulder:s,elbow:e,wrist:w,palm:h}=arm;
  const upper=-Math.atan2(e.z-s.z,e.y-s.y),fore=-Math.atan2(w.z-e.z,w.y-e.y),
   hand=-Math.atan2(h.z-w.z,h.y-w.y);
  const joints=[[74,s.z,s.y,upper],[93,(s.z+e.z)*.5,(s.y+e.y)*.5,upper],
   [108,e.z,e.y,.5*(upper+fore)],[124,(e.z+w.z)*.5,(e.y+w.y)*.5,fore],
   [142,w.z,w.y,.5*(fore+hand)],[155,h.z,h.y,hand]];
  this.rig.material=this.side;
  for(const [v,x,l,r,light]of ProfileCloth.sleeve)
   this.limb(joints,x,v,l,r,near?-6:6,light*(near?1:.87),v===69,.071,.982-.064*poseEase((v-82)/52)-.13*poseEase((v-141)/12));
 }
 static sleeve=[
  [69,106,105,107,.99],[70,106,102,110,1.01],[73,106.4,99.5,114.25,1.012],[77,106.4,97,115.69,1],
  [83,106,96.6,115.9,1],[87,106.15,95.93,116.28,1],[98,106.9,96.63,117.15,.99],
  [106,107.2,96.8,117.93,.99],[112,107.5,96.91,118.51,.991],[117,107.5,96.53,118.48,.969],
  [122,108.1,97.66,118.84,.992],[126,109,98,119.73,1.006],[129,109,98.52,119.74,.992],
  [133,110.4,100.27,118.96,.997],[135,111,103.49,118.2,.984],[140,111.4,104.5,118.25,1],
  [142,111.5,105.12,118,.965],[146,111.7,105.65,117.66,1],[151,112.8,107.1,117.3,.99],
  [154,113.9,109.9,117.2,.94],[155.5,114.4,112.7,116,.88],[156.25,114.5,114,115,.88]];
 upper(p){
  this.rig.material=this.backing;
  const lift=2*(p.hip.y+52),ahead=p.pitch,tilt=p.nod,locks=p.locks;
  for(const y of [16,21,28,37,45,52,58,63,69,74,80,87,95,101,106,116,128,135,139,141.6]){
   const amount=poseEase((y-42)/55),tail=poseEase((y-55)/42);
   const hem=poseEase((y-95)/43),taper=poseEase((y-68)/55);
   const lead=ahead*Math.min(76,141-y)+tilt*Math.max(0,55-y)-.8;
   const z=p.hip.z*2+lead;
   const v=lift+y+.56*taper;
   for(let i=0;i<=20;i++){
    const src=75+i*3.05,f=src-107,bend=1-poseEase((src-87)/8);
    const side=tail*bend*locks*1.82;
    const b=this.rig.rowB[i];
    b[0]=112+f+z+side+.29*hem*Math.sin(p.phase-.83)*p.amount;
    b[1]=v+f*(tilt*(1-amount)+ahead*amount*(1-hem))+.42*hem*Math.sin(p.phase+.46)*p.amount;
    b[2]=0;b[3]=src-.5;b[4]=y-.5;
    b[5]=1-.031*bend*tail;
   }
   this.rig.row(20,y!==16);
  }
 }
 softenEdges(yaw){
  const contactShade=poseEase(Math.abs(yaw)/.38);
  // A narrow contact shadow where fabric touches fabric. Mix on the
  // actual shared edge, never beyond the coat or inside the silhouette.
  const depth=this.rig.depth,d=this.rig.texels;
  for(let y=66;y<168;y++)for(let i=224*y+68,end=i+92;i<end;i++){
   if(depth[i]>-5)continue;
   if(depth[i-1]>-5||depth[i+1]>-5){
    const dir=depth[i+1]<-5?-1:1;
    for(let j=1;j<=4;j++){
     const k=i+dir*j;if(depth[k]<-5||depth[k]>7)break;
     const shadow=contactShade*(dir>0?.138:.087)*poseEase((y-66)/20)*(1-poseEase((y-148)/16))*(1-j*.219);
     const m=k*4;
     d[m]+=(81-d[m])*shadow;d[m+1]+=(39-d[m+1])*shadow;d[m+2]+=(47-d[m+2])*shadow;
     if(j===1&&y<83&&contactShade){
      for(let channel=0;channel<3;channel++)d[i*4+channel]+=(d[m+channel]-d[i*4+channel])*.35*contactShade;
     }
    }
   }
  }
 }
}

// A cross section at each height surrounds the same rig as it turns.
// Each section has a back and a side radius. Projecting its visible arc
// reveals the cheek past the hair, the front of the sleeve and the toe.
// Only the two original views supply fabric, never a sequence of pictures.
class GarmentSurface {
 constructor(rig,profile,rest){
  this.rig=rig;
  this.contacts=[{x:0},{x:0}];
  this.coatEdges=new Int16Array(512);
  this.body32=new Uint32Array(rig.texels.buffer);
  this.boot32=new Uint32Array(224*244);
  this.bootBytes=new Uint8ClampedArray(this.boot32.buffer);
  this.edges=new Int16Array(224);
  this.rollBase=Float32Array.from({length:244},(_,y)=>poseEase((y-201)/26));
  const side=PixelPose.gait(0,0,1),data=rig.texels;
  rig.sideLean=0;rig.spine=false;
  const layer=fn=>{
   data.fill(0);rig.depth.fill(1e4);rig.material=rig.source;rig.spine=false;
   fn();
   const row=new Array(256);
   let top=256,end=0;
   for(let y=9;y<246;y++){
    const a=y*224*4;let l=45,r=178;
    while(l<=r&&!data[a+l*4+3])l++;
    if(l>r)continue;
    while(!data[a+r*4+3])r--;
    top=Math.min(top,y);end=y;
    row[y]={l,r,c:(l+r+1)/2-112,w:(r+1-l)/2};
   }
   return {pix:new Uint8ClampedArray(data),row,top,end};
  };
  const back=layer(()=>{rig.spine=true;rig.back(rest);});
  const torso=layer(()=>profile.upper(side));
  this.coat={back,side:torso};
  this.pants=[];this.sleeves=[];
  rig.sleeveTexture=new Uint8ClampedArray(rig.source.length);
  for(const j of [0,1]){
   const sign=j?1:-1;
   const leg=layer(()=>{
    rig.bendKnees(0);rig.material=rig.cloth||rig.source;
    rig.trousers(rest,sign);
    rig.material=rig.source;rig.hips(rest);
    rig.material=rig.source;rig.shoes(rest,sign);
    for(let y=90;y<=244;y++){
     const k=(y*224+112)*4;
     data.fill(0,k+(j?-272:0),k+(j?0:272));
    }
   });
   const pant=layer(()=>profile.trousers(side.legs[j],true));
   this.pants.push({back:leg,side:pant});
   this.sleeveBack(rig.source,sign,rig.sleeveTexture);
   const arm=layer(()=>rig.sleeve(rest,sign));
   const sleeve=layer(()=>profile.arm(side.arms[j],true));
   this.sleeves.push({back:arm,side:sleeve});
  }
  this.neutral=side;
  for(const layer of [this.coat,...this.sleeves,...this.pants]){
   for(const view of [layer.back,layer.side]){
    const {top,end,row,pix}=view;
    for(let j=top;j<=end;j++){
     if(!row[j]){row[j]=row[j-1];pix.copyWithin(j*896,(j-1)*896,j*896);}
     const {l,r}=row[j];
     for(let x=l+1;x<r;x++){
      const k=j*896+4*x;
      if(!pix[k+3])for(let i=0;i<4;i++)pix[k+i]=pix[k-4+i];
     }
    }
   }
  }
  // Smooth only the geometric contour between neighbouring scan lines.
  // The textile and the pixel scale remain unchanged.
  for(const layer of [this.coat,...this.sleeves,...this.pants]){
   for(const view of [layer.back,layer.side]){
    const {top,end,row}=view;
    for(let y=top;y<=end;y++){
     const a=row[y],prev=row[Math.max(top,y-1)],next=row[Math.min(end,y+1)];
     a.dc=(prev.c+next.c-2*a.c)*.26;
     a.dw=(prev.w+next.w-2*a.w)*.26;
    }
   }
  }
  this.registerLocks();
  rig.spine=false;rig.material=rig.source;
 }
 // Keep the edges and ends of the long locks registered in the two
 // sources. A hair pixel and a hoodie pixel should not be blended over
 // the shoulder. Coordinates are measured on the dressed body itself.
 registerLocks(){
  const {back:B,side:S}=this.coat;
  const bounds=(view,marks)=>{
   let j=1;
   for(let y=view.top;y<=view.end;y++){
    while(j+1<marks.length&&marks[j][0]<y)j++;
    const a=marks[j-1],b=marks[j];
    const t=Math.min(1,Math.max(0,(y-a[0])/(b[0]-a[0])));
    const r=view.row[y];
    const left=a[1]+(b[1]-a[1])*t,right=a[2]+(b[2]-a[2])*t;
    r.half=Math.max(.12,(right-left)/2);
    r.axis=(right+left)/2-.5;
   }
  };
  bounds(B,[[42,96,128],[59,97,129],[66,97,128],[74,98,127],
   [83,98,127],[88,97,128],[94,97,127],[99,98,127],[103,100,125],
   [106,102,124],[109,105,120],[111,108,117],[112,112,113]]);
  bounds(S,[[42,95,113],[54,92,111],[58,92,109],[63,91,100],
   [69,89,97],[76,88,96],[82,87,96],[88,86,98],[94,88,97],
   [98,89,96],[101,92,95],[102,93,94]]);
 }
 // Register the arm by the fold of the cuff, the knuckles and the
 // outside shoulder. Under the hood the sleeve continues inward; a
 // visible-only cutout would open up when the elbow moves away.
 sleeveBack(source,side,pix){
  // height, lateral centre, half width, source y, left and right cloth spans
  const knots=[
   [70,25,1,74,84,86,138,140],[74,25.5,4.2,77,83,88,136,141],
   [81,26.5,6.4,83,82,90,134,142],[90,27.7,6.9,92,80,91,133,144],
   [101,29,7.1,102,79,91,132,145],[108,29.9,7.35,109,78,91,132,146],
   [116,30.25,7.8,117,76,90,133,147],[124,30.52,8.04,125,76,89,134,148],
   [129.5,30.63,7.83,132,76,87,135,147],[132,30.69,7.48,135,76,86,136,147],
   [134,30.47,6.85,138,77,86,136,146],[136,30,5.43,141,79,86,137,145],
   [141.8,29.53,5.2,146.2,79,86,137,145],[142.8,29.29,4.65,147.6,80,86,138,144],
   [146,29,4.7,149.6,80,86,138,144],[150,28.6,4.39,152.8,81,87,138,143],
   [153,28.15,3.8,154.2,82,87,138,142],[155,27.7,2.62,155.8,83,86,138,141],
   [156,27.45,1.14,156.1,84,86,138,140]];

  let k=1;
  for(let y=65;y<=157;y++){
   const mark=Math.max(70,Math.min(156,y+1.8));
   while(knots[k][0]<mark)k++;
   const a=knots[k-1],b=knots[k],t=(mark-a[0])/(b[0]-a[0]);
   const value=j=>a[j]+(b[j]-a[j])*t;
   const c=side*40,w=16,v=value(3),j=side<0?4:6;
   const l=Math.floor(112+c-w),r=Math.ceil(112+c+w)-1;
   for(let x=l;x<=r;x++){
    const f=Math.min(1,Math.max(0,(x+.5-112-c+w)/(2*w)));
    const u=value(j)*(1-f)+value(j+1)*f;
    const ix=Math.floor(u),iy=Math.floor(v),rx=u-ix,ry=v-iy;
    const src=(iy*224+ix)*4,dst=(y*224+x)*4;
    const tone=.997+.03*Math.sin(Math.PI*f);
    const top=(1-rx)*source[src+3]+rx*source[src+7];
    const bottom=(1-rx)*source[src+899]+rx*source[src+903];
    const coverage=(top+(bottom-top)*ry)/255;
    // Never mix RGB from a transparent background into a cloth edge.
    let inside=src,guard=0;
    while(source[inside+3]<220&&guard++<8)inside-=4*side;
    for(let a=0;a<3;a++){
     const q=src+a;
     const t=(1-rx)*source[q]+rx*source[q+4];
     const h=(1-rx)*source[q+896]+rx*source[q+900];
     pix[dst+a]=tone*(coverage>.12?(t+(h-t)*ry)/coverage:source[inside+a]);
    }
    pix[dst+3]=255;
   }
  }

 }
 draw(p){
  const near=p.yaw>=0?1:0,sleeve=p.upperYaw>=0?1:0;
  // The far cuff is visible only past the outline of the trousers.
  this.paint(this.sleeves[1-sleeve],p,1,1-sleeve);
  this.paint(this.pants[1-near],p,0,1-near);
  this.paint(this.pants[near],p,0,near);
  this.paint(this.coat,p,2,0);
  this.paint(this.sleeves[sleeve],p,1,sleeve);
  this.rig.profile.softenEdges(p.upperYaw);
 }
 // Resolve the curved outsole after projection. In the old ankle-only
 // calculation a rolling heel could be above the floor on both feet.
 // Keep a separate lower leg so the near foot cannot move the far one.
 plant(index,pose,slope,left,right){
  const src=this.boot32,dest=this.body32,cap=this.edges,base=this.rollBase;
  const floor=243-Math.round(2*pose.above);
  let top=-Infinity;
  for(let x=left;x<right;x++){
   let y=243;
   while(y>=201&&!src[y*224+x])y--;
   cap[x]=y;
   top=Math.max(top,y+slope*(x-112));
  }
  // The pivot is the lowest point of the rotated sole, which moves
  // from the heel to the toes. Ease the offset into the calf cloth.
  let pos=0,count=0,l=224,r=0;
  for(let x=left;x<right;x++){
   const dy=floor-top+slope*(x-112);
   const gap=floor-Math.round(cap[x]+dy);
   if(gap<=1){
    const load=gap===0?1:.26;
    pos+=(x+.5)*load;count+=load;l=Math.min(l,x);r=Math.max(r,x);
   }
   for(let y=201;y<=floor;y++){
    const from=y-Math.round(base[y]*dy);
    if(from<201||from>243)continue;
    const pixel=src[from*224+x];if(pixel)dest[y*224+x]=pixel;
   }
  }
  const contact=this.contacts[index];
  contact.x=(count?pos/count-112:0)*.5;
  contact.half=count?(r-l+1)*.25:0;
  contact.air=pose.above;
 }
 paint(layer,p,kind,index){
  const coat=kind===2,arm=kind===1,leg=kind===0,sign=index?1:-1;
  const {back:B,side:S}=layer;
  if(leg)this.boot32.fill(0,201*224);
  let left=224,right=0;
  const {yaw,upperYaw,look}=p,pose=coat?null:(arm?p.arms[index]:p.legs[index]);
  const rest=coat?null:(arm?this.neutral.arms[index]:this.neutral.legs[index]);
  const baseRoll=leg?pose.roll:0;
  const turn=arm?upperYaw:coat?look:yaw;
  const top=B.top+(S.top-B.top)*Math.sin(Math.PI*.5*Math.abs(turn))**2;
  const hem=coat?yaw:turn;
  const end=B.end+1+(S.end-B.end)*Math.sin(Math.PI*.5*Math.abs(hem))**2;
  const lift=coat?2*(p.hip.y+52):2*(arm?pose.shoulder.y-rest.shoulder.y:pose.hip.y-rest.hip.y);
  const drop=coat?lift:2*(arm?pose.palm.y-rest.palm.y:pose.ankle.y-rest.ankle.y);
  const low=Math.max(10,Math.round(top+lift)),high=Math.min(244,Math.round(end+drop));
  const clamped=x=>Math.min(1,Math.max(0,x));
  const dt=p.amount;
  const headMove=(p.head.y-this.neutral.head.y)*2-lift;
  const snHip=Math.sin(yaw*Math.PI*.5),csHip=Math.cos(yaw*Math.PI*.5);
  const bodyShift=2*(p.hip.x-(p.weight||0)*csHip);
  // Round the changing cloth tangent across joints. The bones keep
  // their lengths. Only the fabric spans the corner at the joint.
  const kneeY=leg?188+(pose.knee.y-rest.knee.y)*2:0;
  const elbowY=arm?108+(pose.elbow.y-rest.elbow.y)*2:0;
  const wristY=arm?142+(pose.wrist.y-rest.wrist.y)*2:0;
  const endY=leg?232+drop:end+drop;
  const corner=coat?0:arm?
   2*((pose.wrist.z-pose.elbow.z)/Math.max(6,wristY-elbowY)-(pose.elbow.z-pose.shoulder.z)/Math.max(6,elbowY-top-lift)):
   2*((pose.ankle.z-pose.knee.z)/Math.max(6,endY-kneeY)-(pose.knee.z-pose.hip.z)/Math.max(6,kneeY-top-lift));
  for(let y=low;y<high;y++){
   const Y=y+.5;
   const lower=leg&&y>=201,out=lower?this.bootBytes:this.rig.texels;
   let dx=0,dz=0,angle=turn,v,light=1,drag=0;
   if(coat){
    const ridge=poseEase((Y-lift-38)/49),waist=poseEase((Y-lift-82)/59);
    angle=look+(upperYaw-look)*ridge+(yaw-upperYaw)*waist;
    const tail=poseEase((Y-lift-53)/45);
    const z=lift+.42*waist*Math.sin(p.phase+.46)*dt+headMove*(1-ridge);
    v=(Y-top-z)/Math.max(1,end-top);
    dx=bodyShift*(waist-.32*(1-waist));
    dz=p.pitch*Math.min(76,141-Y+lift)+p.nod*Math.max(0,55-Y+lift)
       +.29*waist*Math.sin(p.phase-.83)*dt;
    // A small movement of the tips, relative to the upper spine.
    const tips=tail*(1-poseEase((Y-lift-90)/20));
    dz+=tips*p.locks*.74;
    drag=2*(p.weight||0)+tips*(p.hairSlip||0);
   }else if(arm){
    const first=Y<elbowY,second=!first&&Y<wristY;
    const a=first?'shoulder':second?'elbow':'wrist';
    const b=first?'elbow':second?'wrist':'palm';
    const ya=first?top+lift:second?elbowY:wristY;
    const yb=first?elbowY:second?wristY:end+drop;
    const mix=clamped((Y-ya)/Math.max(.1,yb-ya));
    const v0=first?top:second?108:142,v1=first?108:second?142:end;
    v=(v0+(v1-v0)*mix-top)/(end-top);
    dx=2*((pose[a].x-rest[a].x)*(1-mix)+(pose[b].x-rest[b].x)*mix);
    dz=2*(pose[a].z*(1-mix)+pose[b].z*mix);
   }else{
    const upper=Y<kneeY;
    const mix=clamped((Y-(upper?top+lift:kneeY))/Math.max(.1,upper?kneeY-top-lift:endY-kneeY));
    const a=upper?'hip':'knee',b=upper?'knee':'ankle';
    v=((upper?top+(188-top)*mix:188+44*mix+Math.max(0,Y-endY))-top)/(end-top);
    dx=2*((pose[a].x-rest[a].x)*(1-mix)+(pose[b].x-rest[b].x)*mix);
    dz=2*(pose[a].z*(1-mix)+pose[b].z*mix);
    drag=pose.bowOut*1.66*(upper?poseEase(mix):1-poseEase(mix));
    angle=yaw+(pose.bearing-yaw)*poseEase((Y-kneeY+8)/Math.max(9,endY-kneeY));
    // Sole and ankle swivel as a unit. A planted toe never treads air.
    if(Y>endY-21)dz-=2*baseRoll*(Y-endY)*.40*poseEase((Y-endY+21)/15);
   }
   if(!coat){
    const extent=arm?9:13;
    const inside=Math.max(0,extent-Math.abs(Y-(arm?elbowY:kneeY)));
    dz+=inside*inside*corner/(4*extent);
   }
   const dir=angle>=0?1:-1;
   const sn=Math.sin(Math.abs(angle)*Math.PI*.5),cs=Math.cos(angle*Math.PI*.5);
   if(!coat)light-=Math.max(0,-sign*dir)*sn*(leg?.148:.123);
   const key=coat?poseEase((v-.257)/.137)*(1-poseEase((v-.69)/.17)):0;
   const length=key*((112-B.top)/(B.end+1-B.top)-(102-S.top)/(S.end+1-S.top));
   const by=Math.min(B.end,Math.max(B.top,B.top+(v+length*sn*sn)*(B.end+1-B.top)|0));
   const sy=Math.min(S.end,Math.max(S.top,S.top+(v-length*cs*cs)*(S.end+1-S.top)|0));
   const a=B.row[by],b=S.row[sy];
   const round=1-(cs*cs-sn*sn)**2;
   const offset=round*(cs*a.dc+sn*dir*b.dc);
   let cx=leg?112+drag+csHip*(sign*13+dx)+snHip*dz+cs*(a.c-sign*13)+sn*dir*b.c+offset:
    112+drag+cs*(a.c+dx)+sn*dir*(b.c+dz)+offset;
   let radius=Math.sqrt(((a.w+round*a.dw)*cs)**2+((b.w+round*b.dw)*sn)**2)+(coat?.94*sn**4*(1-sn)*8*poseEase((Y-56-lift)/19)*(1-poseEase((Y-103-lift)/31)):0);
   if(coat){
    // The front and back of the shoulder turn together. Reduce the
    // unsupported ridge behind the hair at three-quarter angles.
    const roundBack=round*poseEase((v-.276)/.145)*(1-poseEase((v-.459)/.206));
    cx+=.67*dir*roundBack;radius-=.67*roundBack;
   }
   if(arm){
    // Join the sleeve at the worn shoulder, allowing its cap to roll
    // under the hood. The elbow bends independently of this attachment.
    const away=sign!==dir;
    const at=Y-top-lift;
    if(away){
     const hide=poseEase((sn-.247)/.48)*(1-poseEase((sn-.91)/.09));
     cx-=sign*hide*(5.1+1.76*poseEase((at-12)/17)+1.48*poseEase((at-42)/37));
    }else{
     const edge=this.coatEdges[2*y+index];
     const cap=poseEase((sn-.025)/.46)*(1-poseEase((at-5)/23));
     const slack=.24+.017*at*at;
     const tip=sign*(cx-edge)+radius-slack;
     cx-=sign*cap*Math.max(0,tip);
    }
   }
   const viewS=sn*b.w/radius,viewC=cs*a.w/radius;
   // Roll texture over a shared sleeve instead of extruding its last
   // column. The cuff and hand keep their own width all the way around.
   const cuff=arm?poseEase((Y-wristY+8)/9):0;
   const fabric=arm?poseEase((sn-.025)/.93):0;
   const seam=arm?poseEase((Y-top-lift)/17):1;
   const rollIn=arm?poseEase((Y-top-lift+.6)/11):1;
   const expose=arm?poseEase((sn-.048)/.48):1;
   const reg=key*(1-poseEase((v-.662)/.114));
   let far=0,near=0,veil=0,b0=0,b1=0,s0=0,s1=0;
   if(reg>0){
    const ba=(a.axis+.5-112-a.c)*dir,sa=b.axis+.5-112-b.c;
    b0=Math.max(-1,(ba-a.half)/a.w);b1=Math.min(1,(ba+a.half)/a.w);
    s0=Math.max(-1,(sa-b.half)/b.w);s1=Math.min(1,(sa+b.half)/b.w);
    far=b0+(-1-b0)*poseEase(sn*(.995+.074*poseEase((v-.45)/.17)));
    near=b1+(s1-b1)*sn*(.70+.30*sn);
    // Turn the far lock over the shoulder as soon as the remaining
    // strip of the hood is narrower than a cloth fold.
    veil=poseEase((sn-.441)/.282)*poseEase((.717-v)/.062);
    far=-1+(far+1)*(1-veil);
    // Do not stretch the locks over the expanding shoulder.
    const shoulderArc=poseEase((v-.26)/.14)*(1-poseEase((v-.47)/.20));
    const pull=shoulderArc*round;
    near+=.052*pull;
    near=Math.max(far+.015,near);
   }
   const bend=viewS*viewS-viewC*viewC,band=Math.max(.00001,viewS*viewC*1.3);
   const x0=Math.ceil(cx-radius-.5),x1=Math.ceil(cx+radius-.5);
   if(coat){this.coatEdges[2*y]=x0;this.coatEdges[2*y+1]=x1;}
   if(lower){left=Math.min(left,x0);right=Math.max(right,x1);}
   else if(y>=65&&y<168){
    const depth=arm?-6*sign*(p.upperYaw>=0?1:-1):coat?0:5;
    this.rig.depth.fill(depth,y*224+x0,y*224+x1);
   }
   // Geometry and lighting that are constant across a scanline are
   // evaluated once. Sleeves use cloth coordinates, not surface normals.
   const br=a,sr=b,yBack=by,ySide=sy;
   const normalMix=.12*viewS*viewC,warpMix=.21*viewS*viewC;
   const braid=(.23-.105*cuff)*viewC*viewS;
   const edgeBlend=(seam+(rollIn-seam)*fabric)*expose;
   const shoulder=reg>0?poseEase((v-.27)/.10)*(1-poseEase((v-.50)/.09)):0;
   const centralMix=reg>0?poseEase((sn-.38)/.62):0;
   for(let x=x0;x<x1;x++){
    const u=(x+.5-cx)*dir/radius;
    if(arm){
     const warp=warpMix*(1-u*u);
     const bu=112+br.c+dir*(u+warp)*br.w-.5,su=112+sr.c+(u-warp)*sr.w-.5;
     const m=Math.max(br.l,Math.min(br.r,bu)),n=Math.max(sr.l,Math.min(sr.r,su));
     const ix=Math.floor(m),jx=Math.floor(n);
     const bi=(by*224+ix)*4,sj=(sy*224+jx)*4,rx=m-ix,ry=n-jx;
     const o=4*(y*224+x);
     const over=out[o+3]?edgeBlend:1;
     const color=light*(1-fabric*(.047*u*u-.019*cuff));
     const mix=Math.max(0,Math.min(1,fabric+braid*u));
     for(let z=0;z<3;z++){
      const back=B.pix[bi+z]+(B.pix[bi+4+z]-B.pix[bi+z])*rx;
      const side=S.pix[sj+z]+(S.pix[sj+4+z]-S.pix[sj+z])*ry;
      const base=(back+(side-back)*mix)*color;
      out[o+z]+=(base-out[o+z])*over;
     }
     out[o+3]=255;continue;
    }
    const depth=Math.sqrt(Math.max(0,1-u*u));
    const backU=u>viewC?1:u*viewC+depth*viewS;
    const sideU=u<-viewS?-1:u*viewS-depth*viewC;
    let blend=poseEase(.5+.5*(u+bend)/band),ub=backU,us=sideU;
    if(reg>0){
     let f,bu,su,m;
     if(u<far){
      f=(u+1)/Math.max(.001,1+far);
      bu=-1+f*(1+b0);su=-1+f*(1+s0);m=0;
     }else if(u<near){
      f=(u-far)/(near-far);
      bu=b0+f*(b1-b0);su=s0+f*(s1-s0);
      m=centralMix;
     }else{
      f=(u-near)/Math.max(.001,1-near);
      bu=b1+f*(1-b1);su=s1+f*(1-s1);
      // The front zip and the loose strand beside the cheek only
      // enter the silhouette after the shoulder turns into profile.
      m=poseEase(sn+(.24-.87*shoulder)*f*sn*cs);
     }
     if(u<far+.11){const f=veil*(1-poseEase((u-far)/.11));bu+=f*(b0+.11-bu);}
     ub+=reg*(bu-ub);us+=reg*(su-us);blend+=reg*(m-blend);
    }
    const u2=u*u,tint=1-normalMix*(u2*u2);
    const k=light*tint,o=4*(y*224+x);
    // When the rotation exposes a single fabric, fetch only that face.
    if(blend===1||blend===0){
     const r=blend?sr:br,pix=blend?S.pix:B.pix,at=blend?us:dir*ub;
     const sample=Math.min(r.r,Math.max(r.l,112+r.c+at*r.w-.5)),ix=sample|0;
     const i=4*((blend?ySide:yBack)*224+ix),f=sample-ix;
     for(let n=0;n<3;n++)out[o+n]=(pix[i+n]+(pix[i+4+n]-pix[i+n])*f)*k;
     out[o+3]=255;continue;
    }
    const bx=Math.min(br.r,Math.max(br.l,112+br.c+dir*ub*br.w-.5));
    const sx=Math.min(sr.r,Math.max(sr.l,112+sr.c+us*sr.w-.5));
    const ix=bx|0,jx=sx|0;
    const i=4*(yBack*224+ix),j=4*(ySide*224+jx);
    for(let n=0;n<3;n++){
     const a=B.pix[i+n]+(B.pix[i+4+n]-B.pix[i+n])*(bx-ix);
     const b=S.pix[j+n]+(S.pix[j+4+n]-S.pix[j+n])*(sx-jx);
     out[o+n]=(a+(b-a)*blend)*k;
    }
    out[o+3]=255;
   }
  }
  if(leg)this.plant(index,pose,baseRoll*Math.sin(pose.bearing*Math.PI*.5),left,right);
 }
}
// A lake-facing sunset, projected in world space. Project the silhouette only
// after it has its current posture, then draw it beneath the bench and visitors.
// Reusing the small mask also keeps still poses off the rendering hot path.
class ShoreShadow{
 constructor(){
  const c=this.mask=SceneSurface.watch(document.createElement('canvas'));
  c.width=224;c.height=256;this.ink=c.getContext('2d');
  this.key=null;this.generation=-1;
 }
 // Reuse one soft footprint at all sizes. Avoid compiling radial fills
 // on the scene surface in the first two frames of a visit.
 contactStamp(){
  if(this.stamp&&this.stampGeneration===SceneSurface.generation)return this.stamp;
  const c=this.stamp||(this.stamp=SceneSurface.watch(document.createElement('canvas')));
  c.width=c.height=96;
  const g=c.getContext('2d',{willReadFrequently:true});
  const ink=g.createRadialGradient(48,48,0,48,48,48);
  ink.addColorStop(0,'#281827');ink.addColorStop(.54,'rgba(40,24,39,.81)');
  ink.addColorStop(1,'rgba(40,24,39,0)');
  g.fillStyle=ink;g.fillRect(0,0,96,96);
  this.stampGeneration=SceneSurface.generation;
  return c;
 }
 static ray(x,sun){
  const side=(x-sun)/171;
  const foreshorten=1/Math.hypot(side,1);
  return {x:19.6*side*foreshorten,y:10.45*(.61+.39*foreshorten)};
 }
 static level(world,x){
  if(!world)return .91;
  // Same spatial feather as the sky. A bench may straddle a season edge.
  const mix=w=>.83*w[0]+w[1]+.91*w[2]+.64*w[3];
  if(world.clock?.weights)return mix(world.clock.weights);
  const local=mix(SeasonPanorama.weights((x-world.left)/world.width));
  return world.base?local*world.amount+mix(world.base.clock.weights)*(1-world.amount):local;
 }
 drawBench(g,x,y,s,worldX,sun,world){
  // Project the two iron feet, the seat and the rail from their own
  // positions. The feet are weight-bearing, the back casts the soft edge.
  const L=ShoreShadow.ray(worldX-46,sun),R=ShoreShadow.ray(worldX+46,sun);
  const left=ShoreShadow.level(world,worldX-44),right=ShoreShadow.level(world,worldX+44);
  const alpha=g.globalAlpha;
  g.save();g.translate(x,y);g.scale(s,s);
  g.beginPath();g.rect(-70,0,140,9);g.clip();
  const shade='#332437';
  if(Math.abs(left-right)>.012){
   const grad=g.createLinearGradient(-46,0,46,0);
   grad.addColorStop(0,'rgba(51,36,55,'+left+')');
   grad.addColorStop(.5,'rgba(51,36,55,'+ShoreShadow.level(world,worldX)+')');
   grad.addColorStop(1,'rgba(51,36,55,'+right+')');
   g.fillStyle=grad;
  }else g.fillStyle=shade;
  const strength=alpha*(Math.abs(left-right)>.012?1:(left+right)*.5);
  const strip=(a,b,front,back,opacity)=>{
   const l=front/75,r=back/75;
   g.globalAlpha=strength*opacity;
   g.beginPath();
   g.moveTo(a+L.x*l,L.y*l);g.lineTo(b+R.x*l,R.y*l);
   g.lineTo(b+R.x*r,R.y*r);g.lineTo(a+L.x*r,L.y*r);
   g.closePath();g.fill();
  };
  strip(-46.8,46.8,4,42,.038);
  strip(-46,46,8,26,.094);
  strip(-45.7,45.7,27,34,.054);
  strip(-45.4,45.4,35,38,.034);
  for(const side of [-1,1]){
   const base=side<0?-37.5:38.5,ray=side<0?L:R;
   g.globalAlpha=strength*.118;
   g.beginPath();g.moveTo(base-1.9,0);g.lineTo(base+1.9,0);
   g.lineTo(base+1+ray.x*.34,ray.y*.34);g.lineTo(base-1+ray.x*.34,ray.y*.34);
   g.closePath();g.fill();
   g.beginPath();g.ellipse(base,.82,5.9,1.05,0,0,Math.PI*2);g.fill();
  }
  g.restore();
 }
 draw(g,x,y,s,rig,image,p,worldX,sun,world,contact=null){
  const live=image!==rig.parts&&image!==rig.blend;
  // A held cel can share the projected silhouette across many display frames.
  const exposure=live?image.visitExposure:undefined;
  const key=live?null:rig.key;
  if((live&&(exposure==null||image!==this.source||this.exposure!==exposure))||this.key!==key||this.generation!==SceneSurface.generation){
   const c=this.ink;c.clearRect(0,0,224,256);
   c.drawImage(image,0,0,224,256);
   c.globalCompositeOperation='source-in';
   const fade=c.createLinearGradient(0,245,0,16);
   fade.addColorStop(0,'rgba(38,26,48,.177)');
   fade.addColorStop(.53,'rgba(44,29,55,.161)');
   fade.addColorStop(.81,'rgba(51,36,60,.083)');
   fade.addColorStop(1,'rgba(53,38,62,.029)');
   c.fillStyle=fade;c.fillRect(0,0,224,256);
   c.globalCompositeOperation='source-over';
   this.source=live?image:null;this.exposure=exposure;this.key=key;this.generation=SceneSurface.generation;
  }
  const ray=ShoreShadow.ray(worldX,sun),seat=p.seat||0;
  const alpha=g.globalAlpha*ShoreShadow.level(world,worldX)*(1-.39*seat);
  g.save();g.globalAlpha=alpha;
  g.beginPath();g.rect(x-54*s,y,108*s,12*s);g.clip();
  g.save();
  // Short, soft penumbra. Smoothing is limited to the shadow, never the art.
  g.imageSmoothingEnabled=true;
  g.transform(75*s/224,0,-s*ray.x/224,-s*ray.y/224,x,y);
  g.drawImage(this.mask,-112,-244);g.restore();
  if(contact){
   // The knees are on the far side of the slippers. Let each side of
   // the footprint pick up a little shadow without a black outline.
   g.restore();
   g.save();
   const {load,width}=contact;
   const stamp=this.contactStamp();
   g.imageSmoothingEnabled=true;
   const patch=(cx,cy,w,h,density)=>{
    if(density<=0)return;
    g.globalAlpha=alpha*density;
    g.drawImage(stamp,x+(cx-w)*s,y+(cy-h)*s,2*w*s,2*h*s);
   };
   patch(0,-1.55*load,width+2.3,2.1+2.95*load,.08+.19*load);
   patch(0,-.04,width*.92,.91+1.16*load,.065+.255*load);
   for(const d of [-1,1]){
    patch(d*(4+7.15*load),.04,5.6,1.45,.185+.109*load);
    patch(d*14,-2.6,6.6,1.72,.125*load);
   }
   g.restore();return;
  }
  // Weight is darkest exactly where a slipper touches down. As the heel
  // rises, follow the rolling sole and let the patch recede into the path.
  const marks=p.legs?rig.cloth.surface.contacts:null;
  g.fillStyle='#2c2036';
  for(let j=0;j<2;j++){
   const mark=marks?.[j],load=mark?Math.max(0,1-mark.air*.44):1;
   if(!load)continue;
   const foot=p.ankles[j],center=mark?mark.x:foot.x;
   const span=mark?.half>0?Math.min(6.95,2.37+.448*mark.half):4.53;
   g.globalAlpha=alpha*(.085+.098*load)*load*(1-.62*seat);
   g.beginPath();g.ellipse(x+center*s*75/112,y+s*.48,span*s,(.53+.47*load)*s,0,0,Math.PI*2);g.fill();
  }
  g.restore();
 }
}
if(typeof module!=='undefined')module.exports={PixelRest,PixelPose,PixelRig,SeatedLean,LapVisit};else Object.assign(window,{PixelRest,PixelPose,PixelRig,SeatedLean});


