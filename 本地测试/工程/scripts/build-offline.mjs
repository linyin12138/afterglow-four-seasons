import {scripts as order,compact} from './build-bundle.mjs';
﻿import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),dist=path.join(root,'dist');
const scripts=['boot-guard.js','app.js'];
const assets={};for(const [key,file] of [['background','dusk-ready.png'],['detail','dusk-detail-plane.webp'],['traveller','traveller-ready.png'],['visit','lap.webp'],['cat','cat-groom-ready.png'],['catActions','cat-actions-ready.png'],['partner','companion-ready.png'],['partnerFront','companion-front-ready.png'],['gemFront','gem-front-ready.png'],['gemRear','gem-rear-ready.png'],['gemSeated','gem-seated-ready.png'],['jjFront','jj-front-ready.png'],['jjRear','jj-rear-ready.png'],['mysteryRear','mystery-rear-ready.png'],['mysteryShadow','mystery-shadow-ready.png']])assets[key]='data:image/'+path.extname(file).slice(1)+';base64,'+fs.readFileSync(path.join(dist,'assets',file)).toString('base64');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),imports=scripts.map(s=>'<script src="'+s+'"></script>').join('');if(!html.includes(imports))throw Error('Update scripts list to match index.html');
const audioTypes={'.mp3':'audio/mpeg','.m4a':'audio/mp4','.aac':'audio/aac','.flac':'audio/flac','.wav':'audio/wav','.ogg':'audio/ogg'};
const trackBytes=new Map();
function includeTrack(key,src){
 if(!src)return;
 const file=path.resolve(dist,src);
 if(!file.startsWith(dist+path.sep))throw Error('Audio path must stay in dist');
 const bytes=fs.readFileSync(file);
 trackBytes.set(key,bytes);
 if(key==='lakeReports'||!process.argv.includes('--wallpaper'))assets[key]='data:'+(audioTypes[path.extname(file).toLowerCase()]||'application/octet-stream')+';base64,'+bytes.toString('base64');
}
includeTrack('music',html.match(/<audio\b[^>]*\bid="scene-music"[^>]*\bdata-src="([^"]*)"/)?.[1]);
const cardAudio=html.match(/<audio\b[^>]*\bid="scene-music"[^>]*>/)?.[0]||'';
for(const name of ['spring','summer','winter'])includeTrack(name+'Song',cardAudio.match(new RegExp('data-'+name+'="([^"]+)"'))?.[1]);
includeTrack('seasonMusic',html.match(/<button\b[^>]*\bid="season-auto"[^>]*\bdata-src="([^"]*)"/)?.[1]);
includeTrack('lakeReports',html.match(/<button\b[^>]*\bid="fireworks"[^>]*\bdata-sound="([^"]*)"/)?.[1]);
// The local standalone file embeds all trusted scripts; the hosted-only policy would block them.
const wallpaper=process.argv.includes('--wallpaper');
const target=wallpaper?path.join(root,'verification/waterlife/wallpaper-build/资源/余晖-动态壁纸.html'):path.join(root,'余晖-离线预览.html');
const archive=path.join(dist,'downloads','afterglow-wallpaper-x64.zip');
const inline=n=>{
 if(!wallpaper||n!=='app.js')return fs.readFileSync(path.join(dist,n),'utf8');
 return order.map(file=>{
  if(file==='local-debug.js')return fs.readFileSync(path.join(root,'scripts','wallpaper-events.js'),'utf8');
  let content=fs.readFileSync(path.join(dist,file),'utf8');
  if(file==='pixel-seat.js'){
   content=content.replace("||e.target.closest?.('#local-debug-panel')",'').replace(/const events=SceneEvents\.bind\(\{[^]*?\n\}\);/,'const events=SceneEvents.bind({models:{walk,fish,cat:feline,rest,couple,lyrics,butterflies}});');
  }
  return content;
 }).join('\n;\n');
};
let base=html.replaceAll('class="reload-link" href="./"','class="reload-link" href=""')
 .replace(/<link rel="preload"[^>]*>/g,'')
 .replace(/<meta id="runtime-script-policy"[^>]*>/,'');
if(wallpaper){
 base=base.replace('本地后台测试版 · 余晖 · 四季漫步','余晖 · 动态壁纸').replace('.desktop-float #local-debug-panel{display:none}','')
  .replace(/<p>完整解压后，[^]*?<\/small>/,'<p>请双击解压目录中的「启动余晖壁纸.exe」。双击任务栏通知区里的余晖图标可返回普通窗口。</p>')
  .replaceAll('显示一句歌词','歌词陪伴 · 关');
}else if(fs.existsSync(archive)){
 // Store each recording once in the standalone HTML. Archive members
 // are byte-for-byte copies. Reinsert those parts on download, leaving
 // the original ZIP directory, offsets and checksums intact.
 const zip=fs.readFileSync(archive),pieces=[],matches=[];
 for(const [key,data] of trackBytes){
  const index=data.length?zip.indexOf(data):-1;
  if(index>=0)matches.push({index,end:index+data.length,key});
 }
 let at=0;
 for(const {index,end,key} of matches.sort((a,b)=>a.index-b.index)){
  if(index<at)continue;
  pieces.push(zip.toString('base64',at,index),key);at=end;
 }
 pieces.push(zip.toString('base64',at));
 base=base.replace('</body>',()=>'<script id="wallpaper-archive" type="application/json">'+JSON.stringify(pieces)+'</script></body>');
}else{
 base=base.replace(/<a id="desktop-download"[^]*?<\/small>/,'<small>可使用本地文件夹内的「一键桌面模式.exe」。</small>');
}
const wallpaperScript=wallpaper?await compact(inline("app.js")):null;
const output=base.replace(imports,()=>'<script>window.PIXEL_ASSETS='+JSON.stringify(assets)+';</script>'+scripts.map(s=>'<script>'+(wallpaper&&s==='app.js'?wallpaperScript:inline(s))+'</script>').join(''));
if(wallpaper&&/local-debug|LocalDebug|测试后台|本地后台|data-debug=|afterglow-wallpaper-x64\.zip/.test(output))throw Error('The wallpaper must not contain controls for the manual edition or recursive downloads.');
fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,output);console.log('Built: '+target);
const deliveryRoot=path.resolve(root,'..');
if(!wallpaper&&fs.existsSync(path.join(deliveryRoot,'LOCAL_ONLY_DO_NOT_DEPLOY.json'))){
 const entry=path.join(deliveryRoot,'点我打开-余晖本地后台测试版.html');fs.writeFileSync(entry,output);console.log('Local manual entry: '+entry);
}


