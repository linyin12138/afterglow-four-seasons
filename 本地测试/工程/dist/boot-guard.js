'use strict';
(function(){
 var ready=false,visibleMs=0,hinted=false,failed=false,frozen=false,interval=0;
 function byId(id){return document.getElementById(id);}
 function showError(message){
  if(failed||ready)return;failed=true;clearInterval(interval);
  var loading=byId('loading');if(loading)loading.style.display='none';
  var error=byId('error');if(error){error.style.display='grid';var text=byId('error-text');if(text)text.textContent=message||'画面暂时未能加载，轻触重新加载';}
 }
 function tick(){
  if(ready||failed)return;
  if(!document.hidden&&!frozen)visibleMs+=1000;
  if(visibleMs>=15000&&!hinted){hinted=true;var hint=byId('slow-hint');if(hint)hint.hidden=false;}
  if(visibleMs>=120000)showError('加载超时，轻触重新加载');
 }
 interval=setInterval(tick,1000);
 document.addEventListener('freeze',function(){frozen=true;});
 document.addEventListener('resume',function(){frozen=false;});
 window.addEventListener('error',function(event){
  if(ready||failed)return;
  var target=event.target;
  if(target&&target.tagName==='SCRIPT'){
   var sameOrigin=false;try{sameOrigin=new URL(target.src||'',location.href).origin===location.origin;}catch(e){}
   if(!sameOrigin)return;
   showError('脚本未能加载，轻触重新加载');return;
  }
  if(event.error)showError('页面启动失败，轻触重新加载');
 },true);
 var observer=new MutationObserver(function(){
  if(document.body&&document.body.dataset.sceneState==='ready'){ready=true;clearInterval(interval);observer.disconnect();
   // The last image can arrive just after the visible-time deadline.
   if(failed&&byId('error'))byId('error').style.display='none';}
 });
 observer.observe(document.documentElement,{attributes:true,subtree:true,attributeFilter:['data-scene-state']});
})();
