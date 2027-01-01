'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const FX=require('../dist/fireworks'),Reports=require('../dist/firework-sound');

// Node has no AudioContext. Exercise the actual graph, score and live scheduler
// against two independent clocks, observing the start/stop boundary of Web Audio.
function audioClock(){
 const sources=[];
 const param=()=>({value:0,setValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){},
  linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
 const node=()=>({connect(){},disconnect(){this.disconnected=true}});
 return {sources,currentTime:10,state:'running',sampleRate:48000,resume:async()=>{},suspend:async()=>{},
  createBuffer:(_,n)=>({getChannelData:()=>new Float32Array(n)}),
  createGain:()=>({...node(),gain:param()}),
  createBiquadFilter:()=>({...node(),frequency:param(),Q:param()}),
  createDynamicsCompressor:()=>({...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()}),
  createConvolver:node,createWaveShaper:node,createStereoPanner:()=>({...node(),pan:param()}),
  createBufferSource(){
   const source={...node(),playbackRate:param(),until:Infinity,
    start(when,offset,len){Object.assign(this,{when,offset,len})},
    stop(when=0){this.until=when}};
   sources.push(source);return source;
  }};
}
async function setup(lead=.09){
 const fx=new FX();fx.start(2529);
 const main=Reports.plan(fx).find(q=>q.type==='break'),ctx=audioClock();
 const sound=new Reports('local',()=>false);
 sound.ctx=ctx;sound.graph=Reports.graph(ctx);sound.buffer={duration:15};
 fx.elapsed=main.at-lead;
 await sound.play(fx);
 const reports=()=>ctx.sources.filter(s=>s.offset>=main.offset&&s.offset<main.offset+main.len);
 const arriving=reports()[0];
 assert(arriving&&Math.abs(arriving.when-10-lead)<.002,'control: first main explosion queued');
 return {fx,main,ctx,sound,reports,arriving};
}
function cancelled(source){
 return source.disconnected||source.until<=source.when;
}

for(const action of ['stop','pause'])test(action+' silences a pending explosion before its attack',async()=>{
 const {sound,ctx,arriving}=await setup();
 ctx.currentTime+=.075;
 sound[action]();
 assert(cancelled(arriving),'explosion scheduled 15 ms after '+action+' must never start');
 assert.equal(sound.voices.size,0);
});

test('quick restart during the visual fade leaves one audible attack',async()=>{
 const {sound,fx,ctx,reports}=await setup(.025);
 fx.stop();sound.stop();
 ctx.currentTime+=.005;fx.step(.005);fx.start();
 await sound.play(fx);
 const attacks=reports().filter(s=>!cancelled(s));
 assert.equal(attacks.length,1);
 assert(Math.abs(attacks[0].when-10.025)<.001);
});

test('a replacement show retires the prior queue even without an intervening stop',async()=>{
 const {sound,fx,arriving}=await setup();
 fx.finish();fx.start(17);
 await sound.play(fx);
 assert(cancelled(arriving));
});

test('a forward jump seeks inside an explosion and cancels the old future attack',async()=>{
 const {sound,fx,ctx,main,reports,arriving}=await setup();
 fx.elapsed=main.at+.32;ctx.currentTime+=.015;sound.tick(fx);
 assert(cancelled(arriving));
 const active=reports().filter(s=>!cancelled(s));
 assert.equal(active.length,1);
 assert(Math.abs(active[0].offset-(main.offset+.32*main.pitch))<1e-6);
 assert(Math.abs(active[0].len/active[0].playbackRate.value-(main.len/main.pitch-.32))<1e-6);
});

test('audio clock advancing alone must not lose the rest of an in-flight launch',async()=>{
 const {sound,ctx,fx}=await setup();
 fx.elapsed=1.45;sound.tick(fx);
 const scheduled=ctx.sources.length;
 ctx.currentTime+=2.6;fx.elapsed+=.016;sound.tick(fx);
 const resumed=ctx.sources.slice(scheduled).filter(s=>s.offset>4.42&&s.offset<6.37);
 assert.equal(resumed.length,1);
 assert(resumed[0].len<1.95&&resumed[0].len>1);
});

test('an already sounded attack is not replayed when the scene clock catches up',async()=>{
 const {sound,fx,ctx,reports}=await setup();
 ctx.currentTime+=.39;fx.elapsed+=.016;sound.tick(fx);
 ctx.currentTime+=.08;fx.elapsed+=.08;sound.tick(fx);
 assert.equal(reports().filter(s=>!cancelled(s)).length,1);
});

test('a slow drift of the two clocks is corrected before it grows by half a second',async()=>{
 const {sound,ctx,fx}=await setup();
 fx.elapsed=1.45;sound.tick(fx);
 const scheduled=ctx.sources.length;
 for(let i=0;i<20;i++){ctx.currentTime+=.039;fx.elapsed+=.016;sound.tick(fx)}
 const resumed=ctx.sources.slice(scheduled).filter(s=>s.offset>4.42&&s.offset<6.37);
 assert(resumed.length>0&&resumed.length<5);
});

test('stop while decoding cannot schedule sound from a stale play promise',async()=>{
 const fx=new FX();fx.start(2529);fx.elapsed=3;
 const sound=new Reports('local',()=>false),ctx=audioClock();
 sound.ctx=ctx;sound.graph=Reports.graph(ctx);
 let decode;sound.data=async()=>new ArrayBuffer(1);
 ctx.decodeAudioData=()=>new Promise(resolve=>{decode=resolve});
 const loading=sound.play(fx);
 await Promise.resolve();
 sound.stop();decode({duration:15});await loading;
 assert.equal(ctx.sources.length,0);
 await sound.play(fx);
 assert(ctx.sources.length>0);
});

test('resume mid-burst restores a single tail at the scene position',async()=>{
 const {sound,ctx,fx,main,reports}=await setup();
 ctx.currentTime+=.39;fx.elapsed=main.at+.30;sound.tick(fx);
 sound.pause();ctx.currentTime+=8;sound.resume();sound.tick(fx);sound.tick(fx);
 const resumed=reports().filter(s=>s.when>=ctx.currentTime);
 assert.equal(resumed.length,1);
 assert(Math.abs(resumed[0].offset-main.offset-.30*main.pitch)<1e-6);
});

test('jitter and a long frame shared by both clocks preserve the queued attack',async()=>{
 const {sound,fx,ctx,arriving,reports}=await setup();
 for(const [a,b] of [[.026,.017],[.009,.017],[.21,.21]]){
  ctx.currentTime+=a;fx.elapsed+=b;sound.tick(fx);
 }
 assert(!cancelled(arriving));
 assert.equal(reports().length,1);
});

test('a failed audio node cannot interrupt the next animation frame',async()=>{
 const {sound,fx,ctx,arriving}=await setup();
 let failures=0;sound.problem=()=>failures++;
 const makeSource=ctx.createBufferSource;
 ctx.createBufferSource=()=>{throw Error('audio device interrupted')};
 fx.elapsed+=.85;ctx.currentTime+=.85;
 assert.doesNotThrow(()=>sound.tick(fx));
 assert(!sound.active&&fx.active&&arriving.until<=ctx.currentTime+.055);
 sound.tick(fx);assert.equal(failures,1);
 ctx.createBufferSource=makeSource;
 await sound.play(fx);
 assert(sound.active&&sound.voices.size>0,'retry should resume at current scene time');
 sound.stop();
});

test('activity resume survives unsupported or blocked Web Audio',async()=>{
 for(const resume of [undefined,()=>{throw Error('blocked')},async()=>{throw Error('blocked')}]){
  const {sound,fx,ctx}=await setup();
  let failures=0;sound.problem=()=>failures++;
  sound.pause();ctx.resume=resume;
  assert.doesNotThrow(()=>sound.resume());
  await Promise.resolve();
  assert(!sound.active&&fx.active);assert.equal(failures,1);
 }
});

test('late resume rejection cannot mute a newer launch',async()=>{
 const {sound,fx,ctx}=await setup();
 let reject;sound.pause();
 ctx.resume=()=>new Promise((_,fail)=>{reject=fail});
 sound.resume();sound.stop();
 ctx.resume=async()=>{};await sound.play(fx);
 reject(Error('denied on earlier attempt'));await Promise.resolve();
 assert(sound.active&&sound.voices.size>0);sound.stop();
});

test('an unavailable stop method disconnects the pending attack without throwing',async()=>{
 const {sound,arriving}=await setup();
 arriving.stop=()=>{throw Error('already stopped')};
 assert.doesNotThrow(()=>sound.stop());
 assert(!sound.active&&cancelled(arriving));
});
