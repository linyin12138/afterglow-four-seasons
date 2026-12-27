'use strict';
class SeasonCycle {
 static localSeason(date=new Date()){return (Math.floor((date.getMonth()+1)/3)+3)%4;}
 constructor(index=SeasonCycle.localSeason(),random=Math.random){
  this.random=random;this.fog=0;this.fogAge=-1;this.fogWait=3;
  this.phase=this.target=index;this.velocity=0;this.auto=false;this.touring=false;this.intro=null;this.hold=0;
  this.snow=index===3?1:0;this.ice=this.snow*.65;this.flakes=this.snow*.9;
  this.bloom=index===0?1:0;this.summer=index===1?1:0;this.leaves=index===2?1:0;
  this.rain=this.bloom*.62+this.leaves*.476;this.wind=[.2,.18,.55,.38][index];this.temperature=[15,28,11,-5][index];
 }
 static wrap(p){return ((p%4)+4)%4;}
 static weights(p){const phase=SeasonCycle.wrap(p),first=Math.floor(phase),t=phase-first,u=t*t*(3-2*t),w=[0,0,0,0];w[first]=1-u;w[(first+1)%4]=u;return w;}
 select(p){
  if(!Number.isFinite(p))return;
  const next=Math.max(0,Math.min(3,p)),gap=this.phase-next;
  // Remove whole years, preserving the direction of exact half-year ties.
  this.target=next+4*Math.sign(gap)*Math.ceil((Math.abs(gap)-2)/4);
  this.setAuto(false);
 }
 setAuto(v){this.auto=v;this.touring=false;this.hold=0;if(v)this.winterEnd=Math.ceil((this.phase-3)/4)*4+3;}
 beginTour(){
  // Start at the first beat, while easing the old sky into spring.
  const previous=this.weights;
  this.intro=previous[0]>.999?null:{previous,age:0};
  this._lastPhase=null;this.seekTour(0);
 }
 seekTour(seconds){
  if(!Number.isFinite(seconds))return;
  this.auto=this.touring=true;
  this.phase=this.target=Math.max(0,Math.min(3,seconds/30));
  if(this.intro&&seconds>2.8){this.intro=null;this._lastPhase=null;}
  this.velocity=0;this.hold=0;
 }
 step(dt){if(!Number.isFinite(dt)||dt<0)return;dt=Math.max(0,Math.min(1,dt));let remain=dt;while(remain>0){const h=Math.min(.025,remain);this.advance(h);remain-=h;}}
 showFog(){
  this.fogAge=0;
  this.fogLife=32+this.random()*13;
  this.fogWait=this.fogLife+33+this.random()*77;
 }
 weatherStep(dt,cold){
  // Roll once per calm interval, never once per frame.
  if(cold<.18){this.fog=0;this.fogWait=3;this.fogAge=-1;return;}
  if(cold>.59){
   this.fogWait-=dt;
   if(this.fogWait<=0){
    if(this.random()<.36)this.showFog();
    else this.fogWait=42+this.random()*60;
   }
  }
  if(this.fogAge<0)return;
  this.fogAge+=dt;
  const s=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
  this.fog=s(this.fogAge/9.2)*s((this.fogLife-this.fogAge)/12)*s((cold-.18)/.72);
  if(this.fogAge>=this.fogLife)this.fogAge=-1;
 }
 advance(dt){
 if(this.intro){
  this.intro.age+=dt;if(this.intro.age>=2.8)this.intro=null;this._lastPhase=null;
 }
 if(this.auto&&!this.touring){
  this.phase=this.target=Math.min(this.winterEnd,this.phase+dt/30);this.velocity=0;
  if(this.phase===this.winterEnd)this.setAuto(false);
 }
 const diff=this.target-this.phase,wanted=Math.max(-.22,Math.min(.22,diff*1.3));this.velocity+=(wanted-this.velocity)*(1-Math.exp(-dt/.65));let amount=this.velocity*dt;if(Math.sign(amount)===Math.sign(diff)&&Math.abs(amount)>Math.abs(diff))amount=diff;this.phase+=amount;if(Math.abs(diff)<.0002&&Math.abs(this.velocity)<.0004){this.phase=this.target;this.velocity=0;}
 const w=this.weights;this.weatherStep(dt,w[3]);this.temperature=w.reduce((v,x,i)=>v+x*[15,28,11,-5][i],0);
 const damp=(v,n,t)=>v+(n-v)*(1-Math.exp(-dt/t));this.rain=damp(this.rain,w[0]*.62+w[2]*.476,2.3);this.flakes=damp(this.flakes,w[3]*.9,4.7);this.leaves=damp(this.leaves,w[2],2.7);this.bloom=damp(this.bloom,w[0],3.5);this.summer=damp(this.summer,w[1],2.4);this.wind=damp(this.wind,.2*w[0]+.18*w[1]+.55*w[2]+.38*w[3],3);
 const snowTarget=Math.pow(w[3],.8),warming=Math.max(0,Math.min(1,(this.temperature+1)/16)),melt=(.027+.058*warming)*(this.touring?1.56:1);
 if(this.snow<snowTarget)this.snow=Math.min(snowTarget,this.snow+dt*.033*w[3]);else this.snow=Math.max(snowTarget,this.snow-dt*melt);
 // Keep the lake calm until most of the snow on the path has melted.
 // When held between seasons there is deliberate snow cover. Only wait
 // for the surplus to disappear, otherwise partial ice can never thaw.
 const retained=Math.abs(diff)<.001?snowTarget:0;
 const iceTarget=w[3]*.65,exposed=Math.max(0,Math.min(1,(.19-this.snow+retained)/.18));
 this.ice+=Math.max(-dt*(this.touring?.095:.052)*exposed,Math.min(dt*.036,iceTarget-this.ice));this.snow=Math.max(0,Math.min(1,this.snow));this.ice=Math.max(0,Math.min(.65,this.ice));
 }
 get weights(){
  if(this._lastPhase!==this.phase){
   this._lastPhase=this.phase;this._weights=SeasonCycle.weights(this.phase);
   if(this.intro){
    const t=this.intro.age/2.8,k=t*t*(3-2*t);
    for(let i=0;i<4;i++)this._weights[i]=this.intro.previous[i]*(1-k)+k*this._weights[i];
   }
  }
  return this._weights;
 }
 get index(){return Math.round(SeasonCycle.wrap(this.phase))%4;}
 get targetIndex(){return Math.round(SeasonCycle.wrap(this.target))%4;}
 get melting(){return this.snow>Math.pow(this.weights[3],.8)+.025&&this.weights[3]<.65&&this.temperature>0;}
}
if(typeof module!=='undefined')module.exports=SeasonCycle;else window.SeasonCycle=SeasonCycle;
