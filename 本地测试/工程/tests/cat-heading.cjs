'use strict';
const Cat=require('../dist/cat-life.js'),assert=require('node:assert/strict');
let paths=0,frames=0;
for(const hz of [24,30,50,60,90,120,144])for(const draw of [0,.2,.54,.91,.999])
for(const [action,x,target] of [['pounce',81,60],['pounce',72,109],['jump-down',40,86],['jump-up',85,38],['walk',72,80],['walk',101,72]]){
 const c=new Cat(()=>draw);
 c.x=x;if(action==='jump-down'){c.surface='bench';c.y=c.benchY({})}
 c.start(action,{target});
 const right=c.toX>c.x,flight=c.duration,dir=right?1:-1;
 let prev=c.x;
 for(let n=0;n<(flight+.44)*hz;n++){
  c.step(1/hz);
  const f=c.sample();frames++;
  assert((c.x-prev)*dir>=-1e-6);prev=c.x;
  assert.equal(f.flip,right,action+' reversed at '+n+'/'+hz+' s, pose '+f.pose);
 }
 assert.equal(c.state,'rest');assert.equal(c.x,c.toX);
 for(const next of ['stretch','scratch','lie','watch']){
  c.start(next);assert.equal(c.sample().flip,right,next+' flipped a stationary cat');
  if(c.state!=='rest')c.finish({});
  assert.equal(c.sample().flip,right);
 }
 paths++;
}
console.log({paths,frames});
