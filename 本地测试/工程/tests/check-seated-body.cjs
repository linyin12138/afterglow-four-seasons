const assert=require('node:assert/strict'),{PixelPose}=require('../dist/pixel-rig.js');
// The torso must keep its dimensions when leaning; scaling/shearing the waist breaks anatomy.
for(const height of [75,86])for(let step=0;step<=100;step++){
 const t=step/100,p=PixelPose.seated(t,height,1);
 assert.equal(p.torsoScale,1,'sitting must preserve the original torso length');
 assert(Math.abs(p.lean)<=.21,'shoulder rest must use a modest inclination');
 assert.equal(p.headShift,0,'the head must not detach or slide along the neck');
 const flat=PixelPose.seated(0,height),down=PixelPose.seated(1,height);
 if(t<.22)assert(p.ankles.every(a=>a.y===flat.ankles[0].y),'the initial bend keeps the heels planted');
 if(t>=.36&&t<=.8)assert(p.ankles.every(a=>a.y<-6)&&p.hip.y<down.hip.y,'shoes and hip move together');
 if(t>=.955)assert.deepEqual(p.ankles,down.ankles,'no late leg switch');
}
const plain=PixelPose.seated(1),near=PixelPose.seated(1,75,1),man=PixelPose.seated(1,86);
const rotate=(x,y,a)=>({x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)});
const head=rotate(12,-33,near.lean),shoulder=rotate(-15,-25.8,man.lean);
const distance=Math.hypot(658+head.x*75/112-(680+shoulder.x*86/112),(near.hip.y+head.y)*75/112-(man.hip.y+shoulder.y)*86/112);
assert(distance<1.5,'head rests at the taller companion shoulder with hips planted');
assert.deepEqual(near.hip,plain.hip);assert.deepEqual(near.ankles,plain.ankles);
console.log('Passed: bounded inclination, stable anatomy and seated shoulder contact.');
