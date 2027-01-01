'use strict';
// WebKit exposes prefixed element, exit and change events as a set.
// Embedded browsers can deny even reading the native fullscreen API.
function sceneFullscreenElement(){
 try{return document.fullscreenElement||document.webkitFullscreenElement||null}catch{return null}
}
function sceneRequestMethod(){
 try{return document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen}catch{return null}
}
async function leaveSceneFullscreen(){
 const fn=document.exitFullscreen||document.webkitExitFullscreen;
 if(sceneFullscreenElement()&&fn)await fn.call(document);
}
// Keep the control column fixed to the trigger, including the rotated phone stage.
function bindSceneTools({canvas,clearMoveInput,floating,resize,loaded}){
 const q=id=>document.getElementById(id),more=q('more-tools'),drawer=q('tool-drawer'),ui=q('ui'),display=q('floating-view');
 function expand(open,focus=false){
  drawer.hidden=!open;
  more.setAttribute('aria-expanded',String(open));
  ui.classList.toggle('tools-expanded',open);
  if(focus)(open?q('play'):more).focus({preventScroll:true});
 }
 more.addEventListener('click',()=>expand(drawer.hidden));
 more.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();expand(true,true);}});
 drawer.addEventListener('click',e=>{if(e.target.closest('button'))expand(false,drawer.contains(document.activeElement));});
 drawer.addEventListener('keydown',e=>{
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  const controls=[...drawer.querySelectorAll('button')].filter(b=>!b.disabled&&b.offsetWidth);
  const next=e.key==='Home'?0:e.key==='End'?controls.length-1:controls.indexOf(document.activeElement)+(e.key==='ArrowUp'?-1:1);
  e.preventDefault();(controls[next]||more).focus({preventScroll:true});
 });
 const out=e=>{if(!drawer.hidden&&!more.parentElement.contains(e.target))expand(false);};
 document.addEventListener('pointerdown',out,true);
 document.addEventListener('focusin',out);
 window.addEventListener('blur',()=>expand(false));
 window.addEventListener('keydown',e=>{
  if(drawer.hidden)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();expand(false,true);}
  if(['ArrowLeft','ArrowRight'].includes(e.key)&&drawer.contains(e.target))e.stopImmediatePropagation();
 },true);
 const host=window.afterglowDesktop===true&&window.chrome?.webview,desktop=q('desktop-mode'),guide=q('desktop-guide');
 const download=q('desktop-download'),note=q('desktop-note');
 if(host){if(download)download.hidden=true;if(note)note.hidden=true;}
 if(download&&!host)download.addEventListener('click',function downloadHandler(e){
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
    const layout=[[3644256,"assets/scene-song.m4a"],[60,"assets/scene-spring.m4a"],[60,"assets/scene-summer.m4a"],[60,"assets/scene-winter.m4a"],[62,"assets/season-journey.mp3"]];
    const [shell,...music]=await Promise.all([read('downloads/wallpaper.zip'),...layout.map(t=>read(t[1]))]);
    let i=0;const all=[];
    layout.forEach(([bytes],n)=>{all.push(shell.subarray(i,i+bytes),music[n]);i+=bytes});
    all.push(shell.subarray(i));
    const blob=new Blob(all,{type:'application/zip'});
    if(blob.size!==17811028)throw Error('Size mismatch');
    if(window.crypto?.subtle){
     const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
     if(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')!=="009e9cb1e97d83dfc2563a80b8080e5e09af52da76ad02b8962650ce34601175")throw Error('Checksum mismatch');
    }
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.download=download.download;a.href=url;
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);note.textContent=original;
  })().catch(()=>{controller.abort();note.textContent='壁纸包暂未下载成功，请检查网络后再试。'}).finally(()=>{clearTimeout(timer);download.removeAttribute('aria-busy')});
});
 if(download&&!host)download.addEventListener('click',e=>{
  const packed=q('wallpaper-archive');
  if(!packed)return;
  // The standalone edition works even offline. Decode the optional archive
  // only after a real click, and release it after the download is handed off.
  if(download.protocol==='blob:')return;
  try{
   const chunks=JSON.parse(packed.textContent),parts=[];
   for(let n=0;n<chunks.length;n++){
    const text=n%2?window.PIXEL_ASSETS[chunks[n]]:chunks[n];
    const start=n%2?text.indexOf(',')+1:0;
    for(let i=start;i<text.length;i+=65536){
     const slice=text.slice(i,i+65536);
     if(Uint8Array.fromBase64){parts.push(Uint8Array.fromBase64(slice));continue;}
     const bytes=atob(slice),part=new Uint8Array(bytes.length);
     for(let j=0;j<part.length;j++)part[j]=bytes.charCodeAt(j);
     parts.push(part);
    }
   }
   const previous=download.getAttribute('href'),link=URL.createObjectURL(new Blob(parts,{type:'application/zip'}));
   download.href=link;setTimeout(()=>{if(download.href===link)download.href=previous;URL.revokeObjectURL(link);},30000);
  }catch{e.preventDefault();note.textContent='未能读取壁纸包，请重新打开本地文件后再试。';}
 });
 desktop.onclick=async()=>{
  if(!loaded())return;
  if(!host){clearMoveInput();guide.showModal();return;}
  if(sceneFullscreenElement())await leaveSceneFullscreen().catch(()=>{});
  host.postMessage('desktop');
 };
 if(!host){
  display.dataset.restingLabel=display.title='纯画面悬浮 · 按住 Shift 点击可互动';
  display.setAttribute('aria-label',display.title);
  display.onclick=e=>{if(loaded())floating.toggle(e.shiftKey);};
  return;
 }
 // Native mode changes keep the viewport and the audio in one document.
 const post=command=>host.postMessage(command);
 let active=false;
 display.title='无边框置顶展示';display.setAttribute('aria-label',display.title);
 display.onclick=async()=>{
  if(!loaded())return;
  if(sceneFullscreenElement())await leaveSceneFullscreen().catch(()=>{});
  post('float');
 };
 const back=q('window-return'),close=q('window-close');
 back.onclick=()=>post('restore');close.onclick=()=>post('close');
 host.addEventListener('message',e=>{
  if(e.data==='desktop-unavailable'){guide.querySelector('p').textContent='这台电脑暂时无法连接桌面图层，已保留普通窗口。可以选择无边框悬浮展示。';guide.showModal();return;}
  if(!['floating','standard','desktop'].includes(e.data))return;
  active=e.data==='floating';const wallpaper=e.data==='desktop';
  clearMoveInput();expand(false);
  ui.inert=active||wallpaper;document.body.classList.toggle('desktop-float',active||wallpaper);
  document.body.classList.toggle('on-desktop',wallpaper);
  document.body.dataset.floatingState=wallpaper?'desktop':active?'frameless':'closed';
  display.setAttribute('aria-pressed',String(active));
  if(active)canvas.focus();else if(!wallpaper)more.focus({preventScroll:true});
  resize();
 });
 window.addEventListener('keydown',e=>{
  if(active&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();post('restore');}
 },true);
 window.addEventListener('dblclick',e=>{if(active&&e.target===canvas&&e.clientY<innerHeight*.78)post('restore');});
 const direction=(x,y)=>{
  const a=x<8?1:x>innerWidth-8?2:0;
  return y<8?3+a:y>innerHeight-8?6+a:a;
 };
 const cursors=['grab','ew-resize','ew-resize','ns-resize','nwse-resize','nesw-resize','ns-resize','nesw-resize','nwse-resize'];
 window.addEventListener('pointermove',e=>{
  if(!active||e.target!==canvas)return;
  const n=direction(e.clientX,e.clientY);
  canvas.style.cursor=!n&&e.clientY>innerHeight*.78?'pointer':cursors[n];
 });
 window.addEventListener('pointerdown',e=>{
  if(!active||e.target!==canvas||!e.isPrimary||e.button!==0)return;
  const n=direction(e.clientX,e.clientY);
  if(n||e.clientY<innerHeight*.78){e.stopImmediatePropagation();post(n?'resize:'+n:'move');}
 },true);
 host.addEventListener('message',e=>{if(e.data==='standard')canvas.style.removeProperty('cursor');});
}

