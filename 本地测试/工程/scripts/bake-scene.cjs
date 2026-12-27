'use strict';
// Run only when the painting or the source sheets change. GPU-independent
// PNGs, same nearest texel and canvas rounding as the original renderer.
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),fs=require('node:fs'),path=require('node:path');
const sharp=require('sharp');
// A rebuild leaves the original PNG source masters untouched.
const dir=path.join(__dirname,'../dist/assets'),source=name=>'data:image/png;base64,'+fs.readFileSync(path.join(dir,name+'.png')).toString('base64');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
 const p=await browser.newPage();
 const pictures=await p.evaluate(async files=>{
   const [base,master,front,back]=await Promise.all(files.map(async src=>{const img=new Image();img.src=src;await img.decode();return img}));
   const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
   const bg=canvas(960,540);bg.getContext('2d').drawImage(base,0,0);
   const W=1920,H=1080,plane=document.createElement('canvas');plane.width=W;plane.height=H;
   const ctx=plane.getContext('2d',{willReadFrequently:true});
   ctx.imageSmoothingEnabled=false;ctx.drawImage(master,0,0,W,H);
   const fine=ctx.getImageData(0,0,W,H),out=fine.data;
   const coarse=bg.getContext('2d').getImageData(0,0,960,540).data;
   // A neutral shadow or warm glint modifies luminance without replacing
   // seasonal pigments. Mask the repaired distant trees so they stay repaired.
   for(let y=0;y<H;y++){
    const row=(y>>1)*960,weight=y<598?.77:y<690?.64:y<946?.53:.34;
    for(let x=0;x<W;x++){
     const a=(row+(x>>1))*4,i=(y*W+x)*4;
     const lum=.25*coarse[a]+.55*coarse[a+1]+.2*coarse[a+2];
     let change=(out[i]*.25+out[i+1]*.55+out[i+2]*.2-lum)*weight;
     if(x>944&&x<1100&&y>608&&y<672){
      const mask=Math.min(1,(x-944)/42,(1100-x)/52,(y-608)/12,(672-y)/17);
      change*=1-mask;
     }
     const j=y*.5,wx=x*.5;
     // Avoid restoring the source horizon on top of the new irregular bank.
     if(j>334&&j<351)change*=Math.min(1,Math.max(0,(Math.abs(j-341.5)-2)*.18));
     if(j>345&&j<455){
      const dist=Math.min(Math.abs(wx-710)/28,Math.abs(wx-111)/13);
      if(dist<1)change*=.15+.85*dist*dist;
     }
     const light=change>0;
     out[i]=light?255:16;out[i+1]=light?247:13;out[i+2]=light?233:28;
     out[i+3]=Math.min(190,Math.abs(change)*255/Math.max(34,light?246-lum:lum-16));
    }

   }

   const ink=new Set();for(let i=0;i<out.length;i+=4)ink.add(out[i+3]?(out[i]===255?1:-1)*out[i+3]:0);
   ctx.putImageData(fine,0,0);
   const poses=canvas(896,512),g=poses.getContext('2d',{willReadFrequently:true});
   // Preserve the two textile samples at their source offsets for RestCloth.makeCreases.
   const tiles=[[back,0],[front,13],[back,2],[back,3],[front,14],[front,15]];
   const rgba=canvas(224,256),q=rgba.getContext('2d',{willReadFrequently:true});
   for(let i=0;i<tiles.length;i++){
    const [sheet,id]=tiles[i],x=(i%4)*224,y=(i>>2)*256;
    g.drawImage(sheet,(id%4)*224,(id>>2)*256,224,256,x,y,224,256);
    q.clearRect(0,0,224,256);q.drawImage(sheet,-(id%4)*224,-(id>>2)*256);
    const a=q.getImageData(0,0,224,256).data,b=g.getImageData(x,y,224,256).data;
    if(!a.every((v,n)=>v===b[n]))throw Error('sprite texel mismatch '+i);
   }
   const png=c=>c.toDataURL().split(',')[1];
   return {count:ink.size,light:png(plane),player:png(poses)};
 },['dusk-ready','dusk-detail','person-ready','rear-ready'].map(source));
 console.log('Signed alpha values',pictures.count);
 for(const [key,name,format] of [['light','dusk-detail-plane','webp'],['player','traveller-ready','png'],['visit','lap','webp']]){
  const data=key==='visit'?fs.readFileSync(path.join(dir,'visit-ready.png')):Buffer.from(pictures[key],'base64');
  const result=await (format==='png'?sharp(data).png({compressionLevel:9}):sharp(data).webp({lossless:true,effort:5})).toBuffer();
  const decode=bytes=>sharp(bytes).ensureAlpha().raw().toBuffer();
  const [a,b]=await Promise.all([decode(data),decode(result)]);
  if(a.length!==b.length)throw Error('dimension mismatch');
  for(let i=0;i<a.length;i+=4){
   if(a[i+3]!==b[i+3]||a[i+3]&&(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]))throw Error(name+' changed pixel '+i);
  }
  console.log(name,result.length,'all visible texels matched');
  fs.writeFileSync(path.join(dir,name+'.'+format),result);
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
