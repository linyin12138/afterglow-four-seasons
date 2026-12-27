'use strict';
// This file belongs only to the separately packaged LOCAL preview.
class LocalDebugController{
 constructor(models,environment){this.m=models;this.environment=environment;this.restingMode='groom';this.autoRest=true;}
 prepare(){this.m.cat.cooldown=Infinity;if(this.m.cat.state==='rest')this.m.cat.action=this.m.cat.restMode=this.restingMode;}
 restEligible(eligible){return eligible&&(this.autoRest===true||!!this.m.rest.action);}
 stepFish(dt,v){if(this.m.fish.active)this.m.fish.step(dt,v);}
 stepLyrics(dt){this.m.lyrics.step(dt);}
 force(model,values,run){const original=model.random;let i=0;model.random=()=>i<values.length?values[i++]:original();try{return run();}finally{model.random=original;}}
 fish({height=20,direction=0,position}={}){
  const v=this.environment();
  if(!this.m.fish.jump(v,{height,direction,position}))throw Error('这里已结冰，请先切换到春、夏或秋并等湖面解冻。');
 }
 butterfly(mode){
  const v=this.environment();
  if(mode==='hair'&&!v.girl)throw Error('先停步或坐稳，再邀请蝴蝶。');
  // Keep a real visitor in place. Pressing preview during a natural
  // visit must neither reset its timer nor spawn a second hair ornament.
  if(mode==='hair'){
   const visitor=this.m.butterflies.flock.find(b=>b.kind===v.girl.kind&&b.state!=='leave');
   if(visitor)return visitor.state==='hair'?'蝴蝶正落在发间，稍后会自己飞走。':'蝴蝶正在飞向她，等它慢慢停好。';
  }
  if(mode==='chase'&&(!v.cat||v.cat.petting||v.cat.state!=='rest'||v.cat.surface!=='ground'))throw Error('请等小猫回到地面休息，或先点「跳回地面」。');
  const chosen=this.m.butterflies.spawn(v,mode);
  if(!chosen&&(mode==='blue'||mode==='jade'))throw Error('已经有两只凤蝶在访花，等一只飞远就能再邀请。');
  if(!chosen&&mode==='hair')throw Error('已有蝴蝶飞来，请等它离开。');
  if(!chosen&&mode==='chase')throw Error('请先走到小猫附近，等它停下。');
  if(!chosen)throw Error('请先让长凳左端进入画面，或等上一只蝴蝶离开。');
 }
 pop(){
  const c=this.m.couple;
  if(!c.flying.length)this.release('random');
  const b=c.flying.find(f=>f.flightAge<56&&f.popAt>f.flightAge+1);
  if(!b)throw Error('请等上一只气球飘远，再放飞一只。');
  // Give the ribbon room to clear the tied cluster before the preview burst.
  const clearance=10.5+Math.max(0,b.startY-408)*.158;
  b.popAt=Math.max(b.flightAge+1.6,clearance);
 }
 crouch(seconds=10,phrase='我好累啊'){
  const {walk,rest}=this.m;if(walk.state!=='idle'||walk.auto||walk.target!==null||rest.action)throw Error('请先起身、停止漫步，等人物站稳后再蹲下。');
  rest.wait=0;this.force(rest,[0,(Math.max(5,Math.min(15,Number(seconds)||10))-5)/10,phrase==='累了'?.9:.1],()=>rest.step(0,true));
 }
 wake(){if(this.m.rest.action)this.m.rest.step(0,false);}
 balloons(){const c=this.m.couple,v=this.environment();if(!v.present)throw Error('请先召唤神秘美男子。');if(c.tethered.length||c.flying.length)throw Error('已有气球，请先清除气球再重新出现。');c.spawnBalloons(v);this.prepare();}
 release(kind='random'){
  const c=this.m.couple,v=this.environment();if(!v.present||!c.tethered.length)throw Error('请先让一束气球出现。');
  const candidates=c.tethered.map((b,i)=>({b,i})).filter(({b})=>kind==='random'||(kind==='heart'?b.heart:!b.heart));if(!candidates.length)throw Error('剩余气球中没有这一类型。');
  const index=candidates[Math.floor(Math.random()*candidates.length)].i;c.releaseWait=0;
  this.force(c,[0,(index+.5)/c.tethered.length],()=>c.step(0,v));this.prepare();
 }
 scatter(){if(!this.m.couple.tethered.length)throw Error('没有系在凳子上的气球。');this.m.couple.cutByCat(this.environment().sunX);this.prepare();}
 clearBalloons(){this.m.couple.tethered.length=this.m.couple.flying.length=0;this.m.couple.tieAnchor=null;this.m.couple.bursts.length=0;this.prepare();}
 catAction(action){const c=this.m.cat,v=this.environment();if(c.petting)throw Error("请先等女孩摸完小猫。");if(c.state==='acting'&&['jump-up','jump-down','pounce'].includes(c.action))throw Error('小猫正在跳跃，请落稳后再换动作。');if(action==='jump-up'&&c.surface==='bench')throw Error('小猫已经在长凳上。');if(action==='jump-down'&&c.surface!=='bench')throw Error('小猫已经在地面。');if(action==='jump-up'&&v.benchOccupied)throw Error('当前伙伴占了猫的座位，请移除伙伴或换成神秘男子。');
  if(action==='groom'||action==='watch'){this.restingMode=action;c.action=c.restMode=action;c.state='rest';c.time=0;c.cooldown=Infinity;}else c.start(action,v);
 }
 nextLyric(source){this.m.lyrics.next(source);}
 stopLyric(){const l=this.m.lyrics;if(l.enabled)l.toggle(l.source);}
 wind(direction){this.m.couple.windTarget=direction*6;this.m.couple.windWait=8;}
}
const LocalDebug={
 bind(api){
  const controller=new LocalDebugController(api.models,api.environment);this.controller=controller;controller.prepare();
  document.body.dataset.buildEdition='local-manual';document.title='余晖 · 本地后台测试版（未上线）';
  const style=document.createElement('style');style.textContent=`
  #local-debug-panel{position:absolute;z-index:300;right:8px;top:8px;width:min(370px,calc(100% - 16px));max-height:calc(100% - 16px);overflow:auto;box-sizing:border-box;padding:16px;border:1px solid #d3bca766;border-radius:16px;background:#2b2435f5;color:#f7e7d3;font:14px/1.6 'Microsoft YaHei',sans-serif;box-shadow:0 10px 40px #0008;overscroll-behavior:contain;text-align:left}
  #local-debug-panel[hidden]{display:none}#local-debug-panel h2{font-size:17px;margin:0 32px 3px 0}#local-debug-panel h3{font-size:15px;margin:16px 0 8px;border-top:1px solid #ffffff22;padding-top:10px}#local-debug-panel p{margin:4px 0;font-size:13px;color:#dfc8b6}#local-debug-panel button,#local-debug-panel select{font:inherit;color:inherit;border:1px solid #d6bca955;border-radius:7px;background:#524359;padding:7px 9px;cursor:pointer;min-height:36px;box-sizing:border-box}#local-debug-panel button:hover{background:#695268}#local-debug-panel button:disabled{opacity:.5}#local-debug-panel select{background:#3b3045;max-width:100%}#local-debug-panel .debug-row{display:flex;flex-wrap:wrap;gap:7px;margin:7px 0;align-items:center}#local-debug-panel label{display:flex;gap:7px;align-items:center;flex-wrap:wrap}#local-debug-panel input[type=range]{width:130px}#local-debug-close{position:absolute;right:12px;top:10px;padding:2px 9px!important;font-size:22px!important;background:transparent!important}#local-debug-status{position:relative;margin:8px 0 0;padding:8px;background:#1d1a26;color:#ffe4ae;min-height:22px;font-size:13px}#local-debug-panel .local-warning{border-left:3px solid #dfb981;padding-left:9px;margin-top:8px}
  #local-debug-panel .debug-head{position:sticky;top:-16px;z-index:3;margin:-16px -16px 12px;padding:16px;background:#2b2435;border-bottom:1px solid #d3bca733} 
  #local-debug-panel{background:linear-gradient(150deg,#392c40fa,#282234fa);color:#f9e8d5;scroll-padding:104px 10px 16px;scrollbar-color:#cba59470 transparent;scrollbar-width:thin;accent-color:#f5c99e}
  #local-debug-panel .debug-head{padding:13px 16px 10px;background:linear-gradient(145deg,#3b2f42,#32293d);box-shadow:0 6px 12px #18102020}
  #local-debug-panel[data-side="left"]{right:auto;left:8px}
  #local-debug-panel .debug-heading{display:flex;gap:9px;align-items:center;margin-right:38px;flex-wrap:wrap}
  #local-debug-panel .debug-heading h2{font-size:16px;margin:0;font-weight:500;letter-spacing:.04em}
  #local-debug-panel .debug-heading label{font-size:12px;color:#e7c9b2;cursor:pointer;gap:2px;margin-left:auto}
  #local-debug-status{padding:5px 9px;border-radius:6px;min-height:0;color:#f5d6b2;background:#211a2c85;font-size:12px}
  #local-debug-panel h3{font:500 14px/1.5 "Microsoft YaHei",sans-serif;color:#ffd7b1;letter-spacing:.08em}
  #local-debug-panel button,#local-debug-panel select{font-size:13px;background-color:#69526965;border-color:#f5ccb636;transition:background-color .17s,color .17s,box-shadow .17s,border-color .17s}
  #local-debug-panel select{background-color:#44344b;color-scheme:dark}
  #local-debug-panel input{cursor:pointer}
  #local-debug-panel output{font-variant-numeric:tabular-nums;color:#ffdaa8}
  #local-debug-panel [data-debug]:is(:active,.ran){color:#fff5dc;background-color:#9b6858;border-color:#eab989}
  #local-debug-panel :focus-visible{outline-offset:2px}
  #local-debug-panel #local-debug-close{border:0;right:9px;top:7px;width:34px;height:34px;display:grid;place-content:center;line-height:1}
  #stage:has(#local-debug-panel:not([hidden])) #hint{visibility:hidden}
  @container (max-height:450px){#stage .hint{bottom:max(4px,env(safe-area-inset-bottom));font-size:10px}}
  #local-debug-panel .local-warning{font-size:12px;border:0;padding:0;color:#d7c1b8}
  @container (min-width:558px) and (max-width:815px){
   #local-debug-panel{width:clamp(278px,calc(50% - 24px),370px)}
   #local-debug-panel .debug-heading{gap:4px}
   #local-debug-panel .debug-heading h2{font-size:14px;letter-spacing:0}
   #local-debug-panel input[type=range]{width:94px}
   #local-debug-panel .debug-heading label{font-size:11px}
  }
  @media(prefers-reduced-motion:no-preference){#local-debug-panel:not([hidden]){animation:petals-in .2s ease-out}}
  @media(max-height:420px){#local-debug-panel .debug-head{padding-block:9px}}
  @media(max-width:350px){#local-debug-panel .debug-heading{gap:4px}#local-debug-panel .debug-heading h2{font-size:14px;letter-spacing:0}#local-debug-panel input[type=range]{width:99px}}
  `;document.head.append(style);
  const launch=document.createElement('button');launch.id='local-debug-launch';launch.className='icon';launch.title='本地测试后台';launch.setAttribute('aria-label',launch.title);launch.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 7h3m5 0h8M4 17h8m5 0h3"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/></svg>';launch.setAttribute('aria-expanded','false');launch.setAttribute('aria-controls','local-debug-panel');
  const panel=document.createElement('aside');panel.id='local-debug-panel';panel.hidden=true;panel.setAttribute('aria-label','本地手动测试后台');panel.innerHTML=`
  <div class="debug-head"><div class="debug-heading"><h2>本地后台测试版</h2><label><input type="checkbox" id="debug-dismiss">触发后收起</label></div><button id="local-debug-close" aria-label="关闭测试后台">×</button><div id="local-debug-status" role="status">选择一个动作，直接在场景中预览。</div></div>
  <p class="local-warning">本地测试 · 鱼跃和小猫上凳由你点选。站稳后可自动蹲下，春蝶和气球保留随机判定。点小猫也能打开面板。</p>
  <h3>人物与伙伴</h3><div class="debug-row"><select id="debug-partner" aria-label="选择伙伴"><option value="none">无伙伴</option><option value="mystery">神秘美男子</option><option value="xue">薛之谦</option><option value="gem">邓紫棋</option><option value="jj">林俊杰</option></select><button data-debug="partner">应用伙伴</button></div>
  <div class="debug-row"><button data-debug="couple">一键情侣落座</button><button data-debug="sit">坐下</button><button data-debug="stand">起身 / 停止漫步</button></div>
  <label><input type="checkbox" id="debug-auto-rest" checked>站稳后自动蹲下 · 每秒 5.21%</label>
  <label>蹲下休息 <input id="debug-rest-time" type="range" min="5" max="15" value="10"><output id="debug-rest-value">10 秒</output></label><div class="debug-row"><select id="debug-rest-phrase" aria-label="蹲下气泡"><option>我好累啊</option><option>累了</option></select><button data-debug="crouch">蹲下</button><button data-debug="wake">结束蹲下</button></div>
  <h3>鱼跃出水面</h3><label>跃起高度 <input id="debug-fish-height" type="range" min="8" max="35" value="20"><output id="debug-fish-value">20</output></label><label><input id="debug-fish-random" type="checkbox" checked>每次随机选点</label><label>指定位置 <input id="debug-fish-position" type="range" min="10" max="90" value="50"></label><div class="debug-row"><select id="debug-fish-direction" aria-label="鱼跃方向"><option value="0">随机方向</option><option value="1">向右跃</option><option value="-1">向左跃</option></select><button data-debug="fish">触发鱼跃</button></div>
  <h3>夏日荷塘</h3><div class="debug-row"><button data-debug="koi">荷下观锦鲤</button></div><p>看长凳左上方。两尾红鲤和一尾金鲤在荷叶间穿游。</p>
  <h3>春日花海与蝴蝶</h3><div class="debug-row"><button data-debug="bloom">花海盛开</button><button data-debug="breeze">风过花海</button></div><p>春天会自然飞过。这里可跨季试飞，坐稳时先停凳，再落在发间。站定时落在头发右上方。</p>
  <div class="debug-row"><button data-debug="butterfly:blue">孔雀蓝凤蝶</button><button data-debug="butterfly:jade">翡翠绿凤蝶</button></div>
  <div class="debug-row"><button data-debug="butterfly:far">向湖面飞远</button><button data-debug="butterfly:perch">停在长凳左端</button></div>
  <div class="debug-row"><button data-debug="butterfly:hair">蝴蝶落发间</button><button data-debug="butterfly:chase">小猫追蝶</button></div>
  <h3 id="debug-cat-heading">小猫动作</h3><div class="debug-row"><button data-debug="cat:jump-up">跳上长凳</button><button data-debug="cat:jump-down">跳回地面</button><button data-debug="cat:groom">舔毛</button><button data-debug="cat:watch">看日落</button><button data-debug="cat:stretch">伸懒腰</button><button data-debug="cat:scratch">挠耳朵</button><button data-debug="cat:walk">走动</button><button data-debug="cat:lie">趴下</button></div>
  <h3>气球事件</h3><p>神秘男子出现时有 35% 的机会带来 8 只气球。每秒有 5.21% 的机会飞走一只。每只放飞后只判定一次，有 2% 的机会无声破裂。猫跳上长凳会弄断剩下的绳子。</p><div class="debug-row"><button data-debug="balloons">出现一束气球</button><button data-debug="clear-balloons">清除气球</button></div><div class="debug-row"><select id="debug-balloon-kind" aria-label="放飞气球类型"><option value="random">随机一只</option><option value="ordinary">普通气球</option><option value="heart">爱心气球</option></select><button data-debug="release">随机放飞一只</button><button data-debug="scatter">全部散飞</button><button data-debug="pop">指定破裂一次</button></div>
  <div class="debug-row"><button data-debug="wind-left">左阵风</button><button data-debug="wind-right">右阵风</button><button data-debug="wind-calm">风停 · 缓慢回摆</button></div>
  <h3>歌词与场景</h3><p>歌手入座后会不时浮现一句歌词。可在人物卡片关闭，或在这里提前换一句。</p><div class="debug-row"><select id="debug-lyric-source" aria-label="歌词来源"><option value="xue">薛之谦</option><option value="gem">邓紫棋</option><option value="jj">林俊杰</option></select><button data-debug="lyric">提前换一句</button><button data-debug="stop-lyric">关闭歌词</button></div><div class="debug-row"><button data-debug="season:0">春</button><button data-debug="season:1">夏</button><button data-debug="season:2">秋</button><button data-debug="season:3">冬</button><button data-debug="four">四季同屏</button></div><div class="debug-row"><button data-debug="winter-mist">冬日湖雾</button></div>
  `;
  document.querySelector('#tool-drawer').append(launch);document.querySelector('#stage').append(panel);let personRequest=0;controller.cancelPendingSeat=()=>{personRequest++;};const $=s=>panel.querySelector(s),status=(text,error=false)=>{const note=$('#local-debug-status');note.dataset.result=error?'error':'ok';note.textContent=text;};
  // Sync only on a real guest or lyric change. Do not overwrite a
  // pending manual selection when an unrelated control refreshes.
  let lastGuest='none',lastSource=null;
  LocalDebug.syncGuest=(guest,source)=>{
   if(guest!==lastGuest)$('#debug-partner').value=guest;
   if(source&&source!==lastSource)$('#debug-lyric-source').value=source;
   lastGuest=guest;lastSource=source;
  };
  const autoRest=$('#debug-auto-rest');
  controller.autoRest=autoRest.checked;
  autoRest.onchange=()=>{controller.autoRest=autoRest.checked;};
  const close=(keyboard=true)=>{panel.hidden=true;launch.setAttribute('aria-expanded','false');document.querySelector(keyboard?'#more-tools':'#scene').focus({preventScroll:true});};
  const placePanel=()=>{
   const stage=document.querySelector('#stage');
   // Keep the actor and the right end of the bench visible on large screens.
   // Never relocate controls underneath a pointer while the panel is open.
   const center=Number(document.body.dataset.cameraX)||480;
   panel.dataset.side=stage.clientWidth>=558&&api.models.walk.x>=center?'left':'right';
  };
  launch.onclick=()=>{placePanel();panel.hidden=!panel.hidden;launch.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden){api.stopInput();$('#local-debug-close').focus({preventScroll:true});}};$('#local-debug-close').onclick=e=>close(e.detail===0);
  const catButton=document.querySelector('#cat-interact');catButton.title='在本地后台选择小猫动作';catButton.setAttribute('aria-label','打开本地后台选择小猫动作');catButton.onclick=()=>{placePanel();panel.hidden=false;launch.setAttribute('aria-expanded','true');api.stopInput();$('#local-debug-close').focus({preventScroll:true});$('#debug-cat-heading').scrollIntoView({block:'start'});status('选一个动作，看看小猫的反应。');};
  document.querySelector('#hide').addEventListener('click',()=>{
   if(!panel.hidden){panel.hidden=true;launch.setAttribute('aria-expanded','false');}
  });
  window.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||panel.hidden||document.querySelector('dialog[open]'))return;
   e.preventDefault();e.stopImmediatePropagation();close();
  },true);
  panel.addEventListener('keydown',e=>e.stopPropagation());panel.addEventListener('pointerdown',e=>e.stopPropagation());
  $('#debug-fish-position').oninput=()=>{$('#debug-fish-random').checked=false;};
  for(const [input,out,suffix]of[['#debug-rest-time','#debug-rest-value',' 秒'],['#debug-fish-height','#debug-fish-value','']])$(input).oninput=()=>$(out).textContent=$(input).value+suffix;
  panel.addEventListener('click',async e=>{const button=e.target.closest('[data-debug]');if(!button)return;const fromKeyboard=e.detail===0&&document.activeElement===button;
   let feedback='';const command=button.dataset.debug,ticket=['partner','couple','sit','stand','crouch','wake'].includes(command)?++personRequest:personRequest;button.disabled=true;
   try{
    if(!api.ready())throw Error('场景还在加载，请稍后再操作。');
    if(command==='partner'){if(!await api.partner($('#debug-partner').value)||ticket!==personRequest)return;}
    else if(command==='couple'){if(!await api.partner('mystery')||ticket!==personRequest)return;$('#debug-partner').value='mystery';controller.wake();api.models.walk.sitDown();}
    else if(command==='sit'){controller.wake();api.models.walk.sitDown();}
    else if(command==='stand'){controller.wake();api.models.walk.setAuto(false);api.models.walk.standUp();}
    else if(command==='crouch')controller.crouch(Number($('#debug-rest-time').value),$('#debug-rest-phrase').value);
    else if(command==='wake')controller.wake();
    else if(command==='wind-left')controller.wind(-1);else if(command==='wind-right')controller.wind(1);else if(command==='wind-calm')controller.wind(0);
    else if(command==='fish')controller.fish({height:Number($('#debug-fish-height').value),position:$('#debug-fish-random').checked?undefined:Number($('#debug-fish-position').value)/100,direction:Number($('#debug-fish-direction').value)});
    else if(command.startsWith('butterfly:'))feedback=controller.butterfly(command.split(':')[1]);
    else if(command==='koi')api.koi();
    else if(command==='bloom')api.bloom();
    else if(command==='breeze')api.puff();
    else if(command==='winter-mist')api.mist();
    else if(command==='pop')controller.pop();
    else if(command.startsWith('cat:')){if(!api.catReady())throw Error('小猫素材还在加载，请稍后再试。');controller.catAction(command.slice(4));}
    else if(command==='balloons')controller.balloons();else if(command==='clear-balloons')controller.clearBalloons();else if(command==='release')controller.release($('#debug-balloon-kind').value);else if(command==='scatter')controller.scatter();
    else if(command==='lyric')controller.nextLyric($('#debug-lyric-source').value);else if(command==='stop-lyric')controller.stopLyric();
    else if(command.startsWith('season:'))api.season(command.slice(7));else if(command==='four')document.querySelector('#four-view').click();
    api.refresh();
    status(feedback||(command==='pop'?'等气球飘高一些，就会无声破裂。':command==='crouch'?'面向夕阳蹲下，休息 '+$('#debug-rest-time').value+' 秒。移动可提前起身。':'已触发「'+button.textContent+'」'));
    button.classList.add('ran');setTimeout(()=>button.classList.remove('ran'),480);
    if($('#debug-dismiss').checked&&!panel.hidden)close(fromKeyboard);
   }catch(error){status(error.message||'操作未完成，请稍后重试。',true);}finally{
    button.disabled=false;
    if(fromKeyboard&&!panel.hidden&&document.activeElement===document.body)button.focus({preventScroll:true});
   }
  });return controller;
 }
};
LocalDebug.lyricButton=(l,on)=>{
 l.textContent=on?'歌词陪伴 · 开':'歌词陪伴 · 关';l.setAttribute('aria-pressed',String(on));l.title=on?'关闭歌词陪伴':'开启随机歌词陪伴';
};
if(typeof module!=='undefined')module.exports=LocalDebugController;else window.SceneEvents=LocalDebug;
