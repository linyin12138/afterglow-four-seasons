const assert=require('node:assert/strict'),{PixelPose,PixelRig}=require('../dist/pixel-rig.js');
const girl=PixelPose.seated(1,75),man=PixelPose.seated(1,86),gu=75/112,mu=86/112;
assert.deepEqual(man.knees.map(k=>k.x),[-6.5,6.5],'tall knees align with their hip anchors');assert.deepEqual(man.ankles.map(a=>a.x),man.knees.map(k=>k.x),'tall shins and shoes must share a vertical axis');assert.equal((man.ankles[0].x+man.ankles[1].x)/2,man.hip.x);
const projected=a=>(a.y+143)*460/(460+a.z)-143;
const foot=girl.ankles.reduce((s,a)=>s+projected(a)*gu/2,0);
const girlCalf=foot-girl.knees[0].y*gu,manCalf=(man.ankles[0].y-man.knees[0].y)*mu;
assert(manCalf>girlCalf*1.04&&manCalf<girlCalf*1.16,'taller actor has modestly longer visible shins');assert(Math.abs(man.hip.y*mu+25)<1e-10);assert(Math.abs(man.knees[0].y*mu-girl.knees[0].y*gu)<1e-10,'knee projection follows the same seat plane');assert(man.ankles[0].y*mu>foot+.95,'taller shoes hang slightly lower');
assert(girl.ankles.every((a,j)=>Math.abs(a.x-girl.knees[j].x)<1.1),'relaxed shoes stay under their knees');
assert(Math.abs(girl.ankles[0].x+girl.ankles[1].x)<1,'relaxed legs stay centred');
const calls=[],g={save(){},restore(){},translate(){},scale(){},transform(){},rotate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){}};
const recorder=Object.create(PixelRig.prototype);recorder.frame={};recorder.patch=(...a)=>calls.push({kind:'patch',args:a.slice(1)});recorder.limb=(...a)=>calls.push({kind:'limb',args:a.slice(1)});recorder.drawParts(g,56,122,112,man);
for(let i=0;i<2;i++){const x=43+i*13,shin=calls.findIndex(c=>c.kind==='limb'&&c.args[0]===x&&c.args[1]===101),shoe=calls.findIndex(c=>c.kind==='patch'&&c.args[0]===x&&c.args[1]===116);assert.equal(calls[shin].args[3],15,'pants crop excludes the source shoe rows');assert(shoe>shin,'draw the shoe over the cuff once');}
console.log('Passed: centered taller seated legs, longer shins, stable seat plane, clean cuffs/shoes and near-leg alignment.');
