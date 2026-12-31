import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url)),source=path.join(root,'dist'),output=path.join(root,'public-site'),site=path.join(output,'dist');
const archive='afterglow-wallpaper-x64.zip';
const hash=x=>createHash('sha256').update(x).digest('hex');
if(fs.existsSync(output)&&!fs.existsSync(path.join(output,'.generated-site')))throw Error('Refusing to overwrite a directory that is not generated');
fs.rmSync(output,{recursive:true,force:true});
fs.mkdirSync(path.join(site,'assets'),{recursive:true});fs.mkdirSync(path.join(site,'downloads'),{recursive:true});
fs.writeFileSync(path.join(output,'.generated-site'),'Generated files only\n');
fs.mkdirSync(path.join(output,'scripts'));
for(const name of ['build-bundle.mjs','build-offline.mjs','serve.mjs'])fs.copyFileSync(path.join(root,'scripts',name),path.join(output,'scripts',name));
for(const name of fs.readdirSync(source).filter(n=>n==='index.html'||n.endsWith('.js')&&!['app.js','local-debug.js'].includes(n)))fs.copyFileSync(path.join(source,name),path.join(site,name));
const tracks=[],zip=fs.readFileSync(path.join(source,'downloads',archive));
for(const name of fs.readdirSync(path.join(source,'assets'))){
 if(['dusk-detail.png','visit-ready.png','person-ready.png','rear-ready.png'].includes(name))continue;
 const bytes=fs.readFileSync(path.join(source,'assets',name));
 fs.writeFileSync(path.join(site,'assets',name),bytes);
 if(name!=='lake-fire.mp3'&&/\.(mp3|m4a)$/.test(name)){
   const index=zip.indexOf(bytes);if(index<0)throw Error('Rebuild the wallpaper package before release: '+name);
   tracks.push({index,end:index+bytes.length,name:'assets/'+name});
 }
}
if(tracks.length!==5)throw Error('Expected five audio tracks');
const fragments=[],layout=[];let at=0;
for(const t of tracks.sort((a,b)=>a.index-b.index)){
 if(t.index<at)throw Error('ZIP member overlap');
 fragments.push(zip.subarray(at,t.index));layout.push([t.index-at,t.name]);at=t.end;
}
fragments.push(zip.subarray(at));
const shell=Buffer.concat(fragments);
fs.writeFileSync(path.join(site,'downloads','wallpaper.zip'),shell);
const patch=(file,edit)=>{let s=fs.readFileSync(file,'utf8'),result=edit(s);if(s===result)throw Error('Template changed: '+file);fs.writeFileSync(file,result)};
patch(path.join(site,'index.html'),s=>s.replace('本地后台测试版 · ','').replace('.desktop-float #local-debug-panel{display:none}','').replaceAll('显示一句歌词','歌词陪伴 · 关').replace('href="downloads/'+archive+'"','href="#desktop-guide"'));
fs.writeFileSync(path.join(site,'ambient.js'),fs.readFileSync(path.join(root,'scripts/wallpaper-events.js'),'utf8').replace("buildEdition='wallpaper'","buildEdition='public'"));
patch(path.join(output,'scripts/build-bundle.mjs'),s=>s.replace('local-debug.js','ambient.js'));
patch(path.join(site,'pixel-seat.js'),s=>s.replace("||e.target.closest?.('#local-debug-panel')",'').replace(/const events=SceneEvents\.bind\(\{[^]*?\n\}\);/,'const events=SceneEvents.bind({models:{walk,fish,cat:feline,rest,couple,lyrics,butterflies}});'));
function downloadHandler(e){
  if(document.getElementById('wallpaper-archive')||download.protocol==='blob:')return;
  e.preventDefault();
  if(download.getAttribute('aria-busy')==='true')return;
  const original=note.textContent;
  download.setAttribute('aria-busy','true');note.textContent='正在准备壁纸包，请稍候…';
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),180000);
  const read=async url=>{
    const res=await fetch(url,{signal:controller.signal});
    if(!res.ok)throw Error('Download failed');
    return new Uint8Array(await res.arrayBuffer());
  };
  (async()=>{
    const layout=ZIP_LAYOUT;
    const [shell,...music]=await Promise.all([read('downloads/wallpaper.zip'),...layout.map(t=>read(t[1]))]);
    let i=0;const all=[];
    layout.forEach(([bytes],n)=>{all.push(shell.subarray(i,i+bytes),music[n]);i+=bytes});
    all.push(shell.subarray(i));
    const blob=new Blob(all,{type:'application/zip'});
    if(blob.size!==ZIP_SIZE)throw Error('Size mismatch');
    if(window.crypto?.subtle){
     const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
     if(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')!==ZIP_HASH)throw Error('Checksum mismatch');
    }
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.download=download.download;a.href=url;
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);note.textContent=original;
  })().catch(()=>{controller.abort();note.textContent='壁纸包暂未下载成功，请检查网络后再试。'}).finally(()=>{clearTimeout(timer);download.removeAttribute('aria-busy')});
}
const fn=downloadHandler.toString().replace('ZIP_LAYOUT',JSON.stringify(layout)).replace('ZIP_SIZE',zip.length).replace('ZIP_HASH',JSON.stringify(hash(zip)));
patch(path.join(site,'scene-tools.js'),s=>s.replace(" if(download&&!host)download.addEventListener('click',e=>{"," if(download&&!host)download.addEventListener('click',"+fn+");\n if(download&&!host)download.addEventListener('click',e=>{"));
const temp=path.join(site,'downloads',archive);
fs.writeFileSync(temp,zip);
try{
 const r=spawnSync(process.execPath,['scripts/build-offline.mjs'],{cwd:output,stdio:'inherit'});
 if(r.status!==0)throw Error('Build failed');
}finally{fs.unlinkSync(temp)}
for(const name of ['app.js','index.html','pixel-seat.js']){
 const code=fs.readFileSync(path.join(site,name),'utf8');
 if(/local-debug|LocalDebug|测试后台|本地后台|data-debug=|SceneEvents\.bind\(\{\s+models/.test(code))throw Error('Unexpected test hook in '+name);
}
let size=0;const files={};
for(const name of fs.readdirSync(site,{recursive:true}).sort()){
 const file=path.join(site,name);if(!fs.statSync(file).isFile())continue;
 const b=fs.readFileSync(file);size+=b.length;files[name.replaceAll('\\','/')]={bytes:b.length,sha256:hash(b)};
}
if(size>25_000_000)throw Error('Over 25 MB');
fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify({size,wallpaper:hash(zip),files},null,2));
console.log('Site',size,'bytes',Object.keys(files).length,'files, wallpaper supplement',shell.length,'bytes');
