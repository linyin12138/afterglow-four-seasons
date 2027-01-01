'use strict';
class CompanionState{constructor(){this.visible=false;this.ready=false;}toggle(){return this.visible=!this.visible;}}
class LyricCompanion{
 static lines=['不管能怎样 我能陪你到天亮','其实说分不开的也不见得  其实感情最怕……','已经十几年没下雪的上海突然飘雪 就在你说……','我并不在乎自己……  可我在乎今后你有谁陪。','其实我没你不能活，其实我给你的爱……'];
 static gemLines=['你真的懂 唯一的定理……','爱能克服远距离 多远都要……','缘分让我们相遇乱世以外……','阳光下的泡沫 是彩色的……'];
 static jjLines=['那些你很冒险的梦 我陪你去疯','有你爱我 永夜也是永昼……','地球毁灭了以后 我仍爱你爱……','缘分竟然默许你离去……','小酒窝长睫毛 是你最美的记号'];
 constructor(random=Math.random){
  this.random=random;this.source='xue';this.lines=LyricCompanion.lines;this.enabled=false;this.text='';
  this.last=-1;this.wait=this.remaining=0;this.history={};this.muted=new Set();this.guest=null;
 }
 setSource(value){
  const source=['gem','jj'].includes(value)?value:'xue';if(source===this.source)return;
  this.source=source;this.lines=source==='jj'?LyricCompanion.jjLines:source==='gem'?LyricCompanion.gemLines:LyricCompanion.lines;
  this.text='';this.last=this.history[source]??-1;this.remaining=0;this.wait=this.enabled?.5:0;
 }
 setEnabled(value){this.enabled=!!value;this.text='';this.remaining=0;this.wait=this.enabled?.5:0;}
 accompany(id){
  this.guest=['xue','gem','jj'].includes(id)?id:null;
  this.setEnabled(false);
  if(!this.guest)return;
  this.setSource(id);this.setEnabled(!this.muted.has(id));
  if(this.enabled)this.wait=2.4+this.random()*3.6;
 }
 toggle(source){
  const on=!this.enabled||this.source!==source;
  if(on)this.muted.delete(source);else this.muted.add(source);
  this.setSource(source);this.setEnabled(on);
 }
 next(source){
  this.setSource(source);this.muted.delete(source);this.setEnabled(true);
  this.text=this.pick();this.remaining=7.5;this.wait=0;
 }
 pick(){
  const n=this.lines.length-(this.last<0?0:1);
  let i=Math.min(n-1,Math.floor(this.random()*n));if(this.last>=0&&i>=this.last)i++;
  this.history[this.source]=this.last=i;return this.lines[i];
 }
 step(dt){
  if(!this.enabled||!Number.isFinite(dt)||dt<0)return;dt=Math.max(0,Math.min(.5,dt));
  if(this.text){
   this.remaining-=dt;
   if(this.remaining<=0){
    this.text='';this.remaining=0;
    // Independent quiet intervals. Occasionally leave an entire extra pause.
    this.wait=14+this.random()*16+(this.random()<.16?10+this.random()*11:0);
   }
   return;
  }
  this.wait-=dt;
  if(this.wait<=0){this.text=this.pick();this.remaining=6+this.random()*3;}
 }
}
class CoupleMoment{
 static colors=[['#633748','#e77c99','#ffd1d2'],['#26475c','#63acd0','#c7e5ef'],['#795326','#efc258','#fff0ae'],['#325843','#71be92','#c9ebbc'],['#7a4031','#ed9265','#ffdbad'],['#504059','#b395ca','#e9d3ed'],['#2c585b','#70bdb6','#c9ede0'],['#74583d','#dfb28b','#ffe8c0']];
 static sprites=new Map();
 static spriteGeneration=-1;
 static duskLighting(sprite){
  const g=sprite.image.getContext('2d'),pixels=g.getImageData(0,0,32,36),a=pixels.data;
  const source=new Uint8ClampedArray(a),warm=[194,117,77],ambient=[63,56,81];
  for(let y=0;y<36;y++)for(let x=0;x<32;x++){
   const i=(y*32+x)*4;if(!source[i+3])continue;
   const edge=x===0||x===31||y===0||y===35||!source[i-4+3]||!source[i+4+3]||!source[i-128+3]||!source[i+128+3];
   const nx=(x-16)/10,ny=(y-15)/13,sun=Math.max(0,Math.min(1,-.72*nx-.69*ny)),away=Math.max(0,.7*nx+.3*ny),volume=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
   // One lighting space: orange sunlight on the upper-left rim, cool sky
   // reflected on the far side, and a small warm lake bounce underneath.
   // Keep each material's hue and the reference heart's exact silhouette.
   const gain=.73+.16*volume+.12*sun-.08*away,rim=edge?.8*Math.pow(sun,1.4):.12*sun,bounce=Math.max(0,ny)*.045,grain=((x*13+y*7)%5-2)*.7;
   for(let c=0;c<3;c++){
    let value=source[i+c]*gain+ambient[c]*.08;
    if(edge)value=value*.68+ambient[c]*.32;
    value=value*(1-rim)+warm[c]*rim;
    a[i+c]=Math.max(0,Math.min(255,Math.round(value*(1-bounce)+warm[c]*bounce+grain)));
   }
  }
  g.putImageData(pixels,0,0);
  // Keep the paint before the sunset rim was baked. At night the same
  // surface can catch a flash on either side without a second, fixed sun.
  sprite.material=source;
  sprite.sunset=a;
  return sprite;
 }
 static balloonLight(show,x){
  if(!show?.dim)return null;
  const p=show.sampleLight(x);
  const band=rgb=>{
   const gain=1/(235+Math.max(...rgb));
   return rgb.map(value=>value*gain);
  };
  return {
   dim:show.dim,
   diffuse:[p.r,p.g,p.b].map(value=>value*p.level/255),
   left:band(p.left),right:band(p.right),up:band(p.up)
  };
 }
 static litRibbon(hex,light){
  if(!light)return hex;
  const rgb=parseInt(hex.slice(1),16);
  const channels=[rgb>>16,(rgb>>8)&255,rgb&255];
  for(let c=0;c<3;c++){
   const dye=channels[c];
   const glint=.78*light.up[c]+.22*Math.max(light.left[c],light.right[c]);
   const night=8+c*4+dye*(.26+.041*c+.235*light.diffuse[c])+(dye*.205+12)*glint;
   channels[c]=Math.round(dye+light.dim*(night-dye));
  }
  return 'rgb('+channels.join(',')+')';
 }
 static litBalloon(sprite,light){
  if(!light)return sprite.image;
  const {material,sunset}=sprite;
  if(!sprite.night){
   const image=document.createElement('canvas');
   image.width=32;image.height=36;
   if(typeof SceneSurface!=='undefined')SceneSurface.watch(image);
   const ctx=image.getContext('2d'),pixels=ctx.createImageData(32,36);
   const surface=[],centre=(14*32+16)*4;
   // Blend curvature with the local silhouette. This lets the lobes of
   // the heart turn independently of the round balloons and their knots.
   for(let y=0;y<36;y++)for(let x=0;x<32;x++){
    const i=(y*32+x)*4;
    if(!material[i+3])continue;
    pixels.data[i+3]=material[i+3];
    // The palest marks in both paintings are a reflection of the setting
    // sun. Recover the dye underneath so the glint can change sides.
    if(Math.min(material[i],material[i+1],material[i+2])>=170){
     for(let c=0;c<3;c++)material[i+c]=material[centre+c];
    }
    let nx=(x-16)/13,ny=(14-y)/16;
    for(let d=1;d<=4;d++){
     const left=x>=d&&material[i+3-4*d],right=x+d<32&&material[i+3+4*d];
     const top=y>=d&&material[i+3-128*d],bottom=y+d<36&&material[i+3+128*d];
     nx+=(left-right)*.00054;
     ny+=(bottom-top)*.00054;
    }
    const norm=Math.max(1,Math.hypot(nx,ny));
    const side=nx/norm,up=ny/norm;
    // A tight specular lobe on the curved rim catches the corresponding
    // patch of sky. Cache its projection, not the colour of the flash.
    surface.push({i,
     left:Math.max(0,-side)+.88*Math.max(0,.6*up-.8*side)**16,
     right:Math.max(0,side)+.88*Math.max(0,.6*up+.8*side)**16,
     up:Math.max(0,up)+.89*Math.max(0,up)**12,
     volume:1-Math.min(1,nx*nx+ny*ny)});
   }
   sprite.night={image,ctx,pixels,surface};
  }
  const {image,ctx,pixels,surface}=sprite.night;
  const {dim,diffuse,left,right,up}=light;
  for(const point of surface){
   for(let c=0;c<3;c++){
    const i=point.i+c,dye=material[i];
    const rim=point.left*left[c]+point.right*right[c]+point.up*up[c];
    const ambient=8+4*c+dye*(.16+.04*c+.092*point.volume);
    const reflected=(dye*.17+8)*diffuse[c]+(dye*.145+50-29*point.volume+16*rim)*rim;
    const night=ambient+reflected/Math.sqrt(1+(reflected/125)**2);
    pixels.data[i]=sunset[i]+dim*(night-sunset[i]);
   }
  }
  ctx.putImageData(pixels,0,0);
  return image;
 }
 static balloonSprite(b){
  const generation=typeof SceneSurface==='undefined'?0:SceneSurface.generation;
  if(generation!==this.spriteGeneration){this.sprites.clear();this.spriteGeneration=generation;}
  const key=b.heart?'heart':String(b.color);if(this.sprites.has(key))return this.sprites.get(key);
  const image=document.createElement('canvas');image.width=32;image.height=36;if(typeof SceneSurface!=='undefined')SceneSurface.watch(image);
  if(b.heart){const data=ReferenceHeartSprite,g=image.getContext('2d'),pixels=g.createImageData(32,36),alphabet='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';for(let y=0;y<36;y++)for(let x=0;x<32;x++){const color=data.palette[alphabet.indexOf(data.rows[y][x])];pixels.data.set(color,(y*32+x)*4);}g.putImageData(pixels,0,0);const sprite=this.duskLighting({image,knotX:data.knotX,knotY:data.knotY});this.sprites.set(key,sprite);return sprite;}
  const g=image.getContext('2d'),mask=new Uint8Array(32*36),color=this.colors[b.color];
  for(let py=0;py<33;py++)for(let px=0;px<32;px++){
   const y=py-15,x=px-16;let inside=(x/9.2)**2+((y+1)/12)**2<=1;
   if(inside)mask[py*32+px]=1;
  }
  const rgb=color[1].slice(1).match(/../g).map(v=>parseInt(v,16)),shadow='#'+rgb.map(v=>Math.round(v*.85).toString(16).padStart(2,'0')).join('');
  for(let y=0;y<34;y++)for(let x=0;x<32;x++)if(mask[y*32+x]){
   const edge=!mask[y*32+x-1]||!mask[y*32+x+1]||!mask[(y-1)*32+x]||!mask[(y+1)*32+x];
   g.fillStyle=edge?color[0]:x>24||y>24?shadow:color[1];g.fillRect(x,y,1,1);
   if(!edge&&((x>=10&&x<=12&&y>=7&&y<=10)||(x===9&&y>=12&&y<=14))){g.fillStyle=color[2];g.fillRect(x,y,1,1);}
  }
  const knotX=0,knotY=15;g.fillStyle=color[0];g.fillRect(15+knotX,12+knotY,3,3);
  const sprite=this.duskLighting({image,knotX,knotY});this.sprites.set(key,sprite);return sprite;
 }
 constructor(random=Math.random,windRandom=Math.random,flightRandom=Math.random){this.flightRandom=flightRandom;this.bursts=[];this.popEvents=0;this.random=random;this.windRandom=windRandom;this.windOffset=0;this.windVelocity=0;this.windTarget=0;this.windWait=4;this.time=0;this.embrace=0;this.embraceTarget=0;this.embraceStart=0;this.embraceTime=0;this.embracePhase='rest';this.togetherTime=0;this.spawnWait=this.spawnInterval();this.releaseWait=1;this.tethered=[];this.flying=[];this.renderEntries=[];this.tieAnchor=null;this.spawnEvents=0;this.releaseEvents=0;this.visible=0;this.hugMode='never';this.hugSelected=false;this.seatEpisode=false;this.lastPresent=false;}
 setHugMode(){this.hugMode='never';this.hugSelected=false;}
 spawnInterval(){return 35+this.random()*25;}
 step(dt,v){if(!Number.isFinite(dt)||dt<0)return;
  dt=Math.max(0,Math.min(.5,dt));this.time+=dt;
  this.windWait-=dt;if(this.windWait<=0){this.windTarget=(this.windRandom()*2-1)*(3+this.windRandom()*4);this.windWait=4+this.windRandom()*6;}
  for(let remaining=dt;remaining>0;){const h=Math.min(1/60,remaining);this.windVelocity+=((this.windTarget-this.windOffset)*1.6-this.windVelocity*1.25)*h;this.windOffset+=this.windVelocity*h;remaining-=h;}
  const appeared=!!v.present&&!this.lastPresent;this.lastPresent=!!v.present;
  this.embrace=0;this.hugSelected=false;this.embracePhase='rest';
  if(appeared&&this.random()<.35)this.spawnBalloons(v);
  this.visible+=(Number(v.present)-this.visible)*(1-Math.exp(-dt*3));
  for(const b of this.tethered)b.age+=dt;
  for(let i=this.bursts.length-1;i>=0;i--){const debris=this.bursts[i];debris.age+=dt;if(debris.age>1.68)this.bursts.splice(i,1);}
  for(let i=this.flying.length-1;i>=0;i--){
   const b=this.flying[i];b.flightAge+=dt;b.age+=dt;
   if(b.flightAge+1e-8>=b.popAt){this.burst(b);this.flying.splice(i,1);}
   else if(b.flightAge>35&&(this.liftAt(b)>=b.fadeTo||b.flightAge>=120))this.flying.splice(i,1);
  }
  if(!v.present){if(this.visible<.01){this.tethered.length=0;this.tieAnchor=null;}return;}
  if(this.tethered.length){
   this.releaseWait-=dt;if(this.releaseWait>1e-9)return;
   const release=this.random()<.0521;this.releaseWait+=1;
   if(release&&this.flying.length<8){const index=Math.min(this.tethered.length-1,Math.floor(this.random()*this.tethered.length)),b=this.tethered.splice(index,1)[0],p=this.sample(b),releaseSway=this.rope(b,p).sway;Object.assign(b,{startX:p.x,startY:p.y,sunX:v.sunX,flightAge:0,releaseAlpha:this.visible,releaseSway});this.launch(b);this.releaseEvents++;}
   return;
  }
 }
 launch(b){
  const rand=this.flightRandom;
  // Sample one continuous route per launch. No per-frame dice jitter, and
  // no extra draws from the 5.21% release clock.
  if(b.scatter===undefined){
   b.initialSpeed=.065+.16*rand();b.topSpeed=5.3+1.85*rand();b.accelTime=5.7+2.2*rand();
   // There is no common vanishing point for separate releases. Airflow
   // changes with height and is continuous at the tied position.
   const lane=rand()*2-1;
   b.heading=lane*(.48+.34*Math.abs(lane))-.075;
   b.cross=(rand()*2-1)*.33;b.eddy=35+45*rand();
  }
  b.driftPhase=rand()*Math.PI*2;b.breeze=.165+.182*rand();b.drift=4+rand()*7.8;
  b.recede=276+72*rand();b.spin=rand()*Math.PI*2;
  b.popAt=rand()<.02?14+rand()*29:Infinity;
  // Slow scattered balloons keep the same full colour as fast ones until
  // they are well beyond the lake. End a trip only after its last visible pixel.
  b.fadeFrom=Math.max(180,Math.min(205,b.startY-208));
  b.fadeTo=Math.min(b.startY+5,b.fadeFrom+142+rand()*31);
  this.flying.push(b);if(!this.tethered.length)this.tieAnchor=null;
 }
 burst(b){
  const p=this.sample(b),tail=this.rope(b,p),r=p.scale*b.size,rand=this.flightRandom;
  // A few pieces of rubber and the empty ribbon fall. Deliberately silent.
  const pieces=Array.from({length:8},(_,i)=>{const a=(i+rand()*.7)*Math.PI/4,s=8+rand()*9;return {vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.58+rand()*.62};});
  this.bursts.push({x:p.x,y:p.y,tailX:tail.x,tailY:tail.y,r,alpha:p.alpha,color:b.heart?'#df7981':CoupleMoment.colors[b.color][1],age:0,pieces});
  this.popEvents++;
 }
 drawPops(g,ox,oy,s,show){
  for(const e of this.bursts){
   const a=e.age,drop=a*a*28*e.r;
   const light=CoupleMoment.balloonLight(show,e.x);
   const dye=CoupleMoment.litRibbon(e.color,light),glint=CoupleMoment.litRibbon('#ffdac0',light);
   g.save();g.translate(ox+e.x*s,oy+e.y*s);g.scale(s,s);
   const spread=1-Math.exp(-a*8);
   for(let i=0;i<e.pieces.length;i++){
    const k=e.pieces[i],t=a/k.life;if(t>=1)continue;
    g.fillStyle=i%3?dye:glint;g.globalAlpha=e.alpha*(1-t*t)*.83;
    const px=Math.round(k.vx*spread*e.r+Math.sin(8*a+i)*a*3),py=Math.round(k.vy*spread*e.r+drop);
    const width=Math.max(1,Math.round((2.2+1.36*(i%2))*(1-t*.78)*e.r));
    g.fillRect(px,py,width,Math.max(1,width-1));
    if(a<.26)g.fillRect(px+Math.sign(k.vx)*width,py+Math.sign(k.vy),1,1);
   }
   g.globalAlpha=e.alpha*Math.max(0,1-a/1.6)*.72;g.lineWidth=.78;g.strokeStyle=CoupleMoment.litRibbon('#d8c2ae',light);
   g.fillStyle=dye;g.fillRect(3*Math.sin(a*4)-1,12*e.r+drop*1.7-1,2,1.8);
   g.beginPath();g.moveTo(3*Math.sin(a*4),12*e.r+drop*1.7);
   g.quadraticCurveTo(-6+a*5,(e.tailY-e.y)*.47+drop*1.4,e.tailX-e.x+Math.sin(a*4)*4,e.tailY-e.y+drop);g.stroke();
   g.restore();
  }
 }
 spawnBalloons(v){
  if(!v.present||this.tethered.length||this.flying.length)return false;
  const heartIndex=Math.min(7,Math.floor(this.random()*8)),positions=[[-8,-12],[6,-24],[-19,0],[20,-4],[-3,4],[12,12],[-12,19],[2,24]],sizes=[1,1.05,.94,1.03,1.02,.90,.86,.91];
  this.tieAnchor={x:v.bench+44,y:540*.928-31};
  for(let i=0;i<8;i++){const anchorY=540*.928-31,baseY=540*.928-86+positions[i][1],y=baseY-Math.max(0,42-(anchorY-baseY))*.75;this.tethered.push({x:v.bench+51+positions[i][0],y,anchorX:v.bench+44,anchorY,phase:i*2.1,age:0,color:i,heart:i===heartIndex,size:sizes[i],depth:i});}
  this.releaseWait=1;this.spawnEvents++;return true;
 }
 liftAt(b){
  const a=b.flightAge,tau=b.accelTime||7;
  return (b.initialSpeed??.12)*a+(b.topSpeed||5.8)*(a-tau*(1-Math.exp(-a/tau)));
 }
 sample(b){
  if(b.flightAge===undefined){const length=Math.hypot(b.x-b.anchorX,b.y-b.anchorY),dx=Math.max(-length*.87,Math.min(length*.87,b.x-b.anchorX+this.windOffset*(.82+.08*Math.sin(b.phase))+Math.sin(b.age*.65+b.phase)*.55));return {x:b.anchorX+dx,y:b.anchorY-Math.sqrt(Math.max(0,length*length-dx*dx))+Math.sin(b.age*.8+b.phase)*.2,scale:1,alpha:this.visible};}
  const a=b.flightAge,lift=this.liftAt(b);
  const scattered=b.scatter!==undefined,phase=b.driftPhase??b.phase,wake=1-Math.exp(-lift/18);
  const meander=Math.sin(a*(b.breeze||.32)+phase)*.72+Math.sin(a*.139+phase*2.1)*.56+.26*Math.sin(a*.623+phase);
  const drift=(meander*(b.drift||5)+this.windOffset*.63)*wake;
  const slope=scattered?b.scatter*.4:(b.heading??-.25);
  const horizontal=slope*lift+(b.cross||0)*(b.eddy||60)*Math.sin(lift/(b.eddy||60));
  const thermal= wake*(Math.sin(lift*.033+phase)*7+Math.cos(.017*lift+phase)*5);
  const x=b.startX+horizontal+drift+thermal;
  const drop=wake*(.2*Math.sin(a*1.31+phase)+.49*Math.sin(a*.71+phase));
  const opacity=Math.max(0,Math.min(1,((b.fadeTo??360)-lift)/((b.fadeTo??360)-(b.fadeFrom??190))));
  return {x,y:b.startY-lift+drop,scale:1/(1+lift/(b.recede||300)),
   alpha:opacity*opacity*(3-2*opacity)*(1-(1-b.releaseAlpha)*Math.exp(-a*3))};
 }
 cutByCat(sunX){
  const count=this.tethered.length;if(!count)return;
  const directions=Array.from({length:count},(_,i)=>count===1?0:i/(count-1)*2-1);for(let i=count-1;i>0;i--){const j=Math.min(i,Math.floor(this.random()*(i+1)));[directions[i],directions[j]]=[directions[j],directions[i]];}
  const ranks=Array.from({length:count},(_,i)=>i);for(let i=count-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[ranks[i],ranks[j]]=[ranks[j],ranks[i]];}
  for(let i=0;i<count;i++){const b=this.tethered[i],p=this.sample(b),releaseSway=this.rope(b,p).sway,spread=directions[i],rank=count>1?ranks[i]/(count-1):.5;Object.assign(b,{startX:p.x,startY:p.y,sunX,flightAge:0,releaseAlpha:this.visible,releaseSway,scatter:-.4+spread*2.5+(this.random()-.5)*.25,initialSpeed:.1+rank*1.8+this.random()*.5,topSpeed:3.5+rank*4.5,accelTime:3+this.random()*8});this.launch(b);}
  this.tethered.length=0;this.tieAnchor=null;this.spawnWait=this.spawnInterval();
 }
 rope(b,p=this.sample(b)){
  if(b.flightAge===undefined)return {x:b.anchorX,y:b.anchorY,sway:2+Math.abs(this.windVelocity)*.3};
  const relax=1-Math.exp(-b.flightAge*.9);
  const initialSway=b.releaseSway??2;return {x:p.x+(b.anchorX-b.startX)*p.scale*(1-relax)+Math.sin(this.time*.7+b.phase)*6*p.scale*relax,y:p.y+(b.anchorY-b.startY)*p.scale,sway:initialSway+(5-initialSway)*relax};
 }
 draw(g,{ox,oy,s},show){
  if(this.bursts.length)this.drawPops(g,ox,oy,s,show);
  if(!this.flying.length&&!this.tethered.length){this.renderEntries.length=0;return;}
  const balloons=[...this.flying,...this.tethered].sort((a,b)=>(a.depth??a.color)-(b.depth??b.color));
  for(let i=0;i<balloons.length;i++){
   const b=balloons[i],entry=this.renderEntries[i]||(this.renderEntries[i]={});
   entry.b=b;entry.p=this.sample(b);entry.grow=Math.min(1,b.age/2);
   entry.r=entry.p.scale*entry.grow*(b.size||1);
   entry.sprite=CoupleMoment.balloonSprite(b);
   entry.light=CoupleMoment.balloonLight(show,entry.p.x);
  }
  this.renderEntries.length=balloons.length;
  for(let pass=0;pass<2;pass++)for(const entry of this.renderEntries){
   const {b,p,grow,r,sprite}=entry;if(r<.01)continue;
   g.save();g.globalAlpha=Math.max(0,p.alpha)*grow;
   const point=(x,y,w=1,h=1)=>g.fillRect(Math.round(ox+x*s),Math.round(oy+y*s),Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s)));
   // A tied string ends at a fixed bench knot; a released string has a free,
   // downwind tail. Only the balloon knot is constrained after release.
   if(pass===0){const bx=p.x+sprite.knotX*r,by=p.y+sprite.knotY*r,tail=this.rope(b,p),tailX=tail.x,tailY=tail.y;
   g.fillStyle=CoupleMoment.litRibbon('#d2baa3',entry.light);let px=bx,py=by;
   for(let i=1;i<=24;i++){const u=i/24,nx=bx+(tailX-bx)*u+Math.sin(u*Math.PI)*(Math.sin(this.time*1.2-u*4+b.phase)*tail.sway*r+this.windOffset*.3*(1-u)),ny=by+(tailY-by)*u,steps=Math.max(1,Math.ceil(Math.hypot(nx-px,ny-py)*s));for(let j=0;j<=steps;j++)point(px+(nx-px)*j/steps,py+(ny-py)*j/steps);px=nx;py=ny;}g.restore();continue;}
   const image=CoupleMoment.litBalloon(sprite,entry.light);
   g.imageSmoothingEnabled=false;g.drawImage(image,Math.round(ox+(p.x-16*r)*s),Math.round(oy+(p.y-15*r)*s),Math.max(1,Math.round(32*r*s)),Math.max(1,Math.round(36*r*s)));g.restore();
  }
 }
 drawTie(g,{ox,oy,s}){
  if(!this.tieAnchor)return;const x=Math.round(ox+this.tieAnchor.x*s),y=Math.round(oy+this.tieAnchor.y*s),u=Math.max(1,Math.round(s));
  g.save();g.globalAlpha=this.visible;g.fillStyle='#493b3b';g.fillRect(x-u,y+u,u*3,u*2);g.fillStyle='#a68b78';g.fillRect(x,y-u,u,u*4);g.fillStyle='#d4b49a';g.fillRect(x-u,y,u*3,u);g.restore();
 }
}
if(typeof module!=='undefined')module.exports={CompanionState,LyricCompanion,CoupleMoment};else Object.assign(window,{CompanionState,LyricCompanion,CoupleMoment});
