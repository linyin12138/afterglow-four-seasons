const fs=require('fs'),path=require('path'),{pathToFileURL}=require("url"),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),assert=require('assert/strict');
const out=path.join(__dirname,'../verification/natural',process.env.STAGE||'current');fs.mkdirSync(out,{recursive:true});
const save=(n,b)=>fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(b.split(',')[1],'base64'));
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true}),errors=[];
async function setup(month,width=1440,height=810){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:width<900?2:1,isMobile:width<900,hasTouch:width<900});
 p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
 await p.addInitScript(m=>{
  Date.prototype.getMonth=()=>m;let seed=17809;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  let q=0,t=22000;const frames=new Map();
  window.requestAnimationFrame=f=>{frames.set(++q,f);return q;};window.cancelAnimationFrame=k=>frames.delete(k);
  window.step=(ms=17)=>{t+=ms;const a=[...frames.values()];frames.clear();a.forEach(f=>f(t));};
  window.play=(seconds,dt=.25)=>{for(let i=0;seconds>1e-7&&i<12000;i++,seconds-=dt)step(1000*Math.min(dt,seconds));};
 },month);
 await p.goto(process.env.AFTERGLOW_URL);
 await p.waitForFunction(()=>document.body.dataset.sceneState==='ready'&&document.body.dataset.quality==='detail'&&document.querySelector('#cat-interact:not([hidden])'),null,{timeout:16000,polling:50});
 await p.evaluate(()=>{
  window.ctrl=LocalDebug.controller;window.m=ctrl.m;window.el=s=>document.querySelector(s);window.canvas=el('#scene');
  window.grab=(x,y,w,h,scale=1)=>{
   const d=document.createElement('canvas'),r=canvas.height/540;d.width=w*scale;d.height=h*scale;
   const g=d.getContext('2d');g.imageSmoothingEnabled=scale<r;
   const left=+document.body.dataset.cameraX-canvas.width/(2*r);
   g.drawImage(canvas,Math.round((x-left)*r),Math.round(y*r),w*r,h*r,0,0,d.width,d.height);
   return d.toDataURL();
  };
  const fn=SeasonWorld.prototype.step;
  SeasonWorld.prototype.step=function(...args){if(!window.world)window.world=this;return fn.apply(this,args);};
  step();step(20);
 });
 return p;
}
try{

 const records=[];
 for(const width of [1440,390]){
  const p=await setup(3,width,width===1440?810:844);
  const closeups=[];
  const button=async command=>p.evaluate(c=>document.querySelector('[data-debug="'+c+'"]').click(),command);
  const until=async state=>p.evaluate(state=>{
   for(let i=0;i<108&&!m.butterflies.flock.some(b=>b.kind==='seated'&&b.state===state);i++)step(175);
   if(!m.butterflies.flock.some(b=>b.kind==='seated'&&b.state===state))throw Error('missing '+state+' after '+m.walk.state+': '+m.butterflies.flock.map(b=>b.kind+'/'+b.state));
  },state);
  const sample=async (name,t,x=610,y=438,w=84,h=74)=>{
   const result=await p.evaluate(({t,x,y,w,h})=>{
    play(t,.15);const b=m.butterflies.flock.find(f=>f.state==='chase')||m.butterflies.flock.find(f=>f.state==='hair'||f.state==='rail');
    return {shot:grab(x-w/2,y-h/2,w,h,4),wing:b?[b.kind,b.state,b.x,b.y,b.tilt??0]:[],pose:m.walk.state,head:ctrl.environment().girl,cat:m.cat.action};
   },{t,x,y,w,h});
   if(['standing','seated','mystery'].includes(name)){
    const [kind,state,ax,ay,tilt]=result.wing;
    assert.equal(state,'hair');assert.equal(kind,result.head.kind);
    assert.equal(ax,result.head.x);assert.equal(ay,result.head.y);assert.equal(tilt,result.head.tilt);
    if(name==='standing')assert(tilt<0&&ax>610&&ax<=613.5);
    if(name==='seated')assert(Math.abs(ax-658)<.08&&Math.abs(tilt)<.003);
    if(name==='mystery')assert(tilt>.112&&tilt<.2&&ax>663);
    closeups.push(await p.evaluate(([cx,cy])=>grab(cx-32,cy-17,64,44,6),[ax+(name==='mystery'?5:0),ay]));
   }
   save(name+'-'+width,result.shot);delete result.shot;records.push({width,name,...result});return result;
  };
  await button('butterfly:hair');
  await sample('orbit',2.3);
  assert.equal((await sample('standing',3)).wing[0],'idle');
  await button('sit');
  await until('rail');const board=await sample('landing',.55,655,459,126,106);
  assert.equal(board.pose,'seated');assert.equal(board.wing[1],'rail');
  await until('hair');assert.equal((await sample('seated',.65,655,459,126,106)).wing[0],'seated');
  await button('stand');
  await sample('departed',1.7,655,459,126,106);
  await button('couple');
  await p.waitForFunction(()=>document.body.dataset.companionId==='mystery',null,{polling:40});
  await until('hair');const couple=await sample('mystery',.67,664,459,126,106);
  assert.equal(couple.wing[0],'seated');assert(couple.wing[2]>668-4);
  await button('butterfly:chase');
  const chase=await sample('chase',1.94,750,476,94,64);
  assert.equal(chase.cat,'pounce');assert.equal(chase.wing[1],'chase');
  const boardShot=await p.evaluate(async frames=>{
   const c=document.createElement('canvas');c.width=1156;c.height=316;
   const g=c.getContext('2d');g.fillStyle='#241d29';g.fillRect(0,0,c.width,c.height);
   g.textAlign='center';g.font='18px "Microsoft YaHei", sans-serif';g.fillStyle='#edd4c8';
   for(let i=0;i<3;i++){
    const im=new Image();im.src=frames[i];await im.decode();g.drawImage(im,386*i,0);
    g.fillText(['站立 · 右翅顺着发顶','独坐 · 后脑正中','靠肩 · 随头微倾'][i],386*i+192,296);
   }return c.toDataURL();
  },closeups);
  save('hairpin-'+width,boardShot);
  await p.close();
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'wing-visual.json'),JSON.stringify({records,errors},null,2));
 console.log('Spring visits verified on desktop and phone',records.length);
 }finally{await browser.close();} })().catch(e=>{console.error(e);process.exitCode=1});
