'use strict';
// This one local 15 s bank contains seven pressure fronts (0–4.4 s), three
// launches with their complete burns (4.4–10.4), sparks (10.4), distant
// thunder (12.0) and the lapping shore (13.2).
// Both live playback and recording schedule the same scene-clock cues.
class LakeReports {
 static routes=new WeakMap();
 static travel(z,x,high=0){
  return 161*z*Math.hypot(1,(x-.5)*1.32,high)/343;
 }
 static direction(x){return Math.max(-.92,Math.min(.92,(x-.5)*1.91))}
 static plan(fx){
  const F=fx.constructor,queue=[],reports=[];
  const add=(type,emitted,x,z,high,offset,len,pitch,power)=>{
   const distance=LakeReports.travel(z,x,high);
   const pan=LakeReports.direction(x);
   const level=power/(.63+.37*(distance/.52)**1.67);
   const frequency=Math.min(15500,11000/(distance+.52)**2.99);
   const cue={type,emitted,at:emitted+distance,z,pan,offset,len,pitch,level,frequency};
   queue.push(cue);return cue;
  };
  for(const sh of fx.shots){
   const rand=F.random(sh.seed^17892),{r,z,x,at,type}=sh;
   const size=r/148,bank=x+sh.dx,high=(1-sh.y)*.76,stretch=sh.stretch??1;
   // The impulse and the sustained burn belong to one shell. Its sound
   // starts at the rack, glides overhead and ends just before the report.
   const airborne=sh.up+(sh.wait?0:LakeReports.travel(z,x,high))-LakeReports.travel(z,bank);
   const opening=sh===fx.shots[0];
   const plume=sh.solo?(opening?0:2):sh.wait?0:Math.floor(rand()*3);
   const rise=add('rise',sh.start,bank,z,0,4.42+plume*2,1.95,1.95/(airborne-.034),
    sh.solo||sh.wait?.321:(.073+.151*size)*(.84+.22*rand()));
   rise.panEnd=LakeReports.direction(x);
   const deep=type==='willow'||type==='brocade'||type==='crown';
   // Choose variations in arrival order. A distant shell can be overtaken
   // by a later launch on the near bank.
   const choices=sh.solo?[opening?0:1]:sh.last?[0]:sh.wait?[1]:deep?[1,2,3,6]:
    z>1.57?[3,6,2]:['stars','ring','bees'].includes(type)?[4,5,6,2]:[2,3,4,5,6];
   const pitch=sh.solo?(opening?.844:.939):sh.last?.79:sh.wait?.814:
    (deep?.89:1.02)*(.865+.268*rand())*(1.13-.171*size);
   const power=sh.solo||sh.last||sh.wait?1.013:(.19+.814*size)*(.89+.187*rand());
   const main=add('break',at,x,z,high,0,0,pitch,power);
   reports.push({main,choices,draw:rand(),accent:sh.solo||sh.last||sh.wait});
   // The distant bank answers from the far side of the stereo field. Its
   // extra path depends on the shell's position and begins after the flash.
   const side=(x<.5?1:-1)*(.36+.47*rand());
   const delay=.162+.071*z+.097*rand();
   const tail=add('return',at,x,z,high,12.02,1.16,(.43+.23*rand())/(.65+.49*size),.151*size);
   tail.pan=side;tail.at=main.at+delay;
   const carriers=sh.splits||F.stars(sh,true).filter(p=>p.branches);
   // Fine, falling sparks share the same position and travel time as the
   // luminous carrier. Only a few have a longer, drifting trail.
   const shower=(emitted,px,pz,h,weight,linger=false)=>{
    const q=add('embers',emitted,px,pz,h,11.28+.081*rand(),.58+.022*rand(),
     linger?.404+.094*rand():.56+.44*rand(),weight*size);
    q.panEnd=LakeReports.direction(px+(px-x)*.58+(rand()-.5)*.102);
   };
   if(carriers.length){
    const ordered=carriers.slice().sort((a,b)=>a.split+a.delay-b.split-b.delay);
    let id=Math.floor(rand()*7);
    for(let j=0;j<ordered.length;j++){
     const p=ordered[j],altitude=Math.max(.06,high-p.y*.187);
     const when=at+(p.delay+p.split)*stretch,px=x+p.x*.22,pz=z*(1-p.z*.116);
     id=(id+1+Math.floor(6*rand()))%7;
     const force=(.026+.132*rand()**1.77)*(sh.last?1-.46*(j/ordered.length)**1.7:1);
     add('stars',when,px,pz,altitude,10.42+.12*id,.107,
      (.81+1.03*rand())*(sh.last?.94:1),force*size);
     if(j%6===0||j===ordered.length-1)
      shower(when,px,pz,altitude,(.046+.057*rand())*(1-.39*j/ordered.length),deep||sh.solo);
    }
   }else if(['rain','plume','palm','bees'].includes(type)){
    shower(at+(.16+rand()*.23)*stretch,x,z,high,.061);
   }
   if(sh.solo||sh.last)shower(at+.48*stretch,x,z,high,.049,true);
  }
  const fronts=[[.02,1.06],[1.11,.73],[1.86,.56],[2.44,.50],[2.96,.47],[3.45,.43],[3.90,.48]];
  let previous=-1,prior=-1;
  reports.sort((a,b)=>a.main.at-b.main.at);
  for(const {main,choices,draw,accent} of reports){
   const fresh=choices.filter(i=>i!==previous&&i!==prior);
   const pool=fresh.length?fresh:choices;
   const id=pool[Math.floor(draw*pool.length)];
   [main.offset,main.len]=fronts[id];
   // Neighbouring blasts share air. Keep the strongest front clear, and
   // let overlapping smaller shells bloom into the rumble behind it.
   let mask=0;
   for(const {main:other} of reports){
    const dt=main.at-other.at;
    if(other===main||dt<-.23||dt>.42)continue;
    const proximity=1-Math.abs(dt)/(dt<0?.23:.42);
    const strength=Math.min(1,Math.max(0,other.level/main.level-.62));
    mask+=proximity*strength;
   }
   main.onset=accent?1:Math.max(.16,(.82+.18*draw)/(1+2.85*mask**1.24));
   main.frequency*=.35+.65*main.onset;
   prior=previous;previous=id;
  }
  for(const jet of fx.jets){
   for(let i=0;i<jet.n;i++){
    const u=i/(jet.n-1),x=.5+(u-.5)*.52;
    const t=jet.start+(jet.mode==='wave'?u*.61:Math.abs(u-.5)*.10);
    add('bank',t,x,jet.z,0,4.42+2*(i%3),1.06,1.3+.22*Math.sin(87*t+i),.066*jet.power);
   }
  }
  // Overlap two independently moving patches of quiet ripples. Their
  // distance, playback and fade use the same clock as the distant bursts.
  const wave=F.random(3158);
  for(const x of [.055,.945]){
   for(let t=x*.36;t<F.duration-3.08;){
    const pitch=.69+.29*wave();
    add('water',t,x,.73,0,13.22,1.76,pitch,.017+.011*wave());
    t+=1.29/pitch;
   }
  }
  // Keep a group of small cracks from triggering gain reduction on the
  // leading shell. Only neighbours of the same kind share headroom.
  queue.sort((a,b)=>a.at-b.at);
  for(let i=0;i<queue.length;i++){
   const q=queue[i],span=q.type==='rise'?.68:q.type==='break'?.28:q.type==='stars'?.072:.32;
   let overlap=0;
   for(let j=i-1;j>=0&&q.at-queue[j].at<span;j--){
    if(queue[j].type===q.type)overlap+=1-(q.at-queue[j].at)/span;
   }
   q.level/=Math.sqrt(1+.67*overlap);
  }
  // The held shell has two deliberate rests. Shorten direct voices before
  // each rest and mark any that could still excite the 1.46 s reflections.
  const rests=fx.shots.filter(s=>s.wait>0).flatMap(s=>[
   [F.quiet??s.start-4,s.start],[s.start+s.up,s.at]
  ]);
  return queue.filter(q=>{
   if(q.type==='water')return true;
   for(const [from,until] of rests){
    if(q.at>=until)continue;
    const remaining=from-q.at-.028;
    if(remaining<.045)return false;
    q.len=Math.min(q.len,remaining*q.pitch);
    if(q.at+q.len/q.pitch>from-1.56)q.rest=[from,until];
    break;
   }
   return true;
  });
 }
 static level(music){return music?.112:.96}
 static shore(ctx,bus,target){
  // Sparse reflections from the two banks, then diffuse scattering by
  // the far shoreline. No recirculating feedback or independent timer.
  const sr=ctx.sampleRate;
  const ir=ctx.createBuffer(2,Math.round(sr*1.46),sr);
  let seed=61409;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  for(let c=0;c<2;c++){
   const ch=ir.getChannelData(c);
   const arrivals=c?[[.031,.158],[.128,.138],[.313,.106]]:[[.018,.124],[.181,.149],[.398,.102]];
   for(const [t,gain] of arrivals)ch[Math.round(t*sr)]=gain;
   for(let i=0;i<4300;i++){
    const t=.046+1.39*rnd();
    ch[Math.floor(t*sr)]+=(rnd()-.5)*.061*Math.exp(-2.71*t);
   }
  }
  const send=ctx.createGain(),filter=ctx.createBiquadFilter(),field=ctx.createConvolver();
  send.channelCount=1;send.channelCountMode='explicit';
  filter.type='lowpass';filter.frequency.value=2530;filter.Q.value=-3;
  field.normalize=false;field.buffer=ir;
  bus.connect(send);send.connect(filter);filter.connect(field);field.connect(target);
 }
 static inlet(ctx,limiter){
  const bus=ctx.createGain(),gate=ctx.createGain(),effects=ctx.createGain(),rumble=ctx.createBiquadFilter();
  rumble.type='highpass';rumble.frequency.value=29;rumble.Q.value=-3;
  bus.connect(rumble);LakeReports.shore(ctx,bus,rumble);
  rumble.connect(effects);effects.connect(gate);gate.connect(limiter);
  LakeReports.routes.set(bus,{water:gate,volume:effects.gain});
  return {bus,gate};
 }
 static graph(ctx){
  const volume=ctx.createGain(),limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-8.1;limiter.knee.value=6;limiter.ratio.value=4;
  limiter.attack.value=.001;limiter.release.value=.185;
  // Leave ordinary transients linear. Only the last few dB of a crowded
  // volley reach the soft ceiling before the user/music volume control.
  const guard=ctx.createWaveShaper(),curve=new Float32Array(2049);
  for(let i=0;i<curve.length;i++){
   const x=(i-1024)/1024,a=Math.abs(x);
   curve[i]=a<.66?x:Math.sign(x)*(.66+.237*Math.tanh((a-.66)/.237));
  }
  guard.curve=curve;
  limiter.connect(guard);guard.connect(volume);volume.connect(ctx.destination);
  volume.gain.value=0;
  return {...LakeReports.inlet(ctx,limiter),volume,limiter};
 }
 // During a pause the scene clock stops but all scheduled Web Audio
 // sources are released. Seek to a surviving clip's actual buffer position
 // on return, including its moving pan, without replaying the attack.
 static remainder(cue,t){
  const age=t-cue.at,skip=age*cue.pitch,len=cue.len-skip;
  if(len/cue.pitch<.074)return null;
  const pan=cue.pan+(cue.panEnd===undefined?0:(cue.panEnd-cue.pan)*skip/cue.len);
  return {...cue,at:t,age,pan,offset:cue.offset+skip,len};
 }
 static voice(ctx,bus,buffer,cue,time){
  const route=LakeReports.routes.get(bus);
  if(route&&cue.type==='water')bus=route.water;
  if(route&&cue.rest&&route.rest!==cue.rest[0]){
   const [from,until]=cue.rest,origin=time-cue.at;
   // Fade the wet and dry paths together. The water bypasses this gate.
   route.volume.setValueAtTime(1,Math.max(time,origin+from-.16));
   route.volume.linearRampToValueAtTime(0,origin+from-.012);
   route.volume.setValueAtTime(1,origin+until);
   route.rest=from;
  }
  const s=ctx.createBufferSource(),g=ctx.createGain(),lp=ctx.createBiquadFilter();
  const boom=cue.type==='break',lift=cue.type==='rise',tail=cue.type==='return',embers=cue.type==='embers';
  const duration=cue.len/cue.pitch,end=time+duration,age=cue.age||0;
  lp.type='lowpass';lp.Q.value=-3;
  const air=tail?690:boom?cue.frequency:lift?Math.min(9070,cue.frequency):
   cue.type==='water'?3850:embers?cue.frequency*.60:cue.frequency*.85;
  const fade=boom?.73:(duration+age)*.88;
  const damp=boom?.273:lift?.51:embers?.33:1;
  lp.frequency.setValueAtTime(air*damp**Math.min(1,age/fade),time);
  if(damp<1&&fade>age)lp.frequency.exponentialRampToValueAtTime(air*damp,time+fade-age);
  s.buffer=buffer;s.playbackRate.value=cue.pitch;
  const env=g.gain;
  const attack=age?.009:tail?.04:embers?duration*.20:boom?.001+Math.max(0,cue.z-1.16)*.038:.001;
  const boost=lift?.78*Math.max(0,Math.min(1,(age+attack-.079)/.161)):0;
  const onset=boom&&!age?(cue.onset??1):1;
  env.setValueAtTime(0,time);env.linearRampToValueAtTime(cue.level*(1+boost)*onset,time+attack);
  if(onset<1)env.linearRampToValueAtTime(cue.level,time+.052+.103*(1-onset));
  if(lift&&age+attack<.24){
   if(age+attack<.079)env.setValueAtTime(cue.level,time+.079-age);
   env.linearRampToValueAtTime(cue.level*1.78,time+.24-age);
  }
  env.setValueAtTime(cue.level*(lift?1.78:1),end-(embers?duration*.59:Math.min(lift?.25:.096,duration*.33)));
  env.linearRampToValueAtTime(0,end);
  let pan=null;
  s.connect(lp);lp.connect(g);
  if(ctx.createStereoPanner){
   pan=ctx.createStereoPanner();pan.pan.setValueAtTime(cue.pan,time);
   if(cue.panEnd!==undefined)pan.pan.linearRampToValueAtTime(cue.panEnd,end);
   g.connect(pan);pan.connect(bus);
  }else g.connect(bus);
  s.start(time,cue.offset,cue.len);
  return {s,start:time,drop:()=>{s.disconnect();lp.disconnect();g.disconnect();pan?.disconnect()}};
 }
 constructor(src,music,problem){
  this.src=src;this.music=music;this.problem=problem;
  this.active=false;this.enabled=true;this.voices=new Set();this.next=0;
  this.events=[];this.ducked=null;this.generation=0;this.loading=null;this.lastTime=0;
 }
 async data(){
  // A local build stores the same compact bank once, ready for offline use.
  if(this.src.startsWith('data:')){
   const s=atob(this.src.slice(this.src.indexOf(',')+1)),bytes=new Uint8Array(s.length);
   for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
   return bytes.buffer;
  }
  const response=await fetch(this.src);
  if(!response.ok)throw Error('Sound unavailable');
  return response.arrayBuffer();
 }
 setMix(){
  if(!this.ctx||!this.active||this.paused)return;
  const music=!!this.music();
  if(this.ducked===music)return;
  this.ducked=music;
  const at=this.ctx.currentTime;
  // Never unmute the previous convolver's tail on a quick restart.
  // Retire only its inputs. Keep the warmed-up limiter and master volume.
  if(this.graph.drainingUntil>at){
   const old=this.graph.gate;
   old.gain.setTargetAtTime(0,at,.012);
   Object.assign(this.graph,LakeReports.inlet(this.ctx,this.graph.limiter),{drainingUntil:0});
   setTimeout(()=>old.disconnect(),120);
  }
  const vol=this.graph.volume.gain;
  vol.cancelScheduledValues(at);vol.setTargetAtTime(LakeReports.level(music),at,music?.018:.155);
 }
 async play(show){
  this.show=show;
  if(!this.enabled)return;
  if(this.active)this.cut();
  const stamp=++this.generation;
  clearTimeout(this.closeTimer);this.paused=false;this.active=true;
  try{
   if(!this.ctx){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context||!this.src)throw Error('No sound');
    this.ctx=new Context({latencyHint:'interactive'});
   }
   if(!this.graph)this.graph=LakeReports.graph(this.ctx);
   const ctx=this.ctx;
   // Resume synchronously during the original user gesture. Loading is
   // independent of the visual scene, including when a file is unavailable.
   const resume=ctx.resume();
   if(!this.buffer&&!this.loading){
    this.loading=this.data().then(bytes=>ctx.decodeAudioData(bytes)).then(buf=>{
     if(buf.duration<14.92)throw Error('incomplete sound');
     return this.buffer=buf;
    }).finally(()=>{this.loading=null});
   }
   if(this.program!==show.shots){
    this.program=show.shots;this.events=LakeReports.plan(show);this.next=0;
   }
   this.lastTime=show.elapsed;this.ducked=null;this.seek=true;this.setMix();
   await Promise.all([resume,this.loading]);
   if(this.active&&stamp===this.generation)this.tick(show);
  }catch{this.unavailable(stamp)}
 }
 unavailable(stamp){
  if(stamp!==this.generation||!this.active)return;
  this.stop();this.problem?.();
 }
 tick(show){
  if(!this.active||this.paused||!this.ctx)return;
  // Some WebViews expose an AudioContext but can deny a source later.
  // A lost audio device must never abort the caller's animation frame.
  try{this.schedule(show)}catch{this.unavailable(this.generation)}
 }
 schedule(show){
  if(!show.active||show.stopping){this.stop();return}
  this.setMix();
  const t=show.elapsed;
  if(!this.buffer||this.ctx.state!=='running')return;
  // A tab can advance the device clock while scene time is clamped,
  // or suspend audio alone. Compare their offset, not the frame length.
  const now=this.ctx.currentTime,origin=now-t,lookahead=.112;
  let heard=0;
  if(!this.seek&&(t<this.lastTime-.01||Math.abs(origin-this.origin)>lookahead)){
   // If audio ran ahead, some attacks in the old lookahead already
   // sounded. Only requeue those that have not started on the device.
   if(t>=this.lastTime&&origin>this.origin){
    heard=this.next;
    for(const v of this.voices)if(v.start>=now)heard=Math.min(heard,v.index);
   }
   this.cut();this.seek=true;this.setMix();
  }
  const seek=this.seek;
  if(seek){this.next=0;this.origin=origin}
  this.seek=false;this.lastTime=t;
  while(this.next<this.events.length){
   const original=this.events[this.next],advance=original.at-t;
   if(advance>lookahead)break;
   this.next++;
   if(this.next<=heard&&advance>=0)continue;
   const cue=advance<(seek||original.rest?0:-.115)?LakeReports.remainder(original,t):original;
   if(!cue)continue;
   const voice=LakeReports.voice(this.ctx,this.graph.bus,this.buffer,cue,now+Math.max(.001,advance));
   voice.index=this.next-1;this.voices.add(voice);
   voice.s.onended=()=>{voice.drop();this.voices.delete(voice)};
  }
 }
 cut(){
  if(!this.ctx||!this.graph)return;
  const ctx=this.ctx,vol=this.graph.volume.gain,at=ctx.currentTime;
  vol.cancelScheduledValues(at);vol.setTargetAtTime(0,at,.012);
  // Rest automation uses the device clock. Discard it when the scene
  // stops advancing, including long pauses that will reuse this inlet.
  const route=LakeReports.routes.get(this.graph.bus);
  if(route?.rest!=null){
   route.volume.cancelScheduledValues(at);
   route.volume.setValueAtTime(1,at+.16);
   route.rest=null;
  }
  if(this.voices.size)this.graph.drainingUntil=at+1.6;
  // The 112 ms lookahead includes attacks that must never reach the
  // listener after a cut. Only already sounding clips need a release.
  for(const v of this.voices){
   try{v.s.stop(v.start>=at?at:at+.054)}catch{try{v.drop()}catch{}}
  }
  this.voices.clear();this.ducked=null;
 }
 pause(){
  if(!this.active||this.paused)return;
  this.paused=true;this.cut();
 }
 resume(){
  if(!this.active||!this.paused||!this.ctx)return;
  const stamp=this.generation;
  try{
   this.paused=false;this.seek=true;this.setMix();
   Promise.resolve(this.ctx.resume()).catch(()=>this.unavailable(stamp));
  }catch{this.unavailable(stamp)}
 }
 stop(){
  this.active=false;this.paused=false;this.generation++;this.cut();
  // Suspending the one context releases the audio device between shows.
  clearTimeout(this.closeTimer);
  if(this.ctx)this.closeTimer=setTimeout(()=>{
   if(!this.active&&this.ctx.state==='running'){
    try{Promise.resolve(this.ctx.suspend?.()).catch(()=>{})}catch{}
   }
  },550);
 }
}
if(typeof module!=='undefined')module.exports=LakeReports;else window.LakeReports=LakeReports;


