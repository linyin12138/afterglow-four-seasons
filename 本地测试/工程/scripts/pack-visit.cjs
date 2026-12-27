'use strict';
// Build the sprite atlas offline. The drawings are complete poses, registered
// to the same ground line. No person or paw is reconstructed at playback.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  const page=await browser.newPage();
  const names=['seat','descent','settling','gather','hold','landing','pause','paws'];
  const data=names.map(f=>'data:image/png;base64,'+fs.readFileSync(path.join(root,'artrefs/visit',f+'.png')).toString('base64'));
  const atlas=await page.evaluate(async sources=>{
   const [seat,descent,...groups]=await Promise.all(sources.map(async url=>{const i=new Image();i.src=url;await i.decode();return i}));
   const surface=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
   const strip=surface(224*8,256*14),out=strip.getContext('2d');
   const cell=surface(224,256),g=cell.getContext('2d',{willReadFrequently:true});
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
   const contact=surface(224,256),k=contact.getContext('2d');
   k.imageSmoothingQuality='high';k.drawImage(seat,127,811,1000,430,52,193,120,51.6);
   const base=k.getImageData(0,0,224,256).data;
   // Use the approved crossed cuffs and slippers even for very wide sleeves.
   // Let the hand pass in front of the knee, not through the pants.
   function cuff(x){
    const u=Math.abs(x-112);
    // A shallow arc around the near shin leaves the cat's white chin and
    // paws above the cloth. Move onto the shared knee before its outline.
    const edge=Math.max(0,Math.min(1,(u-24)/22));
    return 221-23*edge*edge*(3-2*edge);
   }
   const samples=[];
   function finish(i){
    const pixels=g.getImageData(0,0,224,256),raw=pixels.data;
    let left=224,right=0,top=256,bottom=0;
    for(let y=0;y<256;y++)for(let x=0;x<224;x++){
     const j=4*(y*224+x);
     if(i>=14&&y>=194){
      // Feather the shared pant fabric only, tracing around fingertips, orange
      // fur and the bracing wrist that may sit on top of the thigh.
      const palm=i<=15?211:(i===16||i===72||i===76||i===83)?204:(i>=64&&i<72||i===77)?203:198;
      const u=Math.abs(x-112);
      const hand=palm-Math.max(0,u-44)*(i<=15?1.5:.45);
      const paw=(i===17&&x<112||i===77&&x>112)?219-2*Math.max(0,u-30):0;
      const edge=Math.max(cuff(x),hand,paw);
      const border=y>=221?1:Math.max(0,Math.min(1,(y-edge+2)/4));
      if(border>0){
       const k=raw[j+3]<100||base[j+3]<100?+(border>=.47):border;
       for(let n=0;n<4;n++)raw[j+n]+=k*(base[j+n]-raw[j+n]);
      }
     }
     if(raw[j+3]<100){raw[j]=raw[j+1]=raw[j+2]=raw[j+3]=0;continue;}
     left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
    }
    samples.push([i,left,top,right,bottom]);
    out.putImageData(pixels,i%8*224,Math.floor(i/8)*256);g.clearRect(0,0,224,256);
   }
   // Individual frame registration. The front of the slippers, not the edge
   // of the picture or the moving crown of the head, takes the weight.
   const down=[
    [190,4,316,224],[542,5,316,224],[904,6,316,223],[1262,5,316,222],
    [182,329,612,220],[540,329,612,216],[904,336,611,206],[1264,353,606,195],
    [182,629,850,182],[540,628,849,172],[900,630,849,163],[1257,630,850,152],
    [175,870,1085,150],[536,870,1085,146],[900,870,1085,141],[1260,870,1085,140]
   ];
   for(let i=0;i<16;i++){
    const [x,y,end,h]=down[i],s=h/(end-y),w=i<8?125:139;
    g.drawImage(descent,x-w,y-2,w*2,end-y+2,112-w*s,244-h-2*s,w*2*s,h+2*s);
    finish(i);
   }
   // Top and bottom in each source strip, followed by the four pelvis axes.
   const reg=[
    [[10,308,157,470,784,1097],[322,622,157,470,784,1097],[637,936,157,470,784,1097],[949,1248,157,470,784,1097]],
    [[7,308,157,470,784,1097],[321,621,157,470,784,1097],[635,934,157,470,784,1097],[948,1247,157,470,784,1097]],
    [[7,312,157,470,784,1097],[320,625,157,470,784,1097],[635,939,157,470,784,1097],[947,1252,157,470,784,1097]],
    [[8,306,157,470,784,1097],[320,619,157,470,784,1097],[636,933,157,470,784,1097],[949,1245,157,470,784,1097]],
    [[4,315,163,477,791,1105],[317,628,163,477,791,1105],[631,942,163,477,791,1105],[945,1254,163,477,791,1105]],
    [[7,306,157,470,784,1097],[321,619,157,470,784,1097],[635,933,157,470,784,1097],[948,1245,157,470,784,1097]],
   ];
   for(let a=0;a<groups.length;a++)for(let r=0;r<4;r++)for(let c=0;c<4;c++){
    const i=16+a*16+r*4+c,[top,end,...axes]=reg[a][r],x=axes[c];
    const h=133,s=h/(end-top);
    g.drawImage(groups[a],x-148,Math.max(top-2,0),296,end-top+2,112-148*s,102-2*s,296*s,h+2*s);
    finish(i);
   }
   return {bytes:strip.toDataURL().split(',')[1],samples};
  },data);
  assert.equal(atlas.samples.length,112);
  fs.writeFileSync(path.join(root,'dist/assets/visit-ready.png'),Buffer.from(atlas.bytes,'base64'));
  console.log(atlas.samples.map(row=>row.join(',')).join(' '));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
