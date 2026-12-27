const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const raw=new Uint8ClampedArray(fs.readFileSync(path.join(__dirname,'dusk.rgba')));let canvases=0;
function canvas(){canvases++;const g={imageSmoothingEnabled:false,getImageData:()=>({data:raw.slice()}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),drawImage(){},putImageData(){},clearRect(){},fillRect(){},save(){},restore(){},translate(){},setTransform(){}};return {width:960,height:540,getContext:()=>g};}
const env={window:{},document:{createElement:canvas},Math,Uint8ClampedArray,Uint32Array,Float32Array};vm.createContext(env);for(const f of ['season-cycle.js','season-growth.js','seasons.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',f),'utf8'),env);vm.runInContext('window.SeasonWorld.prototype.connectUI=function(){};window.SeasonWorld.prototype.updateUI=function(){}',env);
// Model soak omits expensive pixel uploads; actual Canvas recovery is checked in browser-check.mjs.
vm.runInContext('window.SeasonWorld.prototype.paintSnow=function(){return false;}',env);
const base=new env.window.SeasonWorld(canvas()),worlds=[0,1,2,3].map(i=>base.fork(i)),oldModel=base.ecology.model,oldClock=base.clock;
assert.equal(typeof base.restoreGraphics,'function','restoring the scene must rebuild offscreen surfaces without resetting models');
const Cycle=require('../dist/season-cycle.js'),{SeasonGrowth}=require('../dist/season-growth.js'),Cat=require('../dist/cat-life.js');const clock=new Cycle(),growth=new SeasonGrowth(314),cat=new Cat();clock.select(0);clock.setAuto(true);const events=growth.events.map(e=>e.length);
for(let t=0;t<14400;t+=.5){if(!clock.auto)clock.beginTour();clock.seekTour(t%130);clock.step(.5);growth.step(.5,clock.weights,clock.snow,clock.ice);cat.step(.5,{snow:clock.snow,rain:clock.rain});}
assert(Number.isFinite(clock.phase));assert(growth.pads.length<=16);assert(growth.stats.lotus<=3);assert.deepEqual(growth.events.map(e=>e.length),events);assert(cat.x>=28&&cat.x<=110);
const count=canvases;for(let t=0;t<120;t+=.5){const player={state:'walking',x:480+400*Math.sin(t/20)};base.step(.5,player);for(const world of worlds)world.step(.5,player);}
assert.equal(canvases,count,'world updates must not allocate more canvases');for(const w of [base,...worlds]){assert(w.footprints.length<=80);assert(w.footprints.every(p=>p.life>=0&&p.life<=1));assert(w.ecology.model.pads.length<=16);}
base.restoreGraphics(canvas());assert.equal(base.ecology.model,oldModel);assert.equal(base.clock,oldClock);
for(const w of worlds){const model=w.ecology.model,clock=w.clock;w.restoreGraphics(null,base);assert.equal(w.ecology.model,model);assert.equal(w.clock,clock);assert.equal(w.palettes,base.palettes);}
console.log('Passed: four simulated hours, bounded footprints and plants, no surface growth, graphics recovery preserves world state.');
