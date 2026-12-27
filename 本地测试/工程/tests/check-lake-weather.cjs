'use strict';
const assert=require('node:assert/strict');
const Lake=require('../dist/lake-surface.js'),Cycle=require('../dist/season-cycle.js');
global.window={};require('../dist/seasons.js');
const {SeasonWorld}=window;
const lake=new Lake(),clock=new Cycle(1),pad={x:543,y:430,stage:16,radius:4,flowerStage:12};
assert(lake.profiles({clock}));
assert(lake.profiles({clock:new Cycle(3)}));assert(lake.strength.every(x=>x===0),'main ice sheet is locked');
assert(lake.gap[199]*lake.field.iceGap[60*320+199]>.4,'narrow sunlit channel stays fluid');
assert.equal(lake.gap[284]*lake.field.iceGap[60*320+284],0,'ice beside the lead stays still');
lake.protect({clock,ecology:{model:{revision:1,pads:[pad]}}});
for(const y of [419,426,430,432])for(const x of [540,543,546]){
 assert.equal(lake.free[(y-Lake.top)*Lake.columns+Math.floor(x/3)],0,'no waves on lilies');
}
assert.equal(lake.free[(430-Lake.top)*Lake.columns+200],1);
assert.equal(lake.field.falloff[0],0);assert.equal(lake.field.falloff[127],0);
const winter=new Cycle(3),model={time:7200,windDistance:0,clock:winter,ecology:{step(){},model:{autumn:1}},footprints:[],uiRefresh:0,refresh:0,detail:1,compose(){},updateUI(){}};
winter.select(0);
for(let i=0;i<1200;i++){
 const d=model.windDistance;
 SeasonWorld.prototype.step.call(model,1/120,{state:'idle'});
 assert(model.windDistance>d&&model.windDistance-d<.01,'changing wind avoids long-session jumps');
}
const calls=[];
const g={save(){},restore(){},translate(){},scale(){},fillRect(){},createLinearGradient(){return {addColorStop(){}};},beginPath(){},moveTo(){},lineTo(){},stroke(){},ellipse(...args){calls.push(args);}};
const view={ox:0,oy:0,s:1,W:960,H:540,resolution:2};
const c=new Cycle(0),rain={clock:c,time:1,windDistance:.2,detail:1,fx:{petals:[],leaves:[],flies:[],snow:[],rain:[],rings:[{x:67,y:200,pick:.7,depth:.8,phase:.2}]}};
SeasonWorld.prototype.weather.call(rain,g,view);
assert(calls.length>0&&calls[0][2]>calls[0][3],'rain creates a foreshortened ring');
calls.length=0;c.ice=.65;SeasonWorld.prototype.weather.call(rain,g,view);
assert.equal(calls.length,0,'no ripple on frozen lake');
// At the same slider position both directions must settle to the same ice.
for(const target of [2.23,2.5,2.85]){
 const fromWinter=new Cycle(3),fromAutumn=new Cycle(2);
 for(const c of [fromWinter,fromAutumn]){
  c.select(target);for(let n=0;n<120;n++)c.step(.5);
  assert(Math.abs(c.ice-c.weights[3]*.65)<.0001,'fractional thaw follows the slider');
 }
 assert.equal(fromAutumn.ice,fromWinter.ice);
}

const thaw=new Cycle(3);thaw.select(0);
for(let i=0;i<480;i++){thaw.step(.025);if(thaw.snow>.2)assert(thaw.ice>.60,'snow before thaw');}
for(let i=0;i<1000;i++)thaw.step(.025);
assert(thaw.ice<.001&&thaw.snow<.001);
const Fish=require('../dist/fish-life.js'),fish=new Fish();
fish.active={x:100,y:410,dx:18,height:21,time:0};
const takeoff=fish.pose(.1),apex=fish.pose(.575),entry=fish.pose(1.05);
assert(takeoff.pitch<0&&entry.pitch>0&&Math.abs(apex.pitch)<.001);
assert.equal(apex.y,389);assert(Math.abs(entry.y-takeoff.y)<.01);
assert(takeoff.x<apex.x&&apex.x<entry.x);
console.log('Passed: protected lilies and banks, ice, thaw, splash trajectory, rain rings and stable wind after two hours.');
