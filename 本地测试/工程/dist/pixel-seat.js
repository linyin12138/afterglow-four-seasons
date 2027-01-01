'use strict';
(()=>{
// Leave the free host's own links visible while keeping game controls clear of them.
const reserveHostControls=()=>{if(location.hostname.endsWith('.deed.page')||document.querySelector('[data-deed-badge]'))document.body.classList.add('hosted-with-badge');};
reserveHostControls();document.addEventListener('DOMContentLoaded',reserveHostControls,{once:true});
const elementCache=new Map(),changeCache=new WeakMap(),$=s=>{if(!elementCache.has(s))elementCache.set(s,document.querySelector(s));return elementCache.get(s)};
function commit(el,key,value,type='attr'){let cache=changeCache.get(el);if(!cache){cache=new Map();changeCache.set(el,cache)}const id=type+key;if(cache.get(id)===value)return;cache.set(id,value);if(type==='text')el.textContent=value;else if(type==='style')el.style[key]=value;else el.setAttribute(key,value)}
const canvas=$('#scene'),g=canvas.getContext('2d',{alpha:false}),BG_W=960,BG_H=540,frames=[],catFrames=[],catActionFrames=[],feline=new CatLife(),walk=new BenchWalk(),reveal=new SeasonReveal(),fish=new FishLife(),waterTouch=new LakeTouch(),butterflies=new ButterflyLife(),rest=new PixelRest(),companion=new CompanionState(),jj=new CompanionState(),gem=new CompanionState(),mystery=new CompanionState(),seatedLean=new SeatedLean(),couple=new CoupleMoment(),lyrics=new LyricCompanion(),mobileView=new MobileViewCycle();
let landscape=document.createElement('canvas'),lg=landscape.getContext('2d');landscape.width=BG_W;landscape.height=BG_H;lg.imageSmoothingEnabled=false;
let W=960,H=540,viewWidth=960,stagePixelWidth=960,stagePixelHeight=540,cameraX=610,time=0,last=0,held=0,inputToken=0,loaded=false,portraitBack=false,quiet=false,seatHit=null,lastState='',lastAuto=false,seasons=null,animationRequest=0,lastNear=null;let pixelRig=null;const mysterySeat=678,partnerHeight=86,partnerPose=PixelPose.seated(1,partnerHeight),mysteryPose={...partnerPose,embrace:0};const benchLayers=[],seatedPoses=[];let quad=false,quadDrawing=false,quadWorlds=null,panorama=null,lastPaint=0,quadStatsTime=0;
let landscapeMode=false,pendingReveal=false,viewRequest=0,ownsFullscreen=false,ownsOrientation=false,frozen=false,pageAway=false,surfaceLost=false,recoverTimer=0,recoverAttempts=0,lastRecoveryAt=-Infinity,hiddenAt=0;
SceneSurface.watch(canvas);SceneSurface.watch(landscape);
let companionRevision=0;let portraitRequested=false,layoutChanging=false;
const cover=document.createElement('canvas');cover.id='layout-cover';cover.setAttribute('aria-hidden','true');document.body.append(cover);
// The same ordered inputs drive both feet. Key repeat never reorders a
// held key. Lifting the latest finger or key restores the preceding one.
const moveInputs=new Map();
let pendingPress=null;
function clearMoveInput(){moveInputs.clear();held=0;pendingPress=null;}
// A short tap has an endpoint. It must not depend on whether an rAF
// callback happened between the down and up events. Ignore cancellations.
function shortStep(dir){
 if(!loaded||layoutChanging||surfaceLost)return;
 if(rest.action)rest.step(0,false);
 events.cancelPendingSeat?.();walk.walkTo(walk.x+dir*5.4);
 updateAuto();
}
function pressDirection(source,dir){
 if(!loaded||layoutChanging||surfaceLost||moveInputs.has(source))return;
 events.cancelPendingSeat?.();
 const rising=!!rest.action||walk.sit>0||walk.state==='sitting_down'||walk.state==='standing_up';
 pendingPress=moveInputs.size||Math.abs(walk.velocity)>2?null:{source,dir,time,x:walk.x,rising};
 moveInputs.set(source,dir);held=dir;inputToken++;
 if(rest.action)rest.step(0,false);
 walk.setAuto(false);
 if(walk.sit>0||walk.state==='sitting_down')walk.standUp();
 updateAuto();
}
function releaseDirection(source,cancelled=false){
 if(!moveInputs.delete(source))return;
 held=0;
 for(const dir of moveInputs.values())held=dir;
 const tap=pendingPress;pendingPress=null;
 if(!cancelled&&!held&&tap?.source===source&&(tap.rising||time-tap.time<.154)&&Math.abs(walk.x-tap.x)<.75)shortStep(tap.dir);
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,coarse=matchMedia('(pointer:coarse)').matches;
const portraitViewport=matchMedia('(orientation:portrait)');
const budget=new RenderBudget(coarse?.85:1);
const details=new SceneDetail(window.PIXEL_ASSETS?.detail||'assets/dusk-detail-plane.webp',()=>{if(loaded&&!surfaceLost)fitScene(stagePixelWidth,stagePixelHeight);});
const snap=value=>Math.round(value*details.scale)/details.scale;
const bg=new Image(),sheet=new Image(),cat=new Image();let catReady=false;
bg.src=window.PIXEL_ASSETS?.background||'assets/dusk-ready.png';
sheet.src=window.PIXEL_ASSETS?.traveller||'assets/traveller-ready.png';
const visitArt=new Image();
let visitReady=false;
function requestVisit(retry=true){
 if(visitReady||visitArt.pending)return;
 visitArt.pending=true;
 visitArt.fetchPriority='low';
 visitArt.src=window.PIXEL_ASSETS?.visit||'assets/lap.webp';
 loadImage(visitArt).then(async()=>{
  if(visitArt.naturalWidth!==LapDuet.cols*224||visitArt.naturalHeight!==LapDuet.rows*256)return;
  if(visitArt.decode)await visitArt.decode();
  // Realize the first atlas crop and its grading while the optional art is loading.
  // Decoding alone can defer that work until the first sit-down frame.
  const first=LapDuet.draw({bearing:1},0,visitArt);
  if(typeof createImageBitmap==='function'){
   try{(await createImageBitmap(first)).close()}catch{}
  }
  visitReady=true;
 }).catch(()=>{visitReady=false}).finally(()=>{visitArt.pending=false;if(!visitReady&&retry)setTimeout(()=>requestVisit(false),4500)});
}
const catActions=new Image();$('#cat-interact').hidden=true;
const guests={xue:companion,gem,jj,mystery};
const guestAssets={xue:['partner','companion'],gem:['gemSeated','gem-seated'],jj:['jjRear','jj-rear'],mystery:['mysteryRear','mystery-rear']};
function rebuildGuest(state){
 if(state!==gem)state.rig=new PixelRig({image:state.image,x:0,y:0,width:112,height:128,...(state===mystery?{armX:[39,67]}:{})});
 state.ready=true;
}
async function ensureGuest(id){
 const state=guests[id];
 if(state.ready||state.loading)return state.loading;
 const [key,file]=guestAssets[id],image=new Image();
 image.src=window.PIXEL_ASSETS?.[key]||'assets/'+file+'-ready.png';
 state.loading=loadImage(image).then(()=>{
  if(image.naturalWidth!==112||image.naturalHeight!==128)throw Error(file+' dimensions');
  state.image=image;rebuildGuest(state);
 }).catch(()=>{
  if(state.visible)toast('伙伴暂时未能加载，请再点一次');
  state.visible=state.ready=false;
  if(lyrics.guest===id)lyrics.accompany(null);
 }).finally(()=>{
  state.loading=null;updateCompanionButtons();if(loaded&&!surfaceLost)render();
 });
 updateCompanionButtons();return state.loading;
}
function benchPartnerOffset(){return mystery.visible&&mystery.ready?mysterySeat-walk.bench:occupiedRightSeat()?walk.futureSeat-walk.bench:false;}
function occupiedRightSeat(){return companion.visible&&companion.ready||jj.visible&&jj.ready||gem.visible&&gem.ready||mystery.visible&&mystery.ready;}
function updateCompanionButtons(){
 SceneEvents.syncGuest?.(mystery.visible?'mystery':jj.visible?'jj':gem.visible?'gem':companion.visible?'xue':'none',lyrics.enabled?lyrics.source:null);
 for(const [id,name,state,loading] of [['#companion-toggle','薛之谦',companion,companion.loading],['#gem-toggle','邓紫棋',gem,gem.loading],['#jj-toggle','林俊杰',jj,jj.loading],['#mystery-toggle','神秘美男子',mystery,mystery.loading]]){
  const b=$(id),label=state.visible?(state.ready?'移除'+name:'取消召唤'+name):'召唤'+name;b.setAttribute('aria-label',label);b.title=label;b.setAttribute('aria-pressed',String(state.visible));b.setAttribute('aria-busy',String(!!loading));b.closest('.character-card').classList.toggle('present',state.visible);b.closest('.character-card').classList.toggle('loading',!!loading);
 }
 for(const [id,source] of [['#lyrics-toggle','xue'],['#gem-lyrics-toggle','gem'],['#jj-lyrics-toggle','jj']]){const l=$(id),on=lyrics.enabled&&lyrics.source===source;SceneEvents.lyricButton(l,on);}
}
function createCompanionPreview(canvasSelector,turnSelector,name,frontKey,frontFile,backKey,backFile){
 let back=false,request=0;const entries={};
 function show(){const facing=back?'back':'front',ticket=++request,c=$(canvasSelector);
  if(!entries[facing]){const im=new Image(),key=back?backKey:frontKey;im.src=window.PIXEL_ASSETS?.[key]||'assets/'+(back?backFile:frontFile);entries[facing]={image:im,promise:loadImage(im)};}
  const entry=entries[facing];c.dataset.ready='false';$(turnSelector).textContent=back?'看正面':'转身';
  entry.promise.then(()=>{if(ticket!==request)return;const g=c.getContext('2d');c.width=140;c.height=230;g.imageSmoothingEnabled=false;g.clearRect(0,0,140,230);g.drawImage(entry.image,21,8,70,115,0,0,140,230);c.dataset.ready='true';c.dataset.facing=facing;c.setAttribute('aria-label',name+'像素人物卡片，'+(facing==='back'?'背面':'正面'));}).catch(()=>{if(entries[facing]===entry)delete entries[facing];if(ticket===request)toast('人物预览暂时未能加载，请轻触转身重试');});
 }
 $(turnSelector).onclick=()=>{back=!back;show();};return {show,reset(){back=false;show();}};
}
const partnerPreview=createCompanionPreview('#partner-preview','#partner-turn','薛之谦','partnerFront','companion-front-ready.png','partner','companion-ready.png');
const gemPreview=createCompanionPreview('#gem-preview','#gem-turn','邓紫棋','gemFront','gem-front-ready.png','gemRear','gem-rear-ready.png');
const jjPreview=createCompanionPreview('#jj-preview','#jj-turn','林俊杰','jjFront','jj-front-ready.png','jjRear','jj-rear-ready.png');
function ensureJjPreview(){jjPreview.show();}
let mysteryPreview=null,mysteryPreviewLoading=null;
function ensureMysteryPreview(){const draw=()=>{const c=$('#mystery-preview');c.width=140;c.height=230;const q=c.getContext('2d');q.imageSmoothingEnabled=false;q.drawImage(mysteryPreview,21,8,70,115,0,0,140,230);c.dataset.ready='true';};if(mysteryPreview?.naturalWidth){draw();return;}if(mysteryPreviewLoading)return mysteryPreviewLoading;mysteryPreview=new Image();mysteryPreview.src=window.PIXEL_ASSETS?.mysteryShadow||'assets/mystery-shadow-ready.png';mysteryPreviewLoading=loadImage(mysteryPreview).then(draw).catch(()=>{mysteryPreview=null;}).finally(()=>mysteryPreviewLoading=null);return mysteryPreviewLoading;}
function ensurePartnerPreview(){partnerPreview.show();}function ensureGemPreview(){gemPreview.show();}
function selectCompanion(id){companionRevision++;const states=guests,chosen=states[id],visible=!chosen.visible;for(const state of Object.values(states))state.visible=state===chosen&&visible;if(!mystery.visible)couple.lastPresent=false;lyrics.accompany(visible?id:null);if(visible)ensureGuest(id);updateCompanionButtons();if(loaded&&!surfaceLost)render();}
$('#jj-toggle').onclick=()=>selectCompanion('jj');$('#companion-toggle').onclick=()=>selectCompanion('xue');$('#gem-toggle').onclick=()=>selectCompanion('gem');$('#mystery-toggle').onclick=()=>selectCompanion('mystery');
function toggleLyrics(source){lyrics.toggle(source);updateCompanionButtons();if(loaded&&!surfaceLost)render();}
$('#jj-lyrics-toggle').onclick=()=>toggleLyrics('jj');$('#lyrics-toggle').onclick=()=>toggleLyrics('xue');$('#gem-lyrics-toggle').onclick=()=>toggleLyrics('gem');updateCompanionButtons();
function drawGem(x,ground,s,g){const u=82/112*s;g.drawImage(gem.image,Math.round(x-56*u),Math.round(ground-25*s-87*u),112*u,128*u);}
const sceneMusic=new SceneMusic($('#scene-music'),{src:window.PIXEL_ASSETS?.music||window.AFTERGLOW_MUSIC_SRC||$('#scene-music').dataset.src||'',onState:state=>{const b=$('#song-toggle'),label=state.requested?'停止播放':'播放歌曲';commit(b,'aria-label',label);commit(b,'aria-pressed',String(state.requested));commit(b,'aria-busy',String(state.loading));commit(b,'aria-disabled',String(!state.available));commit(b.querySelector('.song-state'),'text',state.loading?'加载歌曲…':label,'text');},onError:toast});
const songs=new SeasonSongs(sceneMusic,$('#song-toggle'),window.PIXEL_ASSETS,window.AFTERGLOW_MUSIC_SRC);
function chooseCardSong(prepare=false){
 if(seasons?.clock)songs.choose(seasons.clock.targetIndex,quad,prepare);
}
$('#song-toggle').onclick=()=>{
 if(!sceneMusic.requested){
  seasons?.journey?.pause();
  chooseCardSong(true);
 }
 sceneMusic.toggle();
};
const floating=new FloatingDisplay({canvas,overlays:[$('#idle-phrase'),$('#lyric-phrase')],getLayout:()=>({width:stagePixelWidth,height:stagePixelHeight}),onChange:(active,kind)=>{commit($('#floating-view'),'aria-pressed',String(active));const btn=$('#floating-view'),label=active?'关闭悬浮展示':btn.dataset.restingLabel||'独立悬浮展示';commit(btn,'aria-label',label);btn.title=label;if(active&&kind==='video')toast('纯画面悬浮已开启。关闭后按住 Shift 再点可互动');commit(document.body,'data-floating-state',active?kind:'closed');pauseAnimation();resumeAnimation();},onBusy:busy=>$('#floating-view').disabled=busy,onPoint:(x,y)=>scenePoint(x*W,y*H,false),onKey:e=>dispatchEvent(new KeyboardEvent(e.type,{key:e.key,code:e.code,repeat:e.repeat,cancelable:true})),onBlur:clearMoveInput,onError:toast});
function sceneHidden(){return document.hidden&&!floating.active;}
bindSceneTools({canvas,clearMoveInput,floating,resize,loaded:()=>loaded});
const fireworks=new LakeFireworks(reduce),showButton=$('#fireworks');
const sfxButton=$('#show-audio');
const reports=new LakeReports(window.PIXEL_ASSETS?.lakeReports||showButton.dataset.sound,
 ()=>sceneMusic.requested||sceneMusic.playing||seasons?.journey?.active,()=>{
  reports.enabled=false;syncReportButton();toast('暂时听不到烟花声，画面会继续播放');
 });
function syncReportButton(){
 const on=reports.enabled,label=on?'关闭烟花声':'开启烟花声';
 sfxButton.setAttribute('aria-pressed',String(on));sfxButton.setAttribute('aria-label',label);sfxButton.title=label;
}
sfxButton.addEventListener('click',()=>{
 if(!fireworks.active||fireworks.stopping)return;
 reports.enabled=!reports.enabled;
 if(reports.enabled)reports.play(fireworks);else reports.stop();
 syncReportButton();
});
// A show borrows landscape, without changing the selected season or advancing
// the four-season cycle. Fullscreen and sound must be requested on the tap.
let showViewport=null,stageGate=null;
function enterShowViewport(){
 if(!coarse)return;
 stageGate={width:0,height:0,stable:0,since:0,landscapeSince:null};
 clearMoveInput();
 if(landscapeMode)return;
 showViewport={element:sceneFullscreenElement(),owned:ownsFullscreen,portrait:nativePortrait};
 landscapeMode=true;
 document.body.classList.add('landscape');
 resize();
 tryNativeLandscape(++viewRequest,showViewport);
}
// Wait for the rotated stage, including changes due to browser controls.
// No setTimeout: a hidden tab or a suspended canvas cannot start the fuse.
function readyForShow(ts){
 if(!stageGate)return true;
 const gate=stageGate,stage=$('#stage');
 // A WebView may resize the CSS viewport without a window resize event.
 if(stage.clientWidth!==stagePixelWidth||stage.clientHeight!==stagePixelHeight)resize();
 if(stagePixelWidth<stagePixelHeight||stagePixelHeight<2){
  gate.stable=0;gate.landscapeSince=null;return false;
 }
 // Browser chrome can animate the height indefinitely. Only bound the
 // settling period once we actually have a landscape frame.
 if(gate.landscapeSince===null)gate.landscapeSince=ts;
 if(!gate.stable||gate.width!==stagePixelWidth||gate.height!==stagePixelHeight){
  gate.width=stagePixelWidth;gate.height=stagePixelHeight;gate.stable=1;gate.since=ts;
 }else gate.stable++;
 if((gate.stable<3||ts-gate.since<135)&&ts-gate.landscapeSince<450)return false;
 stageGate=null;
 return false; // clock starts from the following frame, excluding rotation
}
function restoreShowPortrait(saved){
 if(!saved?.portrait||!saved.element||sceneFullscreenElement()!==saved.element||landscapeMode)return;
 nativePortrait=true;
 try{Promise.resolve(screen.orientation?.lock?.('portrait')).catch(()=>{})}catch{}
}
function leaveShowViewport(){
 stageGate=null;
 const saved=showViewport;showViewport=null;
 if(!saved||quad)return; // four seasons now owns the landscape presentation
 clearMoveInput();++viewRequest;
 landscapeMode=false;document.body.classList.remove('landscape');
 const priorFull=saved.element&&sceneFullscreenElement()===saved.element;
 if(priorFull)ownsFullscreen=false;
 releaseNativeLandscape();
 if(priorFull){ownsFullscreen=saved.owned;restoreShowPortrait(saved)}
}
function syncFireworks(){
 const on=fireworks.active&&!fireworks.stopping,label=on?'停止湖畔烟花':'播放湖畔烟花';
 const framing=document.body.classList.contains('sky-show')!==fireworks.active;
 if(!fireworks.active)leaveShowViewport();
 document.body.classList.toggle('sky-show',fireworks.active);
 if(!on&&document.activeElement===sfxButton)showButton.focus({preventScroll:true});
 sfxButton.disabled=!on;
 if(coarse)updateViewButton();
 if(framing&&loaded&&!surfaceLost){
  const stage=$('#stage');
  if(stage.clientWidth!==stagePixelWidth||stage.clientHeight!==stagePixelHeight||document.body.dataset.screenLayout!==screenLayout())resize();
 }
 showButton.setAttribute('aria-pressed',String(on));showButton.setAttribute('aria-label',label);showButton.title=label;
}
showButton.addEventListener('click',()=>{
 if(!loaded||surfaceLost||layoutChanging||portraitRequested)return;
 if(fireworks.active&&!fireworks.stopping){fireworks.stop(true);reports.stop()}
 else {
  if(!fireworks.active)enterShowViewport();
  fireworks.start();reports.play(fireworks);
 }
 syncFireworks();
});
function rand(i){let f=Math.sin(i*127.1+74.7)*43758.545;return f-Math.floor(f)}
function loadImage(im){return new Promise((resolve,reject)=>{if(im.complete&&im.naturalWidth)return resolve();im.onload=resolve;im.onerror=reject})}
// Use the same query as the stage transform. CSS treats a square as portrait.
function rotatedView(){return landscapeMode&&portraitViewport.matches;}
function screenLayout(){return landscapeMode?(rotatedView()?'landscape-css':'landscape'):'single';}
function resize(){const stage=$('#stage'),sw=Math.max(1,stage.clientWidth||innerWidth),sh=Math.max(1,stage.clientHeight||innerHeight);fitScene(sw,sh);}
function fitScene(sw,sh){stagePixelWidth=sw;stagePixelHeight=sh;W=Math.max(160,Math.min(2160,Math.round(H*sw/sh)));const res=loaded?details.choose(sw,sh):1;canvas.style.imageRendering='auto';if(canvas.width!==W*res)canvas.width=W*res;if(canvas.height!==H*res)canvas.height=H*res;g.setTransform(res,0,0,res,0,0);viewWidth=Math.min(BG_W,W);g.imageSmoothingEnabled=true;document.body.dataset.screenLayout=screenLayout();if(loaded&&!surfaceLost){cameraX=Math.max(viewWidth/2,Math.min(BG_W-viewWidth/2,cameraX));render();}}
function releaseNativeLandscape(){if(ownsOrientation){ownsOrientation=false;try{screen.orientation?.unlock?.();}catch{}}if(ownsFullscreen){ownsFullscreen=false;if(sceneFullscreenElement())return leaveSceneFullscreen().catch(()=>{});}return Promise.resolve();}
let lake=null;
const restingHeads=[];
function hairAnchor(){
 const ground=BG_H*.928;
 if(walk.state==='idle'&&!rest.action&&!walk.wantSeat&&!walk.auto&&walk.target===null&&!walk.movingPose)
  return {kind:'idle',x:walk.x+3.05,y:ground-70.65,tilt:-.10};
 if(walk.state!=='seated'||walk.standCommand)return null;
 const index=Math.round(seatedLean.amount*32);
 if(!restingHeads[index]){
  const plan=seatedPoses[index]||(seatedPoses[index]=PixelPose.seated(1,75,index/32));
  const p=PixelPose.onBench(plan),dy=(p.head.y+143)*460/(460+p.head.z)-143-p.hip.y+.96;
  restingHeads[index]={tilt:p.sideLean,dx:-dy*Math.sin(p.sideLean)*75/112,y:ground+(p.hip.y+dy*Math.cos(p.sideLean))*75/112};
 }
 return {kind:'seated',x:walk.x+restingHeads[index].dx,y:restingHeads[index].y,tilt:restingHeads[index].tilt};
}
function natureView(){
 const amount=reveal.value;
 return{left:cameraX-viewWidth/2,width:viewWidth,bench:walk.bench,reduce,quad:amount,cat:catReady?feline:null,girl:hairAnchor(),
  garden:(amount>.5&&quadWorlds?quadWorlds[0]:seasons).ecology.verge,
  spring:seasons.clock.weights[0]*(1-seasons.clock.snow),
  pads:(amount>.5&&quadWorlds?quadWorlds[1]:seasons).ecology.model.pads,
  iceAt:x=>amount>0?panorama.sample(x).ice:seasons.clock.ice};
}
const reeds=Array.from({length:12},(_,i)=>({x:rand(i+900)*BG_W,y:521+rand(i+411)*18,h:5+rand(i+21)*9}));
const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
async function endLandscape(){if(layoutChanging)return;layoutChanging=true;portraitRequested=false;clearMoveInput();const button=$('#four-view');button.disabled=true;
 cover.width=innerWidth;cover.height=innerHeight;const ctx=cover.getContext('2d');ctx.imageSmoothingEnabled=true;if(rotatedView()){ctx.translate(cover.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(canvas,0,0,cover.height,cover.width);}else ctx.drawImage(canvas,0,0,cover.width,cover.height);cover.style.transition='none';cover.style.display='block';cover.style.opacity='1';document.body.dataset.layoutTransition='covered';
 await nextPaint();landscapeMode=false;document.body.classList.remove('landscape');await Promise.race([releaseNativeLandscape(),new Promise(r=>setTimeout(r,350))]);resize();await nextPaint();cover.style.transition='opacity '+(reduce?120:280)+'ms ease';cover.style.opacity='0';await new Promise(r=>setTimeout(r,reduce?140:320));cover.style.display='none';cover.width=cover.height=1;layoutChanging=false;button.disabled=false;document.body.dataset.layoutTransition='idle';updateViewButton();
}
// A prefixed request can return void before the browser actually enters.
// Keep the original user activation and wait only on that legacy path.
let pendingFullscreen=null;
function requestSceneFullscreen(request,options){
 if(pendingFullscreen)return pendingFullscreen;
 const root=document.documentElement;
 const result=options?request.call(root,options):request.call(root);
 if(result?.then||sceneFullscreenElement()===root)return Promise.resolve(result);
 pendingFullscreen=new Promise((resolve,reject)=>{
  const events=['fullscreenchange','webkitfullscreenchange','fullscreenerror','webkitfullscreenerror'];
  const finish=()=>{
   clearTimeout(timeout);
   for(const event of events)document.removeEventListener(event,finish);
   pendingFullscreen=null;
   if(sceneFullscreenElement()===root)resolve();else reject(new Error('Fullscreen unavailable'));
  };
  const timeout=setTimeout(finish,4000);
  for(const event of events)document.addEventListener(event,finish);
 });
 return pendingFullscreen;
}
function tryNativeLandscape(ticket,borrowed=null){
 if(!coarse||(!borrowed&&!portraitViewport.matches))return;
 const active=sceneFullscreenElement(),request=sceneRequestMethod();
 if(!active&&typeof request!=='function')return;
 try{(active?Promise.resolve():requestSceneFullscreen(request)).then(async()=>{
  if(!landscapeMode||portraitRequested){
   if(!active&&sceneFullscreenElement()===document.documentElement)leaveSceneFullscreen().catch(()=>{});
   return;
  }
  if(sceneFullscreenElement()===document.documentElement)ownsFullscreen=true;
  try{if(typeof screen.orientation?.lock==='function'){
   await screen.orientation.lock('landscape');
   if(!landscapeMode||portraitRequested){
    screen.orientation?.unlock?.();restoreShowPortrait(borrowed);
   }
   else{ownsOrientation=true;nativePortrait=false;}
  }}catch{}
  if(landscapeMode&&!layoutChanging)resize();
 }).catch(()=>{});}catch{}
}
// Shared anatomical scale; sitting poses are shorter, never stretched back to standing height.
// Runtime uses pre-aligned lossless sprite sheets; no alpha scans or flood fills on a phone.
function hydrateAtlas(image,cols,rows,width,height,out){
 if(image.width!==cols*width||image.height!==rows*height)throw Error('Sprite dimensions do not match');
 out.length=0;
 for(let y=0;y<image.height;y+=height)for(let x=0;x<image.width;x+=width)out.push({image,x,y,width,height});
}
function prepareActor(){
 hydrateAtlas(sheet,4,2,224,256,frames);
 // The original field keeps the full-resolution rig path for the heroine.
 pixelRig=new PixelRig({original:frames[0]});
 pixelRig.prepareTravel(frames[5]);
 prepareBenchLayers();
}
function drawSprite(ctx,f,x,y,w,h){ctx.drawImage(f.image,f.x,f.y,f.width,f.height,x,y,w,h);}
function rr(x,y,w,h,color){g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
// Rear view of a full park bench: its seat faces the lake and sunset.
function pixelRect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));}
function paintChairFront(ax,by,scale,ctx){ctx.save();ctx.translate(Math.round(ax),Math.round(by));ctx.scale(scale,scale);
// The footpath is on the lake side of the wooden rail. Keep the frame,
// seat and slats on one immutable layer, even when the walker changes state.
pixelRect(ctx,-39,-24,3,24,'#473344');pixelRect(ctx,36,-24,3,24,'#473344');pixelRect(ctx,-48,-24,96,7,'#614650');
for(let i=0;i<3;i++){pixelRect(ctx,-47,-25+i*2,94,2,i%2?'#9b6b60':'#b37c69');pixelRect(ctx,-46,-25+i*2,92,1,'#d49a79')}

// backrest is closest to the viewer; it correctly occludes the seated lower back
for(const x of [-39,37]){pixelRect(ctx,x,-35,3,36,'#4b3848');pixelRect(ctx,x,-35,1,33,'#a07470');pixelRect(ctx,x-2,0,7,2,'#392c40')}
for(let i=0;i<3;i++){pixelRect(ctx,-46,-34+i*5,92,4,'#865b59');pixelRect(ctx,-46,-34+i*5,92,1,'#c18a72');pixelRect(ctx,-45,-31+i*5,90,1,'#674550');for(let k=0;k<10;k++)pixelRect(ctx,-42+k*9,-33+i*5,3,1,k%2?'#a37366':'#92635d');for(const x of [-36,36])pixelRect(ctx,x,-32+i*5,1,1,'#463744')}
pixelRect(ctx,-46,-21,92,3,'#96665c');pixelRect(ctx,-46,-22,92,1,'#ca8e72');
// The near seat apron is in front of every seated leg, like the near backrest.
pixelRect(ctx,-47,-18,94,3,'#513c49');pixelRect(ctx,-46,-18,92,1,'#88605b');
// two gently curved iron arms, seen symmetrically from behind
for(const side of [-1,1]){pixelRect(ctx,side<0?-50:46,-30,4,15,'#473545');pixelRect(ctx,side<0?-50:42,-32,8,3,'#674a53');pixelRect(ctx,side<0?-49:43,-33,6,1,'#bb836e');}
ctx.restore();}
function prepareBenchLayers(){
 const c=SceneSurface.watch(document.createElement('canvas'));c.width=128;c.height=64;
 const q=c.getContext('2d',{willReadFrequently:true});q.imageSmoothingEnabled=false;paintChairFront(64,56,1,q);benchLayers[0]=c;
}
function chairFront(x,y,s,g){g.drawImage(benchLayers[0],x-64*s,y-56*s,128*s,64*s)}
const petButton=$('#pet-cat');
let petGoal=null;
function nearCat(){
 return catReady&&visitReady&&!feline.petting&&feline.surface==='ground'&&feline.state==='rest'&&!feline.pending&&
  !walk.auto&&!walk.wantSeat&&!rest.action&&!walk.sit&&walk.state==='idle'&&walk.target===null&&
  !layoutChanging&&!held&&Math.abs(walk.x-walk.bench-feline.x)<=34;
}
petButton.onclick=()=>{
 if(rest.visit){rest.step(0,false);canvas.focus();return;}
 if(!nearCat()||quiet)return;
 events.cancelPendingSeat?.();
 const center=walk.bench+feline.x;
 // Approach from the open side when the cat is right next to the rail.
 feline.petting=walk.x<center&&feline.x-LapVisit.spread>=84?1:-1;
 petGoal=center-feline.petting*LapVisit.spread;
 walk.walkTo(petGoal);canvas.focus();
};
function followCat(){
 if(!feline.petting)return;
 if(petGoal!==null&&!held&&!walk.auto&&!walk.wantSeat&&!rest.action&&feline.state==='rest'){
  if(walk.target===petGoal)return;
  if(walk.target===null&&Math.abs(walk.x-petGoal)<.1){
   if(walk.state!=='idle')return;
   // If the visitor happened to be at the exact walking target, bring
   // her to profile with the existing walk before the frontal drawings.
   if(Math.abs(walk.heading)<.87){
    walk.idleTime=0;walk.lastBearing=Math.sign(walk.heading)||feline.petting;return;
   }
   rest.startPet(feline.petting,walk.heading);petGoal=null;return;
  }
 }
 petGoal=null;
 if(rest.action!=='pet')feline.petting=0;
}
function girlPose(atSeat){
 if(atSeat&&walk.onAxis){
  if(walk.sit===0)return pixelRig.stance;
  const near=seatedLean.amount,index=Math.round(near*32);
  return walk.sit<1?PixelPose.seated(walk.sit,75,near):
   (seatedPoses[index]||(seatedPoses[index]=PixelPose.seated(1,75,index/32)));
 }
 if(rest.bend>0)return PixelPose.crouch(rest.bend,rest.rise,rest.settle);
 return walk.movingPose?PixelPose.walk(walk):pixelRig.stance;
}

function positionCatTarget(x,y,scale){
 const target=$('#cat-interact');
 // Cat coordinates are in the unrotated world. Never leave a keyboard
 // stop beyond the camera, even when a leap takes the sprite offstage.
 const visible=x>=-9*scale&&x<=W+9*scale&&y>0&&y<H+20*scale;
 commit(target,'visibility',visible?'':'hidden','style');
 if(!visible)return;
 // The transparent 44px hit area can straddle the last visible whisker.
 commit(target,'left','clamp(22px,'+(x/W*100).toFixed(2)+'%,100% - 22px)','style');
 commit(target,'top','clamp(44px,'+(y/H*100).toFixed(2)+'%,100%)','style');
}
function drawCat(ax,ground,scale,g){
 if(rest.visit){
  const q=rest.visit.lap,depth=LapDuet.contact(rest.bend).depth;
  const [cx,cy]=LapDuet.position(rest.visit,rest.bend);
  positionCatTarget(ax+(walk.x-walk.bench+(cx-112)*75/224)*scale,ground+((cy-244)*75/224+2+depth)*scale,scale);
  commit(document.body,'data-cat-action',q===1?rest.visit.leaving?'lap-return':rest.visit.restLeft?'lap-rest':['nuzzle','lift','paw-touch','lap-nap','cuddle','chin'][rest.visit.style]:q>0?'lap-jump':'watch');
  commit(document.body,'data-cat-surface',q===1?'lap':q>0?'air':'ground');
  commit($('#cat-status'),'text',q===1?(rest.visit.leaving?'轻轻放下':rest.visit.restLeft?'在膝头歇一会':LapDuet.names[rest.visit.style]):q>0?'小猫轻轻跳起':'小猫望着她','text');
  return;
 }
if(!catReady)return;const pose=feline.sample(),xx=ax+feline.x*scale,yy=ground+feline.y*scale,unit=20*scale/112;
const airborne=feline.action==='pounce'||feline.action==='jump-up'||feline.action==='jump-down';if(feline.surface==='ground'||airborne){const lift=Math.max(0,-feline.y),shadowScale=Math.max(.5,1-lift/95);g.fillStyle='rgba(45,33,54,'+(airborne?.16:.29)+')';g.beginPath();g.ellipse(snap(xx),snap(ground),12*scale*shadowScale,1.7*scale,0,0,Math.PI*2);g.fill();}
g.save();g.translate(snap(xx),snap(yy));if(pose.flip)g.scale(-1,1);
if(pose.atlas==='action')drawSprite(g,catActionFrames[pose.pose],Math.round(-224*unit),Math.round(-160*unit),448*unit,176*unit);else drawSprite(g,catFrames[pose.pose],Math.round(-64*unit),Math.round(-120*unit),128*unit,128*unit);g.restore();
commit(document.body,'data-cat-pose',pose.atlas+':'+pose.pose);commit(document.body,'data-cat-action',feline.action);commit(document.body,'data-cat-surface',feline.surface);commit($('#cat-status'),'text','小猫正在'+feline.label+(feline.surface==='bench'&&feline.state==='rest'?'，停留在长凳右侧':''),'text');
positionCatTarget(xx,yy+3*scale,scale);}

const pathMark=$('#path-mark');let destinationMark=null;
function showDestination(target){
 if(reduce||target===null)return;
 destinationMark={target,until:time+.67};
 pathMark.hidden=false;
 for(const animation of pathMark.getAnimations()){animation.currentTime=0;animation.play();}
}
function paintDestination(ox,ground,s){
 if(!destinationMark)return;
 if(time>destinationMark.until||quiet){destinationMark=null;pathMark.hidden=true;return;}
 const x=ox+destinationMark.target*s;
 commit(pathMark,'left',(x/W*100).toFixed(2)+'%','style');
 commit(pathMark,'top',(ground/H*100).toFixed(2)+'%','style');
}
function renderScene(){if(!loaded)return;const projection=new SceneProjection(W,H,cameraX),{s,ox,oy}=projection,drawW=BG_W*s,drawH=BG_H*s;const hd=details.scale>1?details.plane:null,dx=snap(ox),dy=snap(oy);g.imageSmoothingEnabled=true;g.drawImage(seasons.canvas,dx,dy,drawW,drawH);if(hd)g.drawImage(hd,dx,dy,drawW,drawH);if(oy>0)g.drawImage(seasons.canvas,0,0,BG_W,343,0,0,drawW,oy+343*s);
if(!reduce){if(!lake)lake=new LakeSurface();lake.draw(g,seasons,hd,dx,dy,s,time,W);}

const shoreView={ox:dx,oy:dy,s,W,H,lake,time};
seasons.drawKoi(g,shoreView);
if(waterTouch.points.length)waterTouch.draw(g,shoreView);
seasons.flowerTops(g,shoreView);
fish.draw(g,{ox,oy,s,resolution:details.scale});
// Keep fish under the reflected light and tint moving petals with the ground.
if(fireworks.active)fireworks.sky(g,shoreView,seasons,landscape);
const detailView={W,H,ox,oy,s,resolution:details.scale,show:fireworks.active?fireworks:null};
if(butterflies.visitors.length)butterflies.drawVisitors(g,detailView);
if(butterflies.flock.length)butterflies.draw(g,detailView,true);
commit(document.body,'data-fish-active',String(!!fish.active));const ground=oy+BG_H*.928*s,ax=ox+walk.bench*s,sx=ox+walk.x*s;
pixelRig.winter=Math.round((quadDrawing?panorama.sample(walk.x).snow:seasons.clock.snow)*14)/14;
const atSeat=walk.state==='sitting_down'||walk.state==='standing_up'||walk.state==='seated';
// The first and last beat are still in profile. Keep the actual planted
// feet, sleeves and hair from the walk until the first turn towards the cat.
const profile=rest.visit&&LapDuet.pose(rest.visit,rest.bend)===0;
const pose=profile?PixelPose.walk(walk):girlPose(atSeat);
const figure=rest.visit&&!profile?LapDuet.draw(rest.visit,rest.bend,visitArt,seasons,walk.x):pixelRig.raster(pose);
const contact=rest.visit?LapDuet.contact(rest.bend):null,feet=snap(ground+(contact?.depth||0)*s);
if(ax>=-68*s&&ax<W+68*s)pixelRig.sunShade?.drawBench(g,ax,snap(ground),s,walk.bench,fireworks.active?fireworks.shadowX(walk.bench,LakeSurface.sunX):LakeSurface.sunX,seasons);
pixelRig.sunShade?.draw(g,snap(sx),feet,s,pixelRig,figure,pose,walk.x,fireworks.active?fireworks.shadowX(walk.x,LakeSurface.sunX):LakeSurface.sunX,seasons,contact);
if(contact&&rest.visit.lap<1){
 const v=rest.visit,q=v.lap,opacity=(1-q)*.27;
 g.fillStyle='rgba(48,30,51,'+opacity+')';g.beginPath();
 g.ellipse(snap(sx+v.offset*75/224*s),snap(ground-2*s),(10-5*q)*s,1.35*s,0,0,Math.PI*2);g.fill();
}
couple.draw(g,{ox,oy,s},fireworks.active?fireworks:null);
const catX=ax+(feline?.x||0)*s;
const actorCtx=fireworks.active?fireworks.beginForeground(g,ground,s,details.scale,
 Math.min(sx-56*s,ax-75*s,catX-48*s),Math.max(sx+56*s,ax+94*s,catX+48*s)):g;
{
const g=actorCtx;
mysteryPose.embrace=0;mysteryPose.lean=partnerPose.lean-.055*seatedLean.amount;if(jj.visible&&jj.ready&&jj.rig)jj.rig.draw(g,ox+walk.futureSeat*s,ground,partnerHeight*s,partnerPose);if(companion.visible&&companion.ready&&companion.rig)companion.rig.draw(g,ox+walk.futureSeat*s,ground,partnerHeight*s,partnerPose);if(gem.visible&&gem.ready)drawGem(ox+walk.futureSeat*s,ground,s,g);commit(document.body,'data-companion-visible',String(occupiedRightSeat()));commit(document.body,'data-companion-id',mystery.visible&&mystery.ready?'mystery':jj.visible&&jj.ready?'jj':gem.visible&&gem.ready?'gem':companion.visible&&companion.ready?'xue':'');commit(document.body,'data-companion-seat-x',occupiedRightSeat()?String(mystery.visible&&mystery.ready?mysterySeat:walk.futureSeat):'');commit(document.body,'data-head-lean',seatedLean.amount.toFixed(3));
// Pass in front of guests but behind the rail. A partner on the right
// shares the shoulder line only after the walker has reached her seat.
paintDestination(ox,ground,s);

commit(document.body,'data-girl-layer',atSeat?'seat':'path');
if(atSeat&&walk.onAxis)pixelRig.draw(g,snap(sx),snap(ground),75*s,pose,figure);

if(mystery.visible&&mystery.ready&&mystery.rig){mystery.rig.draw(g,ox+mysterySeat*s,ground,partnerHeight*s,mysteryPose);}commit(document.body,'data-embrace-phase',couple.embracePhase);commit(document.body,'data-couple-embrace',mysteryPose.embrace.toFixed(3));commit(document.body,'data-hug-selected',String(couple.hugSelected));commit(document.body,'data-balloons-tied',String(couple.tethered.length));commit(document.body,'data-balloons-flying',String(couple.flying.length));
const bubble=$('#idle-phrase');commit(bubble,'text',lyrics.text?'':rest.phrase,'text');if(rest.phrase&&!lyrics.text){commit(bubble,'left',Math.max(8,Math.min(92,sx/W*100)).toFixed(2)+'%','style');commit(bubble,'top',((ground-(75-30*rest.bend)*s-8)/H*100).toFixed(2)+'%','style');}commit(document.body,'data-rest-action',rest.action||'none');commit(document.body,'data-rest-recovering',String(rest.recovering));
if(rest.visit){
 if(profile)pixelRig.draw(g,snap(sx),feet,75*s,pose,figure);
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(!profile)pixelRig.draw(g,snap(sx),feet,75*s,pose,figure);
 LapDuet.drawCat(g,rest.visit,rest.bend,snap(sx),feet,s,catFrames,catActionFrames);g.restore();
}else if(!atSeat||!walk.onAxis)pixelRig.draw(g,snap(sx),snap(ground),75*s,pose,figure);
chairFront(ax,ground,s,g);couple.drawTie(g,{ox,oy,s});seasons.benchSnow(g,ax,ground,s,walk.sit,benchPartnerOffset());drawCat(ax,ground-2*s,s,g);
}
if(fireworks.active)fireworks.finishForeground(g);
butterflies.draw(g,detailView);
commit(document.body,'data-butterflies',String(butterflies.flock.length+butterflies.visitors.length));
commit(document.body,'data-wing-perched',String(butterflies.flock.some(b=>b.state==='rest'||b.state==='rail')));
commit(document.body,'data-hair-wing',butterflies.flock.find(b=>b.state==='hair')?.kind||'none');
commit(document.body,'data-balloon-pops',String(couple.popEvents));

// The foreground grass has already been composited below the live
// flowers. Feet and bench end above it. Repainting those 30 rows here
// would erase every moving stem below the lip of the path.
if(!reduce)for(let i=0;i<reeds.length;i++){
 const {x:xx,y:yy,h}=reeds[i];
 if(ox+xx*s< -4||ox+xx*s>W)continue;
 const sway=(Math.sin(time*.93+xx*.027)+.42*Math.sin(time*1.36+i))*(h/12);
 const baseX=snap(ox+xx*s),baseY=snap(oy+yy*s);
 g.strokeStyle=fireworks.active?fireworks.bladeColour(xx,i%3===0):i%3?'#48364f':'#a46b77';
 g.lineWidth=Math.max(1,s);g.beginPath();g.moveTo(baseX,baseY);
 g.quadraticCurveTo(baseX+.16*sway*s,baseY-h*s*.55,baseX+sway*s,baseY-h*s);g.stroke();
}
seasons.weather(g,detailView);
if(butterflies.visitors.length)butterflies.drawVisitors(g,detailView,true);
// A stable seat target clears hair at full height, speech at knee height,
// and both thumb controls. Do not swap sides at the moment of contact.
const near=Math.abs(walk.x-walk.dock)<135;
const buttonPadding=Math.min(W*.4,Math.max(28,44*W/stagePixelWidth,
 stagePixelHeight>stagePixelWidth?(stagePixelWidth*.05+98)*W/stagePixelWidth:0));
const buttonX=Math.max(buttonPadding,Math.min(W-buttonPadding,ax));
const buttonY=ground-Math.max(84*s,53*s+42*H/stagePixelHeight);
const showPet=(nearCat()||!!rest.visit&&!rest.visit.leaving)&&!quiet;
commit(petButton,'text',rest.visit?'结束逗猫':'摸摸小猫','text');
if(petButton.hidden===showPet)petButton.hidden=!showPet;
if(showPet){
 // Place the control next to both figures. During a visit, follow the
 // grounded pair, never the jumping kitten or a hand lifting it.
 const px=stagePixelWidth/W,py=stagePixelHeight/H,catX=(ax+feline.x*s)*px,personX=sx*px;
 const left=Math.min(catX-70,personX-48-20*s*px),right=Math.max(catX+70,personX+48+20*s*px);
 const edge=stagePixelWidth>=stagePixelHeight?stagePixelWidth*.05+103:46;
 const preferRight=catX>=personX;
 const fits=x=>x>=edge&&x<=stagePixelWidth-edge;
 const side=fits(right)&&(preferRight||!fits(left))?right:fits(left)?left:null;
 const x=side??Math.max(46,Math.min(stagePixelWidth-46,catX));
 const y=ground*py-(side===null?48:7);
 commit(petButton,'left',x.toFixed(1)+'px','style');
 commit(petButton,'top',y.toFixed(1)+'px','style');
}
const lyricBubble=$('#lyric-phrase');commit(lyricBubble,'text',lyrics.text,'text');
if(lyrics.text){const lyricOwner=lyrics.source==='jj'?jj:lyrics.source==='gem'?gem:companion,ownerSeated=lyricOwner.visible&&lyricOwner.ready,lyricX=ox+(ownerSeated?walk.futureSeat:walk.x)*s,lyricY=Math.min(ground-(ownerSeated||walk.sit>0?74:rest.action==='crouch'?61:87)*s,near&&!quiet?buttonY-40*H/stagePixelHeight:H);const stageWidth=stagePixelWidth,stageHeight=stagePixelHeight,half=Math.min(196,stageWidth*.76)/2+14;
const aboveKeys=!quiet&&stageWidth<=840&&stageWidth<stageHeight?stageHeight*.815-107:stageHeight;commit(lyricBubble,'left',Math.max(half,Math.min(stageWidth-half,lyricX/W*stageWidth)).toFixed(2)+'px','style');commit(lyricBubble,'top',Math.max(100,Math.min(aboveKeys,lyricY/H*stageHeight)).toFixed(2)+'px','style');}commit(document.body,'data-lyrics-enabled',String(lyrics.enabled));commit(document.body,'data-lyrics-source',lyrics.enabled?lyrics.source:'');
commit(document.body,'data-player-x',walk.x.toFixed(2));commit(document.body,'data-bench-x',String(walk.bench));commit(document.body,'data-seat-x',String(walk.dock));commit(document.body,'data-camera-x',cameraX.toFixed(2));seatHit={left:ax-54*s,right:ax+54*s,top:ground-59*s,bottom:ground+5*s};const button=$('#seat-action');commit(button,'left',(buttonX/W*100).toFixed(2)+'%','style');commit(button,'top',(buttonY/H*100).toFixed(2)+'%','style');if(near!==lastNear){button.classList.toggle('near',near);button.tabIndex=near?0:-1;button.setAttribute('aria-hidden',String(!near));lastNear=near;}
if(lastState!==walk.state){const status={idle:'站立',walking:'漫步中',sitting_down:'正在坐下',seated:'坐在椅子上',standing_up:'正在起身'}[walk.state];$('#action-status').textContent=status;document.body.dataset.action=walk.state;lastState=walk.state;}
 const rising=walk.state==='standing_up'||(walk.state==='seated'&&walk.standCommand);
 const seatLabel=rising?'坐回去':walk.state==='seated'?'起身':walk.state==='sitting_down'||walk.wantSeat?'取消入座':'坐一会';
 if(button.textContent!==seatLabel){
  button.textContent=seatLabel;
  button.setAttribute('aria-label',seatLabel==='坐一会'?'走到座椅坐下':seatLabel==='起身'?'从座椅起身':seatLabel);
 }
if(lastAuto!==walk.auto){updateAuto();lastAuto=walk.auto}
}
function render(){if(!loaded)return;const amount=reveal.value;
 if(amount>0){const saved=seasons;panorama.compose(saved,amount,new SceneProjection(W,H,cameraX));seasons=panorama;quadDrawing=true;try{renderScene();}finally{seasons=saved;quadDrawing=false;}}else renderScene();
 floating.paint();commit(document.body,'data-season-reveal',amount.toFixed(3));
 if(amount>0&&time-quadStatsTime>1){quadStatsTime=time;document.body.dataset.growth=JSON.stringify(quadWorlds.map(w=>w.ecology.model.stats));}
}
function setQuad(next){if(!loaded||next===quad)return;const enteringLandscape=next&&coarse&&!landscapeMode,ticket=++viewRequest;quad=next;chooseCardSong();
 if(enteringLandscape){landscapeMode=true;document.body.classList.add('landscape');resize();}

 if(quad&&!quadWorlds){const v=new SceneProjection(W,H,cameraX),center=v.left+v.visibleWidth*.375,plantRegion={minX:center-v.visibleWidth*.015,maxX:center+v.visibleWidth*.015,spreadX:Math.min(42,v.visibleWidth*.085)};quadWorlds=[0,1,2,3].map(i=>seasons.fork(i,{plantRegion,deferCompose:true}));panorama=new SeasonPanorama(quadWorlds);panorama.dock=walk.bench;}
 if(enteringLandscape){pendingReveal=true;reveal.set(false);tryNativeLandscape(ticket);requestAnimationFrame(()=>{if(ticket===viewRequest&&quad)requestAnimationFrame(()=>{if(ticket===viewRequest&&quad){pendingReveal=false;reveal.set(true);}});});}else{pendingReveal=false;reveal.set(quad);}$('#season-panel').inert=quad||quiet;$('#season-panel').setAttribute('aria-hidden',String(quad||quiet));document.body.classList.toggle('quad',quad);document.body.dataset.view=quad?'four-seasons':'single';updateViewButton();canvas.setAttribute('aria-label',quad?'可自由漫步的四季湖岸，从左到右春夏秋冬，方向键、两侧按钮或点击小路移动。':'二维像素黄昏河岸，方向键漫步，走近长凳坐下，移动起身。');canvas.focus();
}
function updateViewButton(){const b=$('#four-view'),label=coarse?(quad?'收起四季，保留横屏':landscapeMode?(fireworks.active?'展开四季同屏':'返回竖屏'):'横屏展开四季'):quad?'慢慢收起四季':'展开四季同屏';b.setAttribute('aria-pressed',String(quad));b.setAttribute('aria-label',label);b.title=label;document.body.dataset.mobileView=coarse?(showViewport&&!quad?'landscape-single':mobileView.state):'desktop';}
function advanceView(){if(!loaded||layoutChanging||portraitRequested)return;if(!coarse){setQuad(!quad);return;}if(fireworks.active){
 // During the show the view button switches single/four, never portrait.
 mobileView.state=quad?(showViewport?'portrait':'landscape-single'):'four-seasons';
 setQuad(!quad);return;
}const state=mobileView.next();if(state==='four-seasons')setQuad(true);else if(state==='landscape-single')setQuad(false);else{portraitRequested=true;updateViewButton();if(reveal.value===0)endLandscape();}}
$('#four-view').onclick=advanceView;updateViewButton();
function updateAuto(){$('#play').title=walk.auto?'暂停漫步':'自动漫步';$('#play').setAttribute('aria-pressed',String(walk.auto));$('#play').setAttribute('aria-label',walk.auto?'暂停漫步':'自动漫步');$('#play-path').setAttribute('d',walk.auto?'M9 5v14M16 5v14':'m9 5 9 7-9 7Z')}
function tick(ts){animationRequest=0;
 if(!Number.isFinite(ts)||ts<0){last=0;resumeAnimation();return;}
 if(ts<last)last=ts;if(sceneHidden()||frozen||pageAway||surfaceLost||$('#portrait').open)return;const begun=performance.now(),dt=last?Math.max(0,Math.min((ts-last)/1000,.5)):0;last=ts;time+=dt;if(loaded){if(fireworks.active){
 if(fireworks.stopping||readyForShow(ts)){
  if(fireworks.step(dt,cameraX)){if(reports.active)reports.stop();syncFireworks()}
  else reports.tick(fireworks);
 }
}const dir=held;events.prepare();followCat();events.stepLyrics(dt);const visitBefore=rest.visit,orientFirst=rest.action&&!rest.visit&&!rest.recovering&&!walk.onAxis&&rest.time===0;if(orientFirst)walk.faceLake(dt);
 // A slow presentation must not fast-forward through the kitten's landing
 // or skip a weight shift. Keep wall time for the rest of the scene.
 const poseDt=visitBefore?Math.min(dt,1/24):dt;
 rest.step(orientFirst?0:poseDt,events.restEligible(petGoal===null&&walk.state==='idle'&&Math.abs(walk.velocity)<.1&&!dir&&walk.target===null&&!walk.auto&&!walk.wantSeat&&!layoutChanging));if(visitBefore&&!rest.visit)feline.resumeFromLap(visitBefore);const departing=walk.state==='seated'&&!!((dir&&inputToken!==walk.ignoredToken)||walk.standCommand||walk.target!==null||walk.auto),finishContact=departing&&mystery.visible&&mystery.ready&&seatedLean.amount>.15;if(!$('#portrait').open&&!rest.action&&!finishContact){const count=Math.max(1,Math.ceil(dt/.016667));for(let i=0;i<count;i++)walk.step(dt/count,dir,inputToken);}couple.step(dt,{present:mystery.visible&&mystery.ready,seated:walk.state==='seated'&&!departing,bench:walk.bench,sunX:LakeSurface.sunX});seatedLean.step(dt,mystery.visible&&mystery.ready&&walk.state==='seated'&&!departing);commit(document.body,'data-couple-departing',String(finishContact));if(!pendingReveal)reveal.step(dt);if(portraitRequested&&reveal.value===0)endLandscape();seasons.detail=budget.detail;seasons.step(dt,walk);const chairGuest=benchPartnerOffset();seasons.trackSeat(dt,walk.sit,chairGuest);if(reveal.target||reveal.value>0){for(const world of quadWorlds){world.detail=budget.detail*.62;world.step(dt,walk);if(world.clock.snow>.01)world.trackSeat(dt,walk.sit,chairGuest);}}const ecologyView=natureView();events.stepFish(dt,ecologyView);butterflies.step(dt,ecologyView);const catWeather=reveal.value>0?panorama.sample(walk.bench+feline.x):seasons.clock;const catWasOnBench=feline.surface==='bench',outerPerch=mystery.visible&&mystery.ready;feline.step(dt,{snow:catWeather.snow,rain:catWeather.rain,playerX:walk.x-walk.bench,playerMoving:walk.state==='walking',benchOccupied:occupiedRightSeat()&&!outerPerch,outerPerch});if(catReady&&!catWasOnBench&&feline.surface==='bench')couple.cutByCat(LakeSurface.sunX);const aim=SceneProjection.follow(walk,viewWidth,seasons.ecology.model.leftPad,seasons.clock.summer*(1-reveal.value));cameraX+=(aim-cameraX)*(1-Math.exp(-dt*2.2));if(budget.paintDue(ts)){const paintDt=lastPaint?(ts-lastPaint)/1000:dt;render();lastPaint=ts;budget.record(performance.now()-begun,paintDt);}}animationRequest=floating.requestFrame(tick);}

let catLoading=false,catRetryTimer=0;
function loadCatAssets(retry=true){
 if(catReady||catLoading||!loaded)return;
 clearTimeout(catRetryTimer);catLoading=true;
 const loadSheet=async(im,src,w,h)=>{
  if(im.naturalWidth===w&&im.naturalHeight===h)return;
  im.src=src;
  await loadImage(im);
  if(im.naturalWidth!==w||im.naturalHeight!==h)throw Error('Invalid cat atlas');
 };
 // Keep the successful sheet. Do not restart a request that is still in flight
 // when the other sheet fails or the device comes online again.
 Promise.allSettled([
  loadSheet(cat,window.PIXEL_ASSETS?.cat||'assets/cat-groom-ready.png',512,256),
  loadSheet(catActions,window.PIXEL_ASSETS?.catActions||'assets/cat-actions-ready.png',1792,704)
 ]).then(results=>{
  if(results.some(r=>r.status==='rejected'))throw Error('Cat artwork unavailable');
  catFrames.length=catActionFrames.length=0;
  hydrateAtlas(cat,4,2,128,128,catFrames);hydrateAtlas(catActions,4,4,448,176,catActionFrames);
  catReady=true;requestVisit();$('#cat-interact').hidden=false;
  if(!surfaceLost&&!sceneHidden())render();
 }).catch(()=>{
  if(retry&&!catReady)catRetryTimer=setTimeout(()=>loadCatAssets(false),4500);
 }).finally(()=>{catLoading=false;});
}
addEventListener('online',()=>{
 if(!loaded)return;
 loadCatAssets(false);
 if(catReady)requestVisit();
 if(!surfaceLost)details.retry();
});
$('#ui').inert=true;resize();let startupReady=0;Promise.all([bg,sheet].map(im=>loadImage(im).then(()=>{startupReady++;const t=$('#loading-text');if(t)t.textContent='余 晖 · '+startupReady+' / 2';}))).then(()=>{lg.drawImage(bg,0,0,BG_W,BG_H);seasons=new SeasonWorld(landscape,walk.bench,viewWidth);seasons.onChoice=()=>chooseCardSong();chooseCardSong();seasons.attachJourney(()=>{if(sceneMusic.requested||sceneMusic.playing)sceneMusic.stop();},toast);prepareActor();cameraX=SceneProjection.follow(walk,viewWidth);loaded=true;$('#ui').inert=document.body.classList.contains('desktop-float');document.body.dataset.sceneState='ready';resize();$('#loading').inert=true;$('#loading').classList.add('done');setTimeout(()=>$('#loading')?.remove(),320);if(surfaceLost){document.body.dataset.sceneState='restoring';scheduleRecovery();}else if(!sceneHidden()&&!animationRequest)animationRequest=floating.requestFrame(tick);loadCatAssets();}).catch(()=>{document.body.dataset.sceneState='error';$('#loading')?.remove();const err=$('#error');if(err){err.style.display='grid';const t=$('#error-text');if(t)t.textContent='画面暂时未能加载，轻触重新加载';}});
for(const [id,dir] of [['left',-1],['right',1]]){
 const b=$('#'+id);
 b.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);pressDirection(e.pointerId,dir);};
 b.onpointerup=e=>releaseDirection(e.pointerId);
 b.onpointercancel=b.onlostpointercapture=e=>releaseDirection(e.pointerId,true);
 b.onclick=e=>{if(e.detail===0&&!held)shortStep(dir);};
}
addEventListener('keydown',e=>{
 if(!loaded||surfaceLost||layoutChanging||e.defaultPrevented||e.isComposing||e.altKey||e.metaKey||e.ctrlKey)return;
 if($('#desktop-guide').open||(e.key===' '&&e.target.closest?.('button'))||e.target.closest?.('#local-debug-panel')||$('#portrait').open)return;
 if(e.key==='Escape'){
  if(e.repeat)return;
  if(quiet){setQuiet(false);return}
  if(fireworks.active){if(!fireworks.stopping)showButton.click();return}
 }
 if(e.target.closest?.('#season-panel'))return;
  if(e.key==='Escape'&&(quad||landscapeMode||reveal.value>0)){if(coarse)advanceView();else setQuad(false);return;}const key=e.key.toLowerCase();if(['arrowleft','arrowright','a','d',' '].includes(key)){e.preventDefault();if(key===' '){if(!e.repeat)toggleWalk()}else if(!e.repeat)pressDirection(key,key==='arrowright'||key==='d'?1:-1);}});
addEventListener('keyup',e=>releaseDirection(e.key.toLowerCase()));addEventListener('blur',()=>{clearMoveInput()});let lastViewW=innerWidth,lastViewH=innerHeight;addEventListener('resize',()=>{const w=innerWidth,h=innerHeight;if((w>h)!==(lastViewW>lastViewH)){clearMoveInput();}lastViewW=w;lastViewH=h;});
function seatCommand(keepFocus=true){
 if(!loaded||layoutChanging||surfaceLost)return;
 events.cancelPendingSeat?.();
 if(walk.state==='standing_up'||(walk.state==='seated'&&walk.standCommand))walk.sitDown();
 else if(walk.sit>0||walk.state==='sitting_down'||walk.wantSeat)walk.standUp();
 else walk.sitDown();
 updateAuto();if(keepFocus)canvas.focus();
}
$('#seat-action').onclick=seatCommand;
$('#cat-interact').onclick=()=>{feline.request();canvas.focus()};
function scenePoint(xx,yy,keepFocus=true){if(!loaded||layoutChanging)return;if(quiet){setQuiet(false);return;}if(seatHit&&xx>=seatHit.left&&xx<=seatHit.right&&yy>=seatHit.top&&yy<=seatHit.bottom){seatCommand(keepFocus);return;}const projection=new SceneProjection(W,H,cameraX),point=projection.screenToWorld(xx,yy);if(point.y<BG_H*.845){
 const {x,y}=point;
 if(y<=351||y>=451||y>424&&Math.abs(x-walk.x)<14)return;
 const surface=reveal.value>0?panorama.sample(x):seasons.clock;
 const pads=reveal.value>.5&&quadWorlds?quadWorlds[1]:seasons;
 if(pads.clock.summer>.18&&pads.ecology.model.pads.some(p=>p.stage&&Math.abs(x-p.x)<p.radius&&Math.abs(y-p.y)<6))return;
 if(waterTouch.touch(x,y,time,surface.ice,reduce)&&keepFocus)canvas.focus({preventScroll:true});
 return;
}events.cancelPendingSeat?.();walk.walkTo(point.x);showDestination(walk.target);updateAuto();if(keepFocus)canvas.focus();}
canvas.onpointerdown=e=>{if(e.button!==0)return;const rect=canvas.getBoundingClientRect(),point=SceneProjection.clientPoint(e.clientX,e.clientY,rect,W,H,rotatedView());scenePoint(point.x,point.y);};
function toggleWalk(){
 if(!loaded||layoutChanging||surfaceLost)return;
 events.cancelPendingSeat?.();walk.setAuto(!walk.auto);updateAuto();
}
$('#play').onclick=()=>{toggleWalk();canvas.focus()};
function setQuiet(v){quiet=v;$('#ui').classList.toggle('quiet',v);if(v){clearMoveInput();}for(const selector of ['.top','.season-panel','.touch','#seat-action','#pet-cat','#cat-interact']){const el=$(selector);el.inert=v||(el.id==='season-panel'&&quad);}$('#season-panel').setAttribute('aria-hidden',String(v||quad));}$('#hide').onclick=()=>setQuiet(true);$('#wake').onclick=()=>setQuiet(false);
let portraitClose=false;
function portrait(){
 // The card and the zoomed view both use native texels from the gameplay atlas.
 const c=$('#portrait-canvas'),p=c.getContext('2d',{willReadFrequently:true});
 const frame=frames[portraitBack?4:1],sprite=frame;
 c.width=140;c.height=230;p.imageSmoothingEnabled=false;
 const label=portraitClose?'返回全身':portraitBack?'查看背面细节':'查看面部细节';
 c.title=label;c.setAttribute('aria-pressed',String(portraitClose));c.setAttribute('aria-label','beautiful girl，'+label);
 $('#turn').textContent=portraitBack?'看正面':'转身';
 const [x,y,w,h]=portraitClose?[77,17,70,115]:[42,16,140,230];
 // A small local-contrast lift, with unchanged outline, hue and face proportions.
 // Work once per facing rather than resharpening an enlarged canvas.
 const key=portraitBack?'rearCard':'frontCard';
 if(!frame[key]){
  const cell=document.createElement('canvas');cell.width=140;cell.height=230;
  const q=cell.getContext('2d',{willReadFrequently:true});
  q.drawImage(sprite.image,sprite.x+42,sprite.y+16,140,230,0,0,140,230);
  const map=q.getImageData(0,0,140,230),a=map.data,src=a.slice();
  const lum=i=>.23*src[i]+.65*src[i+1]+.12*src[i+2];
  for(let y=1;y<229;y++)for(let x=1;x<139;x++){
   const i=4*(y*140+x);
   if(Math.min(src[i+3],src[i-1],src[i+7],src[i-557],src[i+563])<245)continue;
   const fine=lum(i)-(lum(i-4)+lum(i+4)+lum(i-560)+lum(i+560))*.25;
   const d=Math.max(-6,Math.min(6,fine*(y<42?.225:.12)));
   a[i]+=d;a[i+1]+=d;a[i+2]+=d;
  }
  q.putImageData(map,0,0);frame[key]=cell;
 }
 p.drawImage(frame[key],x-42,y-16,w,h,0,0,140,230);
 c.dataset.facing=portraitClose?'detail':portraitBack?'back':'front';
 c.dataset.ready='true';c.dataset.style='pixel';
}
const faceCard=$('#portrait-canvas');
document.querySelector('.primary-character .character-name').onclick=()=>faceCard.click();
faceCard.onclick=()=>{portraitClose=!portraitClose;portrait();};
faceCard.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)faceCard.click();}};
$('#detail').onclick=()=>{if(!loaded)return;chooseCardSong();walk.setAuto(false);clearMoveInput();updateAuto();portraitBack=false;portraitClose=false;portrait();partnerPreview.reset();gemPreview.reset();jjPreview.reset();ensureMysteryPreview();reports.pause();$('#portrait').showModal()};$('#turn').onclick=()=>{portraitBack=!portraitBack;portraitClose=false;portrait()};$('#close').onclick=()=>{$('#portrait').close();resumeAnimation();};$('#portrait').addEventListener('close',()=>resumeAnimation());$('#portrait').onclick=e=>{if(e.target===$('#portrait')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){e.target.close();resumeAnimation();}}};
let tt;function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(tt);tt=setTimeout(()=>$('#toast').classList.remove('show'),2200)}
const photoButton=$('#photo');
photoButton.onclick=()=>{
 if(!loaded||photoButton.disabled)return;
 if(surfaceLost){toast('画面恢复后再试一次');return;}
 const name=quad?'余晖-四季同屏.png':'余晖-河岸小憩.png';
 const failed=()=>{photoButton.disabled=false;toast('未能保存画面，轻点相机重试');};
 photoButton.disabled=true;
 try{
  // toBlob takes a snapshot immediately, even when its callback is deferred.
  // Use the existing high-resolution surface directly whenever possible.
  let shot=canvas;
  if(canvas.width!==W*2||canvas.height!==H*2){
   shot=document.createElement('canvas');shot.width=W*2;shot.height=H*2;
   const p=shot.getContext('2d');p.imageSmoothingEnabled=true;p.imageSmoothingQuality='high';
   p.drawImage(canvas,0,0,shot.width,shot.height);
  }
  shot.toBlob(blob=>{
   if(!blob){failed();return;}
   try{
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    setTimeout(()=>URL.revokeObjectURL(url),15000);
    link.href=url;link.download=name;link.click();photoButton.disabled=false;
    toast('已保存此刻');
   }catch{failed();}
  });
 }catch{failed();}
};
let nativePortrait=false,fullscreenBusy=false;
async function nativeFullscreen(portrait=false){if(fullscreenBusy)return;fullscreenBusy=true;const ticket=viewRequest;try{if(sceneFullscreenElement()){await leaveSceneFullscreen();return;}const request=sceneRequestMethod();if(!request){toast('此浏览器不支持页面全屏，可添加到主屏幕打开');return;}await requestSceneFullscreen(request,{navigationUI:'hide'});ownsFullscreen=!!sceneFullscreenElement();if(ticket!==viewRequest&&!landscapeMode){await leaveSceneFullscreen();return;}let target=landscapeMode?'landscape':portrait?'portrait':null;for(let attempt=0;target&&attempt<2;attempt++){try{await screen.orientation?.lock?.(target);}catch{break;}const desired=sceneFullscreenElement()?(landscapeMode?'landscape':portrait&&ticket===viewRequest?'portrait':null):null;if(target===desired){nativePortrait=target==='portrait';if(target==='landscape'){ownsFullscreen=true;ownsOrientation=true;}break;}try{screen.orientation?.unlock?.();}catch{}target=desired;}if(landscapeMode)ownsFullscreen=true;}catch{toast('当前浏览器未允许全屏，可添加到主屏幕打开');}finally{fullscreenBusy=false;resize();}}
$('#fullscreen').onclick=()=>nativeFullscreen(coarse&&!landscapeMode);$('#portrait-fullscreen').onclick=()=>nativeFullscreen(true);
function noteFullscreen(){
 const active=!!sceneFullscreenElement();
 for(const id of ['#fullscreen','#portrait-fullscreen']){
  const button=$(id);button.setAttribute('aria-pressed',String(active));
  if(!button.dataset.enterTitle)button.dataset.enterTitle=button.getAttribute('aria-label')||button.title;
  const label=active?'退出全屏':button.dataset.enterTitle;
  button.setAttribute('aria-label',label);button.title=label;
 }
 if(!active){
  if(ownsFullscreen){ownsFullscreen=false;releaseNativeLandscape();}
  if(nativePortrait){nativePortrait=false;try{screen.orientation?.unlock?.();}catch{}}
 }
 resize();
}
document.addEventListener('fullscreenchange',noteFullscreen);
document.addEventListener('webkitfullscreenchange',noteFullscreen);
$('#hint').textContent=coarse?'按住两侧漫步 · 走近椅子坐下 · 移动起身':'← → 漫步 · 走近椅子坐下 · 移动起身';setTimeout(()=>$('#hint').classList.add('fade'),11000);addEventListener('resize',resize);function pauseAnimation(){reports.pause();clearMoveInput();floating.cancelFrame(animationRequest);animationRequest=0;document.body.dataset.sceneState=surfaceLost?'restoring':'paused';}
function resumeAnimation(remeasure=false){if(!loaded||sceneHidden()||frozen||pageAway||$('#portrait').open)return;if(surfaceLost){scheduleRecovery();return;}reports.resume();last=performance.now();if(remeasure)resize();document.body.dataset.sceneState='ready';if(!animationRequest)animationRequest=floating.requestFrame(tick);}
let lossTimer=0;
function reportSurfaceFailure(){
 document.body.dataset.sceneState='error';
 const panel=$('#error');panel.style.display='grid';
 $('#error-text').textContent='风景暂时未能恢复，可以重试或重新加载。';
 if(!$('#retry-surface')){
  const retry=document.createElement('button');retry.type='button';
  retry.id='retry-surface';retry.className='small';retry.textContent='重试恢复';
  retry.onclick=()=>{recoverAttempts=0;scheduleRecovery();};
  panel.insertBefore(retry,panel.querySelector('.reload-link'));
 }
}
function failedSurface(){
 if(++recoverAttempts<3)scheduleRecovery(450);
 else reportSurfaceFailure();
}
function restoreScene(){clearTimeout(lossTimer);if(!loaded||sceneHidden()||frozen||pageAway)return;pauseAnimation();surfaceLost=true;document.body.dataset.sceneState='restoring';if(g.isContextLost?.()){failedSurface();return;}try{SceneSurface.generation++;SceneSurface.watch(canvas);details.restore();lake?.reset();fireworks.resetSurfaces();landscape=SceneSurface.watch(document.createElement('canvas'));lg=landscape.getContext('2d');landscape.width=BG_W;landscape.height=BG_H;lg.imageSmoothingEnabled=false;lg.drawImage(bg,0,0,BG_W,BG_H);seasons.restoreGraphics(landscape);if(quadWorlds){for(const world of quadWorlds)world.restoreGraphics(null,seasons);panorama=new SeasonPanorama(quadWorlds);panorama.dock=walk.bench;}if(catReady){hydrateAtlas(cat,4,2,128,128,catFrames);hydrateAtlas(catActions,4,4,448,176,catActionFrames);}prepareActor();for(const state of Object.values(guests))if(state.ready)rebuildGuest(state);surfaceLost=false;recoverAttempts=0;lastRecoveryAt=performance.now();$('#error').style.display='none';if($('#portrait').open){portrait();ensurePartnerPreview();ensureGemPreview();ensureJjPreview();ensureMysteryPreview();resize();document.body.dataset.sceneState='ready';}else resumeAnimation(true);}catch{failedSurface();}}
function scheduleRecovery(delay=80){if(recoverTimer||!loaded||sceneHidden()||frozen||pageAway)return;recoverTimer=setTimeout(()=>{recoverTimer=0;restoreScene();},delay);}
addEventListener('afterglow-surface-lost',()=>{
 surfaceLost=true;pauseAnimation();clearTimeout(lossTimer);
 // A discarded offscreen canvas may never deliver contextrestored.
 lossTimer=setTimeout(()=>{if(surfaceLost)scheduleRecovery(0);},900);
});
addEventListener('afterglow-surface-restored',()=>{
 clearTimeout(lossTimer);surfaceLost=true;scheduleRecovery();
});
document.addEventListener('visibilitychange',()=>{if(floating.videoActive){pauseAnimation();resumeAnimation(!document.hidden);return;}if(sceneHidden()){hiddenAt=Date.now();pauseAnimation();}else{if(hiddenAt&&Date.now()-hiddenAt>=30000)surfaceLost=true;hiddenAt=0;resumeAnimation(true);}});document.addEventListener('freeze',()=>{frozen=true;pauseAnimation();});document.addEventListener('resume',()=>{frozen=false;resumeAnimation(true);});addEventListener('pagehide',()=>{pageAway=true;pauseAnimation();});addEventListener('pageshow',e=>{pageAway=false;if(loaded&&e.persisted&&performance.now()-lastRecoveryAt>1000)surfaceLost=true;resumeAnimation(true);});

const events=SceneEvents.bind({
 models:{walk,fish,waterTouch,cat:feline,rest,couple,lyrics,butterflies},ready:()=>loaded,catReady:()=>{if(!catReady)loadCatAssets(false);return catReady;},
 environment:()=>{const present=mystery.visible&&mystery.ready,clock=reveal.value>0?panorama.sample(walk.bench+feline.x):seasons.clock;return{present,seated:walk.state==='seated',bench:walk.bench,sunX:LakeSurface.sunX,outerPerch:present,benchOccupied:occupiedRightSeat()&&!present,snow:clock.snow,rain:clock.rain,playerX:walk.x-walk.bench,playerMoving:walk.state==='walking',...natureView()};},
 season:index=>{
  if(layoutChanging||portraitRequested)throw Error('正在转屏，稍后再选季节。');
  if(quad)advanceView();
  document.querySelector('[data-season="'+index+'"]').click();
 },
 koi:()=>{
  const summer=quad&&quadWorlds?quadWorlds[1]:seasons;
  if(summer===seasons)document.querySelector('[data-season="1"]').click();
  const e=summer.ecology,rest=Math.max(0,e.model.pondEnd+1-e.model.ages[1]);
  if(rest)e.step(rest,{weights:[0,1,0,0],snow:0,ice:0});
  summer.compose();
 },
 bloom:()=>{
  const spring=quad&&quadWorlds?quadWorlds[0]:seasons;
  if(spring===seasons)document.querySelector('[data-season="0"]').click();
  const e=spring.ecology;
  const rest=Math.max(0,101-e.model.ages[0]);
  if(rest)e.step(rest,{weights:[1,0,0,0],snow:0,ice:0});
  spring.compose();
 },
 puff:()=>{
  const v=natureView(),garden=quad&&quadWorlds?quadWorlds[0].ecology.verge:seasons.ecology.verge;
  if(!quad&&v.spring<.4)throw Error('请先选春天，等花开后再试。');
  if(garden.still)throw Error('当前设备启用了减少动态效果。');
  const x=v.left+v.width*(quad?.12:.48);
  const candidates=(garden.model?.meadow||[]).filter(p=>p.near&&p.slot!==undefined&&p.birth+p.duration<=garden.model.ages[0]);
  if(!candidates.length)throw Error('花梢还没长好。点「花海盛开」后再试。');
  const flower=candidates.reduce((a,b)=>Math.abs(a.x-x)<Math.abs(b.x-x)?a:b);
  garden.puff(flower.x);
 },
 mist:()=>{const c=(quad&&quadWorlds?quadWorlds[3]:seasons).clock;if(c.weights[3]<.2)throw Error('请先切换到冬季，等雪花开始飘落。');c.showFog();},
 stopInput:()=>{clearMoveInput();walk.setAuto(false);updateAuto();},
 partner:async id=>{const states=guests;if(id==='none'){companionRevision++;for(const state of Object.values(states))state.visible=false;couple.lastPresent=false;lyrics.accompany(null);}else{if(!states[id])throw Error('未知伙伴');if(!states[id].visible)selectCompanion(id);const revision=companionRevision;await ensureGuest(id);if(revision!==companionRevision||!states[id].visible)return false;if(!states[id].ready)throw Error('伙伴暂时未能加载，请再试一次');}updateCompanionButtons();render();return true;},
 refresh:()=>{updateCompanionButtons();if(loaded&&!surfaceLost)render();}
});
// A rotated native range accepts the first tap but can discard vertical
// movement. Map only touch drags in that layout. Keep keyboard, mouse and
// unrotated ranges native, and use each control's existing input handlers.
for(const range of document.querySelectorAll('#stage input[type=range]')){
 let pointer=null,initial;
 const update=e=>{
  if(e.pointerId!==pointer||!rotatedView())return;
  const rect=range.getBoundingClientRect(),thumb=range.id==='season-range'?11:16;
  const fraction=(e.clientY-rect.top-thumb/2)/Math.max(1,rect.height-thumb);
  const previous=range.value,low=Number(range.min);
  range.value=low+Math.max(0,Math.min(1,fraction))*(Number(range.max)-low);
  if(range.value!==previous)range.dispatchEvent(new Event('input',{bubbles:true}));
 };
 range.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.pointerType!=='touch'||!rotatedView())return;
  pointer=e.pointerId;initial=range.value;
  range.setPointerCapture(pointer);update(e);
 });
 range.addEventListener('touchstart',e=>{
  if(pointer!==null&&e.cancelable)e.preventDefault();
 },{passive:false});
 range.addEventListener('pointermove',update);
 const finish=e=>{
  if(e.pointerId!==pointer)return;
  pointer=null;
  if(range.value!==initial)range.dispatchEvent(new Event('change',{bubbles:true}));
 };
 for(const event of ['pointerup','pointercancel','lostpointercapture'])range.addEventListener(event,finish);
}
})();



