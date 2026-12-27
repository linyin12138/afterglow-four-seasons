'use strict';
// Runs the local browser suite against a pre-built candidate and an immutable prior checkout.
// No network hosts are used for the game. HTTP binds to the local interface only.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');process.chdir(root);
const original=path.resolve(process.env.AFTERGLOW_BEFORE||'../../../work/afterglow-audit-20261226/before');
const stage='audit-'+Date.now(),env={...process.env,TRACE_INPUTS:'1',WHOLE_STAGE:stage,STAGE:stage,
 AUDIT_REFERENCE:path.join(original,'dist'),AFTERGLOW_BEFORE:original,
 CLOTH_TURNS:'336',CONTROL_SEED:process.env.CONTROL_SEED||'122723',PROP_SEED:process.env.PROP_SEED||'122709',TRIALS:process.env.TRIALS||'1000'};
const scripts='adversarial-users control-properties whole-controls whole-panel whole-layout whole-postures whole-interruptions whole-touch whole-window whole-panorama whole-recovery whole-water whole-cloth whole-audio whole-mixed property-pets property-resize check-visit-cels verify-wallpaper scene-parity whole-pacing input-edges check-input-order check-pond-mobile check-rest-input check-season-card check-spring-visits check-verse-card visit-ground visit-routes test-visit-preview media-abort-check.mjs media-server-check.mjs'.split(' '),children=[];
const dir=path.join(root,'verification/whole-20261225',stage);
function serve(folder){
 return new Promise((resolve,reject)=>{
  const job=cp.spawn(process.execPath,['scripts/serve.mjs','--port','0'],{cwd:folder,windowsHide:true,stdio:['ignore','pipe','inherit']});
  children.push(job);job.once('error',reject);job.once('exit',code=>reject(Error('Server '+code)));
  job.stdout.once('data',b=>resolve('http://127.0.0.1:'+String(b).match(/localhost:(\d+)/)[1]+'/'));
 });
}
async function main(){
 assert(fs.existsSync(env.AUDIT_REFERENCE),'Set AFTERGLOW_BEFORE to the frozen project root');
 fs.mkdirSync(dir,{recursive:true});
 [env.BEFORE_URL,env.AFTERGLOW_URL]=await Promise.all([serve(original),serve(root)]);
 const failures=[];
 for(const task of ['check-local-hd',...scripts,'prove-holistic','inputs-report']){
  const filename=task.endsWith('.mjs')?task:task+'.cjs';
  const testEnv=task==='check-rest-input'?{...env,AFTERGLOW_URL:require('node:url').pathToFileURL(path.resolve('余晖-离线预览.html')).href}:env;
  const log=fs.openSync(path.join(dir,task+'.log'),'w');
  const status=await new Promise((resolve,reject)=>{
   const job=cp.spawn(process.execPath,['scripts/'+filename],{env:testEnv,windowsHide:true,stdio:['ignore',log,log]});
   fs.closeSync(log);job.once('error',reject);job.once('close',resolve);
  });
  console.log(task,status);
  if(status!==0)failures.push(filename);
 }
 console.log(dir);assert.deepEqual(failures,[]);
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{for(const server of children)server.kill()});
