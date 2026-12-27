'use strict';
// One fresh scene per take. Source pixels and motion measurements are captured on the
// same 60 Hz clock, BEFORE encoding. No art is substituted and no extra poses are inserted.
const cp=require('node:child_process'),{once}=require('node:events');
require('./scene-harness.cjs')(async({setup,fs,path,assert,errors})=>{
 const out=path.resolve('verification/motion',process.env.MOTION_LABEL||'current');
 fs.mkdirSync(out,{recursive:true});
 const W=360,H=248,FPS=60;
 const cuts=[
  ['walk','起步、反向与收脚',8,10.5,600,464],
  ['rest','背身蹲下与起身',2,9,610,464],
  ['seat','入座、反悔与起身',11,9,660,464],
  ['lean','坐稳、靠肩与离座',8,9,675,464],
  ['lap','小猫上膝与六种互动',2,68,758,464],
  ['pounce','追蝶起跳与落地',2,5,763,464],
  ['balloon','单飞、跳凳与断绳',8,16,713,405],
  ['hair','凤蝶落发与离开',2,22,610,443],
  ['perch','靠肩时凤蝶停驻',2,26,670,449],
  ['lotus','展叶与开花',5,20,550,393],
  ['pond','荷叶下的锦鲤',5,12,559,400],
  ['lake','湖面、鱼跃与水波',8,5,487,404],
  ['wind','花海与微风',2,7,420,478],
  ['autumn','雨丝与落叶',8,8,540,435],
  ['snow','初雪与湖雾',11,6,572,339]
 ];
 const requested=process.env.MOTION_CLIPS?process.env.MOTION_CLIPS.split(','):null;
 for(const [id,title,month,time,wx,wy] of cuts){
  if(requested&&!requested.includes(id))continue;
  const p=await setup(1920,1080,month);
  await p.waitForFunction(()=>d.quality==='detail',null,{polling:35});
  const total=Math.round(time*FPS);
  const init=await p.evaluate(async({id,wx,wy,W,H,FPS})=>{
   const src=el('#scene');if(src.width!==1920||src.height!==1080)throw Error('Expected 1920 × 1080');
   const c=document.createElement('canvas');c.width=W;c.height=H;
   const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;
   const probe=document.createElement('canvas');probe.width=112;probe.height=128;
   const ctx=probe.getContext('2d',{willReadFrequently:true});
   if(el('#debug-auto-rest').checked)el('#debug-auto-rest').click();
   play(.65,.05);
   if(id==='lap'){
    m.walk.walkTo(725);play(8);
    for(let t=0;t<60&&el('#pet-cat').hidden;t++){await new Promise(ok=>setTimeout(ok,32));step()}
    if(el('#pet-cat').hidden)throw Error('cat unavailable');
   }
   if(id==='wind'){hit('bloom');play(1)}
   if(id==='pond'){hit('koi');play(2)}
   if(id==='snow'){play(19);hit('winter-mist')}
   if(id==='lotus')play(17,.25);
   if(id==='autumn')play(42,.25);
   if(id==='lean'||id==='balloon'||id==='perch'){
    el('#debug-partner').value='mystery';hit('partner');
    for(let j=0;j<120&&(!d.companionId||d.companionId!=='mystery');j++){await new Promise(ok=>setTimeout(ok,20));step()}
    if(d.companionId!=='mystery')throw Error('guest unavailable');
    play(.55);hit('clear-balloons');
   }
   if(id==='perch'){el('#seat-action').click();play(5,.04);hit('butterfly:hair')}
   if(id==='pounce')hit('butterfly:chase');
   if(id==='hair')hit('butterfly:hair');
   const x=Math.max(0,Math.min(src.width-W,wx*2-W/2)),y=Math.max(0,Math.min(src.height-H,wy*2-H/2));
   let body=null,old=null,shape=null,shoal=null;
   const draw=PixelRig.prototype.draw;
   PixelRig.prototype.draw=function(...a){const out=draw.apply(this,a);if(a[5])body=a[5];return out};
   const koi=KoiShoal.prototype.step;KoiShoal.prototype.step=function(...a){shoal=this.fish;return koi.apply(this,a)};
   const seat=()=>el('#seat-action').click();
   const cues={
    walk:{18:()=>key('down','ArrowLeft'),152:()=>key('up','ArrowLeft'),303:()=>key('down','ArrowRight'),391:()=>{key('up','ArrowRight');key('down','ArrowLeft')},492:()=>key('up','ArrowLeft')},
    rest:{20:()=>ctrl.crouch(5)},seat:{12:seat,175:seat,198:seat,325:seat,345:seat,418:seat},
    lean:{18:seat,374:seat},lap:{12:()=>el('#pet-cat').click(),3850:()=>el('#pet-cat').click()},
    balloon:{10:()=>hit('balloons'),120:()=>hit('release'),270:()=>hit('cat:jump-up')},
    lake:{26:()=>ctrl.fish({height:23,direction:1,position:.485}),188:()=>src.dispatchEvent(new PointerEvent('pointerdown',{clientX:988,clientY:798,button:0,bubbles:true}))},
    wind:{18:()=>hit('breeze'),245:()=>hit('breeze')}
   };
   const q=n=>Number.isFinite(n)?Math.round(1000*n)/1000:null;
   const sample=(i,rgba)=>{
    let sad=0,peak=0,active=0;
    if(old)for(let j=0;j<rgba.length;j+=4){
     const e=Math.abs(rgba[j]-old[j])+Math.abs(rgba[j+1]-old[j+1])+Math.abs(rgba[j+2]-old[j+2]);
     sad+=e;if(e>72)active++;if(e>peak)peak=e;
    }
    old=rgba;
    const w=m.walk,v=m.rest.visit,cat=m.cat,b=m.couple,a=m.butterflies.flock.find(b=>b.kind==='idle'||b.kind==='chase'||b.kind==='seated');
    const result={i,sad:q(sad/(W*H*3)),active,peak,mode:w.state,x:q(w.x),heading:q(w.heading),sit:q(w.sit),lean:q(+d.headLean),bend:q(m.rest.bend),
     cat:d.catAction,flip:cat.sample().flip,catPose:cat.sample().pose,catX:q(cat.x),catY:q(cat.y),catAt:d.catSurface,cel:v?LapDuet.pose(v,m.rest.bend):-1,lap:q(v?.lap),atRest:!!v?.restLeft&&!v.leaving,
     opening:a?.state==='hair'?q(ButterflyLife.restingSpread(a,a.age-(a.arrive||0)-(a.stop||0)-(a.arc||0))):null,
     tied:b.tethered.length,flight:b.flying.length,hair:a?.state,wing:a?[q(a.x),q(a.y)]:null};
    if(id==='balloon')result.loose=b.flying.map(item=>{const p=b.sample(item);return [q(p.x),q(p.y),q(p.alpha)]});
    if(id==='pond'&&shoal)result.fish=shoal.map(f=>[q(f.headX),q(f.headY),q(f.angle)]);
    if(body&&['walk','rest','seat','lean','lap'].includes(id)){
     ctx.clearRect(0,0,112,128);ctx.drawImage(body,0,0,112,128);
     const r=ctx.getImageData(0,0,112,128).data;
     let lo=128,hi=-1,left=112,right=-1,area=0,change=0,holes=0;
     for(let y=0;y<128;y++){
      let row=0;
      for(let xx=0;xx<112;xx++){
       const k=(y*112+xx)*4+3,inside=r[k]>100;
       if(shape&&inside!==(shape[k]>100))change++;
       if(!inside)continue;
       area++;row++;lo=Math.min(lo,y);hi=y;left=Math.min(left,xx);right=Math.max(right,xx);
      }
      if(!row&&hi>=0&&y<=120)holes++;
     }
     shape=r;Object.assign(result,{lo,hi,left,right,area,change,holes:Math.max(0,holes-Math.max(0,120-hi))});
    }
    return result;
   };
   window.motionChunk=(start,n)=>{
    const frames=[],samples=[];
    for(let i=start;i<start+n;i++){
     cues[id]?.[i]?.();step(1000/FPS);
     g.drawImage(src,x,y,W,H,0,0,W,H);
     const a=g.getImageData(0,0,W,H).data;
     samples.push(sample(i,a));
     const u=new Uint8Array(a.buffer);let code='';
     if(u.toBase64)code=u.toBase64();else{for(let j=0;j<u.length;j+=16384)code+=String.fromCharCode(...u.subarray(j,j+16384));code=btoa(code)}
     frames.push(code);
    }
    return {frames,samples};
   };
   return {x,y,W,H,FPS,labels:LapDuet.names};
  },{id,wx,wy,W,H,FPS});
  const pathOut=path.join(out,id+'.mp4');
  const ff=cp.spawn(process.env.FFMPEG_PATH||'ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r',''+FPS,'-i','pipe:0','-an','-vf','scale=iw*2:ih*2:flags=neighbor','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-g','30','-pix_fmt','yuv420p','-movflags','+faststart',pathOut],{windowsHide:true,stdio:['pipe','ignore','inherit']});
  const ended=once(ff,'exit'),all=[];
  try{
   for(let i=0;i<total;i+=12){
    const {samples,frames}=await p.evaluate(a=>motionChunk(...a),[i,Math.min(12,total-i)]);
    all.push(...samples);
    for(const raw of frames){const buf=Buffer.from(raw,'base64');assert.equal(buf.length,W*H*4);if(!ff.stdin.write(buf))await once(ff.stdin,'drain')}
   }
  }finally{ff.stdin.end();await p.close()}
  assert.equal((await ended)[0],0);
  const summary={id,title,total,init,peakMoves:all.slice().sort((a,b)=>b.active-a.active).slice(0,6).map(r=>r.i),actions:[...new Set(all.map(r=>r.cat))],maxLean:Math.max(...all.map(r=>r.lean||0)),flight:Math.max(...all.map(r=>r.flight)),hair:[...new Set(all.map(r=>r.hair))],states:[...new Set(all.map(r=>r.mode))]};
  fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify({...summary,all}));console.log(id,total,summary.peakMoves.join(','),summary.actions.join(','),summary.hair.join(','),summary.flight,summary.maxLean,summary.states.join(','));
  assert(all.some(r=>r.active>0));assert.deepEqual(errors,[]);
 }
}).catch(e=>{console.error(e);process.exitCode=1});
