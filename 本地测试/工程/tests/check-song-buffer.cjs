'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {SceneMusic}=require('../dist/scene-music.js');

class DeferredTrack extends EventTarget{
 constructor(){super();this.paused=true;this.readyState=0;}
 send(type){this.dispatchEvent(new Event(type));}
 play(){this.paused=false;this.send('play');return new Promise(resolve=>this.resolve=resolve);}
 pause(){this.paused=true;this.send('pause');}
}
test('a play request is cancellable while loading and only playing clears the busy state',async()=>{
 const a=new DeferredTrack();
 let last;
 const m=new SceneMusic(a,{src:'first',onState:s=>last=s});
 for(const end of ['cancel','pause','stop','recover']){
  a.readyState=0;const task=m.toggle();
  assert(last.requested&&last.loading&&!last.playing);
  // A queued event from the previous track must not mark an empty player ready.
  a.send('playing');
  assert(last.loading);
  if(end==='cancel'){
   await m.toggle();a.resolve();await task;a.send('playing');
   assert(!last.requested&&!last.playing&&!last.loading&&a.paused);
   continue;
  }
  a.readyState=4;a.send('playing');a.resolve();await task;
  assert(last.playing&&!last.loading&&last.requested);
  a.readyState=2;a.send('waiting');
  assert(last.requested&&last.loading);
  if(end==='pause')a.pause();
  if(end==='stop')m.stop();
  if(end==='recover'){
   a.readyState=4;a.send('playing');
   assert(last.playing&&!last.loading&&last.requested);
   m.stop();
  }
  assert(!last.requested&&!last.playing&&!last.loading&&a.paused);
 }
});
