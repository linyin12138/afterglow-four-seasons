const fs=require('node:fs'),path=require('node:path');
const sharp=require(process.env.SHARP_PACKAGE||'sharp');const root=path.resolve(__dirname,'..'),metrics={};
async function prepare(kind){const {data,info}=await sharp(path.join(root,'source-assets/crouch-'+kind+'.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true}),cells=[];
 for(let i=0;i<12;i++){const x0=Math.floor(i%4*info.width/4),x1=Math.floor((i%4+1)*info.width/4),y0=Math.floor(Math.floor(i/4)*info.height/3),y1=Math.floor((Math.floor(i/4)+1)*info.height/3),w=x1-x0,h=y1-y0,rgba=Buffer.alloc(w*h*4),seen=new Uint8Array(w*h);let largest=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=((y+y0)*info.width+x+x0)*4,b=(y*w+x)*4,r=data[a],g=data[a+1],v=data[a+2];const fringe=(r>135&&g<r*.49&&v<r*.61)||(r>160&&g>140&&v<100)||(g>100&&r<g*.85&&v<g*.6);rgba[b]=r;rgba[b+1]=g;rgba[b+2]=v;rgba[b+3]=data[a+3]>=180&&!fringe?255:0;}
  for(let p=0;p<w*h;p++){if(seen[p]||!rgba[p*4+3])continue;const q=[p];seen[p]=1;for(let k=0;k<q.length;k++){const a=q[k],xx=a%w,yy=Math.floor(a/w);for(let y=Math.max(0,yy-1);y<=Math.min(h-1,yy+1);y++)for(let x=Math.max(0,xx-1);x<=Math.min(w-1,xx+1);x++){const b=y*w+x;if(!seen[b]&&rgba[b*4+3]){seen[b]=1;q.push(b);}}}if(q.length>largest.length)largest=q;}
  if(largest.length<1000)throw Error('empty frame '+i);const keep=new Set(largest);for(let p=0;p<w*h;p++)if(!keep.has(p))rgba[p*4+3]=0;
  let left=w,right=0,top=h,bottom=0;for(const p of largest){const x=p%w,y=Math.floor(p/w);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}const feet=largest.filter(p=>Math.floor(p/w)>=bottom-5).map(p=>p%w),pivot=(Math.min(...feet)+Math.max(...feet))/2;
  cells.push({rgba,w,h,left,top,cw:right-left+1,ch:bottom-top+1,pivot});
 }
 const scale=112/([0,11].reduce((a,i)=>a+cells[i].ch,0)/2),layers=[],bounds=[];
 for(let i=0;i<12;i++){const c=cells[i],factor=(i===0||i===11)?112/c.ch:scale,w=Math.round(c.cw*factor),h=Math.round(c.ch*factor),x=Math.round(56+(c.left-c.pivot)*factor),y=152-h; if(x<0||y<2||x+w>112||y+h>158)throw Error('clipped sprite '+i);const input=await sharp(c.rgba,{raw:{width:c.w,height:c.h,channels:4}}).extract({left:c.left,top:c.top,width:c.cw,height:c.ch}).resize(w,h,{kernel:'nearest'}).png().toBuffer();layers.push({input,left:i%4*112+x,top:Math.floor(i/4)*160+y});bounds.push({i,x,y,w,h});}
 await sharp({create:{width:448,height:480,channels:4,background:'#00000000'}}).composite(layers).png({compressionLevel:9}).toFile(path.join(root,'dist/assets/crouch-'+kind+'-ready.png'));metrics[kind]=bounds.map(b=>b.h);console.log(JSON.stringify({kind,scale,bounds}));
}
(async()=>{for(const kind of ["single","double"])await prepare(kind);fs.writeFileSync(path.join(root,'dist/crouch-metrics.js'),"'use strict';\nconst CROUCH_METRICS="+JSON.stringify(metrics)+";\nif(typeof module!=='undefined')module.exports=CROUCH_METRICS;else window.CROUCH_METRICS=CROUCH_METRICS;\n");})().catch(e=>{console.error(e);process.exitCode=1;});
