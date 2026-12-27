const assert=require('node:assert/strict');
const {SeasonReveal,SceneProjection}=require('../dist/season-panorama.js');
assert.equal(typeof SceneProjection.clientPoint,'function','rotated landscape needs inverse pointer mapping');
const rect={left:0,top:0,right:390,bottom:844,width:390,height:844};
assert.deepEqual(SceneProjection.clientPoint(390,0,rect,1169,540,true),{x:0,y:0});
assert.deepEqual(SceneProjection.clientPoint(0,844,rect,1169,540,true),{x:1169,y:540});
assert.equal(typeof SeasonReveal,'function','four seasons needs a gradual reveal controller');
const reveal=new SeasonReveal();reveal.set(true);assert.equal(reveal.value,0,'click must not replace the frame immediately');
reveal.step(.5);assert(reveal.value>0&&reveal.value<.2);const before=reveal.value;reveal.set(false);assert.equal(reveal.value,before,'reversing midway must not snap');reveal.step(.1);assert(reveal.value<before);reveal.set(true);for(let i=0;i<40;i++)reveal.step(.1);assert.equal(reveal.value,1);reveal.set(false);reveal.step(.1);assert(reveal.value>0&&reveal.value<1);for(let i=0;i<40;i++)reveal.step(.1);assert.equal(reveal.value,0);
for(const [width,height,camera] of [[960,540,480],[250,540,610],[1169,540,480]]){
 const v=new SceneProjection(width,height,camera);for(const x of [30,610,718,930]){const screen=v.worldToScreen(x,500),world=v.screenToWorld(screen.x,screen.y);assert(Math.abs(world.x-x)<1e-8);assert(Math.abs(world.y-500)<1e-8);}
 const left=v.screenToWorld(0,0).x,right=v.screenToWorld(width,0).x;assert(Math.abs(right-left-v.visibleWidth)<1e-8);
}
console.log('Passed: gradual reversible reveal, preserved projection, desktop and phone click coordinate round trips.');
