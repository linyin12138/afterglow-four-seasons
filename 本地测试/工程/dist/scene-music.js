'use strict';
class SceneMusic{
 constructor(audio,{src='',onState=()=>{},onError=()=>{}}={}){
  this.audio=audio;this.onState=onState;this.onError=onError;this.source='';this.requested=false;this.playing=false;this.ticket=0;
  audio.loop=true;audio.preload='none';audio.volume=.5;
  // A play event only confirms intent. The first decoded frames can arrive
  // much later, or the user can cancel while this request is in flight.
  audio.addEventListener('play',()=>{if(!this.requested)audio.pause();});
  audio.addEventListener('playing',()=>{
   if(!this.requested){audio.pause();return;}
   if(audio.paused||audio.readyState<3)return;
   this.playing=true;this.emit();
  });
  audio.addEventListener('waiting',()=>{if(this.requested)this.emit();});
  audio.addEventListener('pause',()=>{if(!audio.paused)return;const wasPlaying=this.playing;this.playing=false;if(wasPlaying&&this.requested){this.requested=false;this.ticket++;}this.emit();});
  audio.addEventListener('error',()=>{if('error' in audio&&!audio.error)return;const active=this.requested||this.playing;this.ticket++;this.requested=false;this.playing=false;this.emit();if(active)this.onError('这首歌暂时无法播放，请稍后重试');});
  this.setSource(src);
 }
 emit(){
  const loading=this.requested&&(!this.playing||this.audio.readyState<3);
  this.onState({playing:this.playing&&!loading,requested:this.requested,loading,available:!!this.source});
 }
 setSource(src){this.stop();this.source=typeof src==='string'?src:'';if(this.source)this.audio.src=this.source;else this.audio.removeAttribute?.('src');this.emit();}
 stop(){this.ticket++;this.requested=false;this.playing=false;this.audio.pause();try{this.audio.currentTime=0;}catch{}this.emit();}
 async toggle(){
  if(this.requested||this.playing){this.stop();return false;}
  if(!this.source){this.onError('歌曲还未准备好');return false;}
  const ticket=++this.ticket;this.requested=true;this.emit();
  try{if(this.audio.error)this.audio.load?.();await this.audio.play();if(ticket!==this.ticket){if(!this.requested)this.audio.pause();return false;}this.playing=!this.audio.paused;this.emit();return this.playing;}
  catch{if(ticket!==this.ticket)return false;this.requested=false;this.playing=false;this.emit();this.onError('歌曲未能开始播放，请再点一次');return false;}
 }
}
// A single native player for all four card tracks. Resolve the source
// in the user's gesture. A season choice never starts a silent player.
class SeasonSongs{
 constructor(player,button,assets={},override=''){
  this.player=player;this.button=button;
  const d=player.audio.dataset;
  const paths=[d.spring,d.summer,d.src,d.winter];
  this.tracks=['spring','summer','autumn','winter'].map((id,i)=>({
   id,src:override||assets[['springSong','summerSong','music','winterSong'][i]]||paths[i]||player.source,
   label:['春 · 唯一','夏 · 当你','秋 · The Truth That You Leave','冬 · 认真的雪'][i]
  }));
  this.active=null;
 }
 choose(index,panorama=false,prepare=false){
  const m=this.player,track=this.tracks[panorama?2:index]||this.tracks[2];
  const label=panorama?'四季同屏 · The Truth That You Leave':track.label;
  if(this.button.getAttribute('aria-description')!==label)this.button.setAttribute('aria-description',label);
  const resume=m.requested||m.playing;
  if(!resume&&!prepare)return;
  if(track===this.active)return;
  this.active=track;m.audio.dataset.track=track.id;
  if(track.src===m.source)return;
  m.setSource(track.src);
  if(resume)m.toggle();
 }
}
// One transport owns the season strip. The position comes from decoded
// media, never a timer or an estimate based on the number of frames.
class SeasonJourney{
 constructor(clock,{src='',makeAudio=()=>new Audio(),onState=()=>{},onError=()=>{},silence=()=>{}}={}){
  this.clock=clock;this.src=src;this.makeAudio=makeAudio;
  this.onState=onState;this.onError=onError;this.silence=silence;
  this.audio=null;this.state='idle';this.ticket=0;this.resuming=false;
 }
 get active(){return this.state==='playing'||this.state==='loading';}
 setup(){
  const a=this.audio=this.makeAudio();
  a.loop=false;a.preload='none';a.volume=.48;
  a.addEventListener('playing',()=>{
   if(!this.active){if(!a.paused)a.pause();return;}
   if(this.state==='loading'&&!a.paused)this.started();
  });
  a.addEventListener('pause',()=>{
   if(!this.active||!a.paused)return;
   if(a.ended)this.finish();
   else if(this.state==='playing')this.pause();
  });
  a.addEventListener('ended',()=>{if(a.ended&&this.active)this.finish();});
  a.addEventListener('error',()=>{if(this.active&&a.error)this.fail();});
  a.src=this.src;
  return a;
 }
 sync(){
  if(this.state!=='playing')return;
  this.clock.seekTour(this.audio.currentTime);
 }
 started(){
  if(!this.resuming)this.clock.beginTour();
  this.state='playing';this.sync();this.onState();
 }
 toggle(){
  if(this.active){this.pause();return;}
  const ticket=++this.ticket;
  const previous=this.state;
  this.resuming=previous==='paused';
  this.state='loading';this.onState();
  try{
   if(!this.src){this.fail();return;}
   const a=this.audio||this.setup();
   if(a.error||previous==='error')a.load?.();
   if(!this.resuming&&(a.ended||a.currentTime>0))a.currentTime=0;
   this.silence();
   // Play synchronously inside the same click for mobile browsers.
   const promise=a.play();
   promise?.then(()=>{
    if(this.ticket!==ticket)return;
    if(this.state==='loading'&&!a.paused)this.started();
   },()=>{if(this.ticket===ticket&&this.active)this.fail();});
  }catch{if(this.ticket===ticket)this.fail();}
 }
 pause(){
  if(!this.active)return;
  this.sync();
  const pending=this.state==='loading';
  this.state=pending&&!this.resuming?'idle':'paused';
  this.ticket++;this.clock.setAuto(false);
  this.audio?.pause();this.onState();
 }
 cancel(){
  if(this.state==='idle')return;
  this.sync();this.ticket++;this.state='idle';this.clock.setAuto(false);
  this.audio?.pause();if(this.audio)try{this.audio.currentTime=0;}catch{}
  this.onState();
 }
 finish(){
  this.ticket++;this.state='finished';
  this.clock.seekTour(90);this.clock.setAuto(false);
  this.onState();
 }
 fail(){
  this.ticket++;this.state='error';this.clock.setAuto(false);
  this.audio?.pause();this.onState();
  this.onError('四季音乐暂时无法播放，轻点播放键重试');
 }
}
if(typeof module!=='undefined')module.exports={SceneMusic,SeasonJourney};else Object.assign(window,{SceneMusic,SeasonJourney});
