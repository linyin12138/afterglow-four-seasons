'use strict';
class CatLife {
 constructor(random=Math.random){this.random=random;this.x=72;this.y=0;this.surface='ground';this.state='rest';this.action='groom';this.restMode='groom';this.time=0;this.cooldown=3.5+random()*3;this.phaseOffset=random()*6;this.duration=0;this.pending=false;this.previous='';this.face=-1;this.restFlip=false;this.fromX=72;this.toX=72;this.fromY=0;this.toY=0;this.flightProgress=0;}
 mix(a,b,p){return a+(b-a)*p;}
 ease(p){p=Math.max(0,Math.min(1,p));return p*p*(3-2*p);}
 benchY(context){return -33-2*(context.snow||0);}
 request(){if(this.state==='rest'){this.cooldown=0;}else this.pending=true;}
 choose(context){const onBench=this.surface==='bench',jumpChance=.05201,draw=this.random();
 // Reserve a fixed interval before filtering other actions, so weather and history cannot inflate the chance.
 if(!onBench&&draw<jumpChance)return context.benchOccupied?'watch':'jump-up';
 let pool=onBench?[['jump-down',.31],['stretch',.2],['walk',.16],['scratch',.13],['lie',.12],['watch',.08]]:[['stretch',.16],['walk',.14],['scratch',.12],['lie',.08],['watch',.07]];
 pool=pool.filter(([a])=>a!==this.previous);const sum=pool.reduce((v,p)=>v+p[1],0);let n=(onBench?draw:(draw-jumpChance)/(1-jumpChance))*sum;for(const [action,w] of pool){n-=w;if(n<=0)return action;}return pool[0][0];}
 resumeFromLap(v){
  // The ground sprites face left. Keep facing out on landing, or keep
  // watching her if she stood up before the jump.
  this.petting=0;this.face=v.leapt?v.side:-v.side;
  this.restFlip=this.face>0;
  this.restMode=this.action='watch';this.time=this.phaseOffset=0;
  this.cooldown=Math.max(1.85,this.cooldown);
 }
 start(action,context={}){this.previous=action;this.action=action;this.time=0;this.state='acting';this.fromX=this.x;this.fromY=this.y;this.toX=this.x;this.toY=this.y;
  if(action==='jump-up'||action==='jump-down'){this.duration=1.3;this.toX=action==='jump-up'?(context.outerPerch?40+this.random()*2:32+this.random()*7):72+this.random()*14;this.toY=action==='jump-up'?this.benchY(context):0;this.face=action==='jump-up'?-1:1;this.flightProgress=0;}
  else if(action==='pounce'){
   this.toX=Math.max(60,Math.min(110,context.target));
   this.face=this.toX<this.x?-1:1;
   this.peak=11+Math.abs(this.toX-this.x)*.18;
   this.air=Math.sqrt(8*this.peak/410);
   this.duration=.24+this.air+.28;this.toY=0;this.flightProgress=0;
  }
  else if(action==='walk'){const lo=this.surface==='bench'?(context.outerPerch?40:28):60,hi=this.surface==='bench'?(context.outerPerch?43:41):110;let to=lo+this.random()*(hi-lo);if(Math.abs(to-this.x)<4)to=to<((lo+hi)/2)?hi:lo;this.toX=to;this.face=to<this.x?-1:1;this.duration=Math.abs(to-this.x)/15+.4;}
  else if(action==='stretch')this.duration=2.5;
  else if(action==='scratch')this.duration=2.4;
  else if(action==='lie')this.duration=6+this.random()*6;
  else {this.restMode='watch';this.action='watch';this.state='rest';this.cooldown=4+this.random()*5;}
 }
 finish(context){
  // Preserve the direction of travel through the last landing drawing,
  // the first idle drawing, and stationary actions that follow it.
  if(['pounce','jump-up','jump-down','walk'].includes(this.action))this.restFlip=this.face===1;
  if(this.action==='jump-up'){this.surface='bench';this.x=this.toX;this.y=this.benchY(context);}else if(this.action==='jump-down'){this.surface='ground';this.x=this.toX;this.y=0;}else if(this.action==='walk')this.x=this.toX;
  this.state='rest';this.restMode=this.random()<.65?'groom':'watch';this.action=this.restMode;this.time=0;this.cooldown=this.pending?.3:(this.surface==='bench'?5:4)+this.random()*5;this.pending=false;this.phaseOffset=this.random()*6;
 }
 step(dt,context={}){if(!Number.isFinite(dt)||dt<0)return;let remaining=Math.min(.5,Math.max(0,dt));while(remaining>0){const h=Math.min(remaining,1/60);this.advance(h,context);remaining-=h;}}
 advance(dt,context){
  if(this.petting&&this.surface==='ground'&&this.state==='rest')return;
  if(context.benchOccupied&&this.surface==='bench'&&this.action!=='jump-down')this.start('jump-down',context);this.time+=dt;
  if(this.state==='rest'){
   // A visitor can arrive after the cat has already settled on the inner slat.
   if(this.surface==='bench'&&context.outerPerch&&this.x<39.5){this.start('walk',context);return;}
   this.y+=(this.surface==='bench'?this.benchY(context)-this.y:-this.y)*(1-Math.exp(-dt*5));this.cooldown-=dt;
   const player=context.playerX;if(this.surface==='ground'&&context.playerMoving&&Number.isFinite(player)&&Math.abs(this.x-player)<15){this.start('walk',context);this.toX=Math.max(60,Math.min(110,player<this.x?this.x+18:this.x-18));this.face=this.toX<this.x?-1:1;this.duration=Math.abs(this.toX-this.x)/15+.4;return;}
   if(this.cooldown<=0)this.start(this.choose(context),context);return;
  }
  if(this.action==='pounce'){
   const q=this.flightProgress=Math.min(1,Math.max(0,(this.time-.24)/this.air));
   this.x=this.mix(this.fromX,this.toX,q);
   this.y=-4*this.peak*q*(1-q);
   if(q===1)this.y=0;
  }else if(this.action==='jump-up'||this.action==='jump-down'){
   if(this.time<.29){this.x=this.fromX;this.y=this.fromY;this.flightProgress=0;}
   else if(this.time<1.01){const q=(this.time-.29)/.72;this.flightProgress=q;this.x=this.mix(this.fromX,this.toX,q);const peak=this.action==='jump-up'?22:13;this.y=this.mix(this.fromY,this.toY,q)-4*peak*q*(1-q);}
   else {this.x=this.toX;this.y=this.toY;this.flightProgress=1;}
  }else if(this.action==='walk'){const p=this.ease(this.time/this.duration);this.x=this.mix(this.fromX,this.toX,p);this.y=this.surface==='bench'?this.benchY(context):0;}
  if(this.time>=this.duration)this.finish(context);
 }
 sample(){
  if(this.petting)return {atlas:'groom',pose:0,flip:this.petting<0};
  if(this.state==='rest')return {atlas:'groom',pose:this.restMode==='groom'?this.groomPose():0,flip:this.restFlip};const t=this.time;
  if(this.action==='pounce'){
   const q=this.flightProgress,land=t-.24-this.air;
   const pose=t<.16?1:t<.24?2:q<.54?3:q<1?4:land<.13?5:land<.22?6:7;
   return {atlas:'action',pose,flip:this.face===1};
  }
  if(this.action==='jump-up'||this.action==='jump-down'){const pose=t<.2?1:t<.29?2:t<.66?3:t<1.01?4:t<1.14?5:t<1.25?6:7;return {atlas:'action',pose,flip:this.face===1};}
  if(this.action==='walk')return {atlas:'action',pose:8+Math.floor(t*9)%4,flip:this.face===1};
  if(this.action==='stretch')return {atlas:'action',pose:t<.2?0:t<.38?1:t<1.45?12:t<1.95?13:t<2.2?6:7,flip:this.restFlip};
  if(this.action==='scratch'){const pose=t<.25||t>2.15?7:Math.floor((t-.25)*7)%3===0?7:15;return {atlas:'action',pose,flip:this.restFlip};}
  if(this.action==='lie')return {atlas:'action',pose:t<.2?7:t<.42?1:t<this.duration-.45?14:t<this.duration-.2?1:7,flip:this.restFlip};
  return {atlas:'groom',pose:0,flip:this.restFlip};
 }
 groomPose(){const frames=[[0,1.5],[1,.32],[2,.23],[3,.25],[2,.22],[3,.26],[2,.24],[3,.26],[1,.3],[4,.3],[5,.25],[4,.24],[5,.28],[6,.38],[7,1.7],[0,1.1]],duration=frames.reduce((n,f)=>n+f[1],0);let p=(this.time+this.phaseOffset)%duration;for(const [pose,time] of frames){if(p<time)return pose;p-=time;}return 0;}
 get label(){return {pounce:'跃起扑蝶','groom':'舔毛','watch':'望向日落','jump-up':'蹲低蓄力，跳上长凳','jump-down':'从长凳跳回地面','stretch':'伸懒腰','walk':'轻轻走动','scratch':'抬爪挠耳朵','lie':'蜷起来休息'}[this.action];}
}
if(typeof module!=='undefined')module.exports=CatLife;else window.CatLife=CatLife;
