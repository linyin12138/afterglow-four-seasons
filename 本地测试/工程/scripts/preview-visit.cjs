'use strict';
const fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,'..'),duet=require('../dist/lap-duet');
const script=f=>fs.readFileSync(path.join(dir,'dist',f+'.js'),'utf8');
const png=f=>{const ext=f==='lap'?'webp':'png';return 'data:image/'+ext+';base64,'+fs.readFileSync(path.join(dir,'dist/assets',f+'.'+ext)).toString('base64')};
// Run the actual player in this offline inspector. Include its floor projection
// and the original airborne kitten sprites so exits can be examined as well.
const rig=script('pixel-rig'),code=[rig.slice(0,rig.indexOf('class SeatedLean')),
 rig.slice(rig.indexOf('class ShoreShadow'),rig.lastIndexOf('if(typeof module')),
 script('lap-duet')].join('\n');
if(!code.includes('class PixelRest')||!code.includes('class ShoreShadow'))throw Error('Missing player');
const content=`<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>余晖 · 和小猫坐一会</title>
<style>
:root{color-scheme:dark;--ink:#f6e1cd;--peach:#efb693;--line:#5a4255;--muted:#c5a8ac}
*{box-sizing:border-box}body{margin:0;color:var(--ink);background:radial-gradient(ellipse at 52% 20%,#392631,#1d1925 74%);min-height:100vh;font:14px system-ui,"Microsoft YaHei",sans-serif}
main{max-width:min(862px,calc(99vh + 58px));margin:auto;padding:clamp(12px,3.2vw,33px)}
header,.bar,aside{display:flex;align-items:center;justify-content:space-between;gap:9px}
h1{font:500 clamp(18px,3.5vw,27px) 'Songti SC',SimSun,serif;letter-spacing:1.3px;margin:11px 0 22px}
small,output{color:#eac3ac;font-size:13px;letter-spacing:.5px}
section{overflow:hidden;position:relative;border-radius:16px;background:#4c3645;box-shadow:0 16px 44px #120c1c4d}
canvas{display:block;width:100%;height:auto;max-height:none}
aside{margin-top:15px}aside span{color:var(--muted);font-size:12px}
nav{display:grid;grid-template-columns:repeat(6,1fr);gap:7px;margin:10px 0 12px}
button{color:#f9dac7;cursor:pointer;background:#382d3b;border:1px solid var(--line);border-radius:11px;font-family:inherit;font-size:14px;min-height:41px;padding:7px 11px;touch-action:manipulation}
button:hover{background:#51384a}button[aria-pressed=true]{color:#3f2635;border-color:var(--peach);background:var(--peach)}
button:focus-visible,input:focus-visible{outline:2px solid var(--peach);outline-offset:2px}
input{width:100%;margin:3px 0 14px;accent-color:#f5c6ae;height:26px;cursor:pointer}.bar button{flex:1}output{font-variant-numeric:tabular-nums;text-align:center;min-width:88px}
p{color:var(--muted);font-size:13px;line-height:1.75;margin:14px 0 0}
@media(max-width:620px){nav{grid-template-columns:repeat(3,1fr)}.bar{gap:5px}.bar button{font-size:12px;padding:4px}small{font-size:11px}output{min-width:50px;font-size:11px}button{padding:6px 7px;font-size:13px}h1{margin:9px 0 15px}aside span{font-size:11px}}
@media(max-height:570px) and (orientation:landscape){main{max-width:min(780px,124vh);padding:9px}h1{font-size:17px;margin:4px 0 8px}aside,nav{margin:5px 0}button{min-height:30px;padding:3px 6px}input{margin:1px 0;height:22px}canvas{max-height:none}}
</style>
<main><header><h1>余晖 · 和小猫坐一会</h1><small>逐帧预览</small></header>
<section><canvas width="960" height="544" aria-label="女孩盘腿坐在湖畔，和橘猫玩耍"></canvas></section>
<aside><button id="all" aria-pressed="true">完整过程</button><span id="caption" aria-live="polite">准备画帧…</span><button id="side">猫在左侧</button></aside>
<nav aria-label="单独循环动作">${duet.names.map((n,i)=>'<button data-id="'+i+'">'+n+'</button>').join('')}</nav>
<input type="range" aria-label="当前动作进度" min="0" max="10000" value="0">
<div class="bar"><button id="prev">上一帧</button><button id="play">暂停</button><button id="next">下一帧</button><button id="speed">1×</button><output></output></div>
<p>完整过程从女孩站定开始。选一个动作就能单独循环。点倍速可切到半速或四分之一速，左右方向键可逐帧查看。按空格播放或暂停。</p></main>
<script>
${code}
const SceneSurface={generation:1,watch:e=>e},shade=new ShoreShadow(),rig={},find=s=>document.querySelector(s);
const g=find('canvas').getContext('2d'),slider=find('input'),buttons=[...document.querySelectorAll('nav button')];
const sources=['${png('dusk-ready')}','${png('lap')}','${png('cat-groom-ready')}','${png('cat-actions-ready')}'];
const images=sources.map(src=>Object.assign(new Image(),{src}));
const [shore,atlas,groom,actions]=images;
const cells=(im,w,h,n)=>Array.from({length:n},(_,i)=>({image:im,x:i%4*w,y:Math.floor(i/4)*h}));
const cats=cells(groom,128,128,8),jumps=cells(actions,448,176,16);
let side=-1,selected=-1,running=true,rate=1,variant=0,then=0,time=0,index=0,line=[],length=0,ready=false,last=null;
const fps=60;
function build(){
 // Retain one sample per exposure plus the actual subframe travel of the
 // jump. Keep recorded times so frame stepping never changes real tempo.
 const rng=[.35,.6,.68,.61,.18,.9,.73,.49,.51,.5,.39,.7];let seq=0;
 const rest=new PixelRest(()=>rng[seq++%rng.length]);
 rest.startPet(side,-side);
 if(selected>=0){
  rest.bend=1;rest.time=8;
  Object.assign(rest.visit,{style:selected,variant,cycle:4,lap:1,age:8,
   duration:LapVisit.tempo(selected,variant?.8:.25)});
 }
 line=[];let key='',f=0;
 for(;f<fps*95;f++){
  const v=rest.visit;
  if(!v||selected>=0&&v.cycle!==4)break;
  const id=LapDuet.pose(v,rest.bend);
  const name=v.leaving?(v.lap===1?'轻轻放下':v.lap?'跳回地面':'起身'):rest.bend<1?'慢慢坐下':v.lap===1?(v.cycle===0&&v.clock<.54?'在腿上坐稳':v.restLeft?'在膝头歇一会':LapDuet.names[v.style]):v.lap?'跳上膝头':'伸手邀请';
  const tag=[id,v.lap,rest.bend,v.lap===0&&!v.leaving?(v.age>2.29?2:v.age>2.14?1:0):0,name].join('/');
  if(tag!==key){line.push({t:f/fps,v:Object.assign(new LapVisit(side,Math.random),v),bend:rest.bend,name});key=tag}
  rest.step(1/fps,selected>=0||v.cycle<6);
 }
 length=f/fps;
}
function paint(){
 if(!ready||!line.length)return;
 index=Math.max(0,line.findLastIndex(s=>s.t<=time));const frame=line[index];
 slider.value=Math.round(10000*time/length);
 if(frame===last)return;last=frame;
 const {bend,v,name}=frame;
 find('#caption').textContent=name;find('output').value=(index+1)+' / '+line.length;
 const s=selected<0?2.78:4.33,Y=selected<0?229:224,x=240,u=s*75/224;
 const contact=LapDuet.contact(bend),y=Math.round((Y+contact.depth*s)*2)/2;
 const sprite=LapDuet.draw(v,bend,atlas);
 g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=true;
 g.drawImage(shore,728-x/s,501-Y/s,480/s,272/s,0,0,480,272);
 const veil=g.createLinearGradient(0,0,0,272);veil.addColorStop(0,'rgba(42,17,43,.26)');veil.addColorStop(.71,'rgba(73,34,51,.10)');veil.addColorStop(1,'rgba(43,23,47,.12)');
 g.fillStyle=veil;g.fillRect(0,0,480,272);
 shade.draw(g,x,y,s,rig,sprite,{},728,598,null,contact);
 if(v.lap<1){
  g.fillStyle='rgba(48,30,51,'+((1-v.lap)*.27)+')';g.beginPath();
  g.ellipse(x+v.offset*u,Y-2*s,(10-5*v.lap)*s,1.35*s,0,0,Math.PI*2);g.fill();
 }
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 g.drawImage(sprite,x-112*u,y-244*u,224*u,256*u);
 LapDuet.drawCat(g,v,bend,x,y,s,cats,jumps);
}
function play(next){
 if(next&&time>=length)time=0;
 running=next;then=performance.now();
 find('#play').textContent=next?'暂停':time>=length&&selected<0?'重播':'播放'
}
function select(i){
 selected=i;time=0;last=null;buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 find('#all').setAttribute('aria-pressed',String(i<0));
 find('#side').textContent=side<0?'猫在左侧':'猫在右侧';
 build();paint();play(true)
}
function step(d){time=line[(index+d+line.length)%line.length].t;play(false);paint()}
buttons.forEach((b,i)=>b.onclick=()=>select(i));
slider.oninput=()=>{time=slider.value/10000*length;play(false);paint()};
find('#all').onclick=()=>select(-1);
find('#side').onclick=()=>{side=-side;select(-1)};
find('#prev').onclick=()=>step(-1);find('#next').onclick=()=>step(1);find('#play').onclick=()=>play(!running);
find('#speed').onclick=e=>{rate=rate===1?.5:rate===.5?.25:1;e.target.textContent=rate+'×'};
window.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();play(!running)}
};
function frame(now){
 if(running&&!document.hidden){
  time+=Math.min(1000/24,Math.max(0,now-then)*rate)/1000;
  if(time>=length){
   if(selected<0){time=length;play(false)}
   else{time-=length;variant=1-variant;build()}
  }
  paint();
 }
 then=now;requestAnimationFrame(frame)
}
select(-1);
Promise.all(images.map(im=>im.decode())).then(()=>{
 ready=true;paint();then=performance.now();requestAnimationFrame(frame);
}).catch(()=>{find('#caption').textContent='未能读取画帧，请重新打开'});
</script></html>`;
fs.writeFileSync(path.join(dir,'../和小猫坐一会-逐帧预览.html'),content);
