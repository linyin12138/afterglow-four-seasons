'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),{pathToFileURL}=require('node:url');
const target=process.env.AFTERGLOW_URL||pathToFileURL(path.resolve('余晖-离线预览.html')).href;
const out=path.resolve('verification/fireworks',target.startsWith('file:')?'offline':'local');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));if(target.startsWith('file:'))await p.context().setOffline(true);
  await p.goto(target);await p.waitForSelector('body[data-scene-state=ready]');
  const res=await p.evaluate(()=>{
   const screen=document.createElement('canvas');screen.width=960;screen.height=540;
   const ctx=screen.getContext('2d'),s=new LakeFireworks(),r=[];
   s.view={ox:0,s:1};s.dim=s.intensity=1;
   const tints=[[39,23,25],[139,76,53],[226,163,151],[215,189,147]];
   for(const ink of [[0,0,0],[255,76,25],[27,84,255],[255,181,65],[249,242,229]]){
    s.lights=ink[0]?[{x:288,y:149,radius:285,z:1,depth:435,strength:2,bank:338,color:ink}]:[];
    const g=s.beginForeground(ctx,500,1,1);
    for(const [i,color] of tints.entries()){
     g.fillStyle='rgb('+color+')';g.fillRect(435,396+i*30,90,24);
    }
    s.finishForeground(ctx);
    const image=g.getImageData(0,0,g.canvas.width,g.canvas.height);
    const rgb=(x,y)=>Array.from(image.data.subarray((y*image.width+x)*4,(y*image.width+x)*4+4));
    r.push(tints.map((albedo,i)=>{
     const top=396-s.stripY+i*30;
     return {albedo,lit:rgb(480,top+11),crest:rgb(472,top),left:rgb(435,top+11),right:rgb(524,top+11),
       corner:rgb(435,top),outside:rgb(434,top+11),foot:rgb(478,top+23)};
    }));
   }
   return r;
  });
  fs.writeFileSync(path.join(out,'materials.json'),JSON.stringify({errors,res},null,2));
  assert.deepEqual(errors,[]);
  for(const group of res){
   for(const m of group)assert.equal(m.outside[3],0);
   for(const zone of ['lit','crest','corner','left','right','foot']){
    assert(Math.max(...group[0][zone].slice(0,3))<62,'a dark sample picked up a pale rim on '+zone);
    assert(group[0][zone][0]<group[1][zone][0]*.58,'hair and wood have the same radiance');
    assert(group[1][zone][0]<group[2][zone][0]*.81,'wood and jacket have the same radiance');
   }
  }
  for(const i of [1,2,3]){
   const warm=res[1][i],cold=res[2][i],dark=res[0][i];
   assert(warm.crest[0]-dark.crest[0]>warm.crest[2]-dark.crest[2]+11,'warm incident colour lost');
   assert(cold.crest[2]-dark.crest[2]>cold.crest[0]-dark.crest[0]+4,'blue incident colour lost');
   assert(warm.crest[0]>warm.foot[0]+5,'underside as bright as the top face');
   assert(warm.left[0]>warm.right[0]+3,'left and right faces lit identically');
  }
  console.log('PASS',res.length,'spectra / 4 albedos / 6 normals / no white silhouette');
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,500));process.exitCode=1});
