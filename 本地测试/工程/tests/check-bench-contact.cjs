const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const sandbox={window:{}};vm.createContext(sandbox);vm.runInContext(fs.readFileSync(require.resolve('../dist/seasons.js'),'utf8'),sandbox);const benchSnow=sandbox.window.SeasonWorld.prototype.benchSnow;

const rects=[],brush={clearRect(){rects.length=0},fillRect(x,y,w,h){rects.push({x:x-54,y,w,h,alpha:this.globalAlpha})}};
const cap={getContext:()=>brush},world={clock:{snow:.9},lastBench:-1,benchThresholds:Array(93).fill(0),benchCaps:[cap]};
const ctx={drawImage:surface=>assert.equal(surface,cap)};
const track=sandbox.window.SeasonWorld.prototype.trackSeat;
const snow=(x,y=17)=>rects.find(e=>e.x===x&&e.y===y).alpha;
benchSnow.call(world,ctx,0,0,1,0,false);
const initial=snow(-20),rail=snow(-20,5);
let last=initial;
for(let j=1;j<=120;j++){
 const sit=j/120;
 track.call(world,1/120,sit,0);
 benchSnow.call(world,ctx,0,0,1,sit,0);
 assert.equal(snow(-20,5),rail,'top rail unchanged');
 assert(snow(-20)>0&&last-snow(-20)<.02,'continuous compression');
 if(sit<.53)assert.equal(snow(-20),initial);
 last=snow(-20);
}
assert(last<initial*.7&&snow(0)===last&&snow(20)===initial);
track.call(world,.018,0,20);benchSnow.call(world,ctx,0,0,1,0,20);
assert(Math.abs(snow(-20)-last)<.01&&Math.abs(snow(0)-last)<.01,'no sudden refill when vacated');
track.call(world,25,0,20);benchSnow.call(world,ctx,0,0,1,0,20);
assert.equal(snow(-20),initial);assert.equal(snow(0),initial);assert.equal(snow(20),last);
console.log('Passed: contact-based snow compression and slow recovery across all seats.');
