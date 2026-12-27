'use strict';
class RenderBudget {
 constructor(detail=1){this.detail=detail;this.paintAt=null;this.average=4;this.high=0;this.low=0;}
 paintDue(ts,hz=120){
  // Preserve the fractional clock. DOM timestamps can be rounded by a browser.
  if(!Number.isFinite(ts)||!Number.isFinite(hz)||hz<=0||this.lastStamp===ts)return false;
  const interval=1000/hz,reset=this.paintAt===null||ts<this.lastStamp||ts-this.lastStamp>250;
  this.lastStamp=ts;if(reset){this.paintAt=ts;return true;}
  const elapsed=ts-this.paintAt,periods=Math.floor((elapsed+.25)/interval);
  if(periods<1)return false;this.paintAt+=periods*interval;return true;
 }
 record(milliseconds,dt){if(!Number.isFinite(milliseconds)||!Number.isFinite(dt))return;const cost=Math.max(0,Math.min(50,milliseconds)),step=Math.min(.1,Math.max(0,dt));this.average+=(cost-this.average)*.08;
  if(this.average>10){this.high+=step;this.low=0;if(this.high>1){this.detail=Math.max(.65,this.detail-.15);this.high=0;}}
  else if(this.average<5){this.low+=step;this.high=0;if(this.low>8){this.detail=Math.min(1,this.detail+.1);this.low=0;}}
  else {this.high=Math.max(0,this.high-step);this.low=0;}
 }
 count(n){return Math.max(1,Math.round(n*this.detail));}
}
if(typeof module!=='undefined')module.exports=RenderBudget;else window.RenderBudget=RenderBudget;
