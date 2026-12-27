'use strict';
const {PNG}=require('pngjs');
// Both builds run on the same installed browser, simulated clock and random seed.
// Compare final composited pixels. No resampling, masks, motion compensation or filtering.
require('./scene-harness.cjs')(async({setup,url,save,dir,path,fs,assert})=>{
 const rows=[];
 const cases=[[1280,720,2,'spring'],[1280,720,5,'summer'],[1280,720,8,'autumn'],[1280,720,11,'winter'],[390,844,2,'narrow'],[320,568,5,'small'],[844,390,11,'landscape']];
 for(const [w,h,month,name]of cases){
  const pair=[];
  for(const site of [process.env.BEFORE_URL||'http://127.0.0.1:7507/',url]){
   const p=await setup(w,h,month,true,null,site);
   await p.waitForFunction(()=>d.quality==='detail',null,{polling:40});
   await p.evaluate(()=>{if(el('#debug-auto-rest').checked)el('#debug-auto-rest').click();play(.3,.1)});
   pair.push(p);
  }
  const compare=async(label,scenario)=>{
   const [prior,current]=await Promise.all(pair.map(async p=>{
    if(scenario)await p.evaluate(scenario);
    return Buffer.from(await p.evaluate(()=>el('#scene').toDataURL().split(',')[1]),'base64');
   }));
   const a=PNG.sync.read(prior),b=PNG.sync.read(current);
   assert.deepEqual([b.width,b.height],[a.width,a.height]);
   let count=0,peak=0,abs=0,over=0;
   if(!prior.equals(current))for(let n=0;n<a.data.length;n+=4){
    let local=0;for(let j=n;j<n+4;j++){const delta=Math.abs(a.data[j]-b.data[j]);abs+=delta;local=Math.max(local,delta)}
    if(local)count++;if(local>2)over++;peak=Math.max(local,peak);
   }
   const key=name+'-'+label;
   const pixels=b.width*b.height;
   rows.push({key,w:b.width,h:b.height,pixels,count,peak,over,abs,mean:abs/(3*pixels)});
   fs.writeFileSync(path.join(dir,key+'.png'),current);
   if(over)fs.writeFileSync(path.join(dir,key+'-prior.png'),prior);
   console.log(key,count,'changed',peak,'peak',over,'>2');
  };
  await compare('initial');
  if(name==='spring'){
   await compare('bloom',()=>{hit('bloom');play(2,.1)});
   await compare('step',()=>{key('down','ArrowLeft');play(1.19,.035)});
   await compare('turn',()=>{key('up','ArrowLeft');play(.74,.02)});
   await compare('rest',()=>{play(1.6);hit('crouch');play(1.55)});
   await compare('visit',()=>{ctrl.wake();play(2);m.walk.walkTo(m.walk.bench+m.cat.x-26);play(10,.1);el('#pet-cat').click();play(6,.05);if(!m.rest.visit)throw Error('lap did not start')});
  }
  if(name==='summer'||name==='small')await compare('pond',()=>{hit('koi');play(3.4,.1)});
  if(name==='autumn'||name==='narrow')await compare('seat',()=>{el('#seat-action').click();play(5,.1)});
  if(name!=='spring')await compare('four',()=>{el('#four-view').click();play(4.3,.1)});
  await Promise.all(pair.map(p=>p.close()));save('parity',rows);
 }
 assert.equal(rows.filter(r=>r.over>0).length,0);
}).catch(e=>{console.error(e);process.exitCode=1});
