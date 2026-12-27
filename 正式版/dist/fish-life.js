'use strict';
class FishLife{
 constructor(random=Math.random){this.random=random;this.wait=this.interval();this.active=null;this.events=0;}
 interval(){return 12+this.random()*16;}
 step(dt,v){if(!Number.isFinite(dt)||dt<0)return;dt=Math.max(0,Math.min(.5,dt));if(this.active){this.active.time+=dt;if(this.active.time>=2||(v.iceAt(this.active.x+this.active.dx*Math.min(1,this.active.time/1.15))>.15||v.iceAt(this.active.x+this.active.dx)>.15))this.active=null;return;}this.wait-=dt;if(this.wait>0)return;const draw=this.random();this.wait=this.interval();if(draw>=.078)return;this.jump(v);}
 jump(v,{height,direction,position}={}){
  const automatic=!Number.isFinite(position),old=this.lastSpot;
  const left=v.left,width=v.width,margin=Math.min(.21,Math.max(.055,31/width));
  for(let attempt=0;attempt<18;attempt++){
   const x=left+width*(automatic?margin+(1-2*margin)*((this.random()+attempt*.381966)%1):Math.min(.95,Math.max(.05,position)));
   const y=automatic?376+((this.random()+attempt*.24731)%1)*66:410;
   const dir=direction===1||direction===-1?direction:this.random()<.5?-1:1;
   const dx=dir*18;
   if(x+dx<left+5||x+dx>left+width-5||v.iceAt(x)>.15||v.iceAt(x+dx)>.15)continue;
   if(automatic&&old&&Math.abs(x-old.x)<=Math.max(23,width*.118)&&Math.abs(y-old.y)<=14)continue;
   if(automatic&&v.pads?.some(p=>p.stage>0&&Math.abs(p.x-x-dx*.5)<22&&Math.abs(p.y-y)<12))continue;
   const size=.77+(y-376)/202;
   this.active={x,y,dx,height:Number.isFinite(height)?Math.max(8,Math.min(35,height)):(12+this.random()*12)*size,size,time:0};
   this.lastSpot={x,y};this.events++;return true;
  }return false;
 }
 pose(time){
  const p=this.active,u=Math.min(1,Math.max(0,time/1.15));
  // A constant horizontal velocity, gravity and a small pitch behind the arc.
  return {x:p.x+p.dx*u,y:p.y-4*p.height*u*(1-u),pitch:Math.atan2(4*p.height*(2*u-1),Math.abs(p.dx))*.76};
 }
 draw(g,v){
  const p=this.active;if(!p)return;
  const {ox,oy,s}=v,t=p.time,d=v.resolution||1,direction=Math.sign(p.dx),snap=u=>Math.round(u*d)/d;
  g.save();g.translate(ox,oy);g.scale(s,s);
  const splash=(at,age,scale)=>{
   if(age<0||age>=.85)return;
   const u=age/.85,reach=(1-(1-u)**1.8)*scale;
   g.globalAlpha=.51*(1-u)**1.4;g.strokeStyle='#eed1ae';g.lineWidth=.66;
   g.beginPath();g.ellipse(at,p.y,1.35+12*reach,.44+3.3*reach,0,0,Math.PI*2);g.stroke();
   if(age<.4){
    const a=age/.4;
    for(let i=0;i<4;i++){
     const sign=i%2?1:-1,dx=(i<2?3.1:6.1)*scale,dy=(i<2?5.5:2.8)*scale;
     g.globalAlpha=(1-a*a)*.72;g.fillStyle='#ffe2be';
     g.fillRect(snap(at+sign*(.8+dx*a)),snap(p.y-4*dy*a*(1-a)),1,.85);
    }
   }
  };
  splash(p.x,t,.75*(p.size||1));splash(p.x+p.dx,t-1.15,p.size||1);
  if(t<1.15){
   const {x,y,pitch}=this.pose(t);
   g.globalAlpha=1;
   g.beginPath();g.rect(x-7,p.y-p.height-7,14,p.height+7.5);g.clip();
   g.translate(snap(x),snap(y));g.scale(direction*(p.size||1),p.size||1);g.rotate(pitch);
   g.fillStyle='#625564';g.fillRect(-2,-1,5,2);g.fillRect(-1,-1.5,3,1);
   g.fillStyle='#d29573';g.fillRect(-1,-.5,4,1.5);g.fillRect(-2,-.5,1,1);
   g.fillStyle='#ffdfaa';g.fillRect(0,.5,2,.6);
   g.fillStyle='#564759';g.fillRect(1.6,-.55,.68,.72);
   g.translate(-1.55,0);g.rotate(Math.sin(t*24)*.24);
   g.fillStyle='#a6746b';g.fillRect(-1.4,-.55,1.5,1.1);g.fillRect(-2.1,-1.3,1,2.5);
  }
  g.restore();
 }
}
if(typeof module!=='undefined')module.exports=FishLife;else window.FishLife=FishLife;

