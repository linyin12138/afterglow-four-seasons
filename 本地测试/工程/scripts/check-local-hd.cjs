'use strict';
// Run from the local manual project. Never traverse into the publishing tree.
const cp=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url');
const project=path.resolve(__dirname,'..'),out=path.join(project,'verification/local-20261218'),reports=path.join(out,'suite'),entry=path.resolve(project,'../点我打开-余晖本地后台测试版.html');
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
if(JSON.parse(fs.readFileSync(path.resolve(project,'../LOCAL_ONLY_DO_NOT_DEPLOY.json'),'utf8').replace(/^\uFEFF/,'' )).publish_allowed!==false)throw new Error('Only for the local preview');
const list='check.mjs audit-interaction-check.cjs audit-loading-check.cjs browser-check.mjs card-layout-check.mjs free-host-controls-check.mjs local-debug-check.mjs local-debug-race-check.mjs mobile-native-check.mjs music-check.mjs mystery-check.mjs pixel-check.mjs portrait-to-landscape-check.mjs pose-physics-check.mjs upper-body-seam-check.mjs stability-check.mjs'.split(' ');
const offline='offline-reload-check.cjs local-december-check.cjs local-window-check.cjs desktop-mode-check.cjs appearance-balloon-check.cjs second-release-check.cjs detail-check.cjs pocket-and-thaw.cjs water-motion-check.cjs check-local-package.cjs'.split(' ');
const server=cp.spawn(process.execPath,['scripts/serve.mjs','--port','0'],{cwd:project,stdio:['ignore','pipe','inherit'],windowsHide:true});
const report={html:sha(entry),bundle:sha(path.join(project,'dist/app.js')),checks:{}};
const selected=process.argv.slice(2);
if(selected.some(f=>!list.includes(f)&&!offline.includes(f)))throw Error('unrecognized check');
let closed=false;
server.on('close',()=>{if(!closed)process.exitCode=2;});
server.stdout.once('data',async output=>{
 const port=String(output).match(/localhost:(\d+)/)[1];
 try{
 for(const file of selected.length?selected:[...list,...offline]){
  const local=offline.includes(file),dir=local?out:path.join(reports,path.parse(file).name);
  fs.mkdirSync(dir,{recursive:true});
  const log=path.join(dir,local?file+'.log':'run.txt');
  const env={...process.env,AFTERGLOW_URL:local?pathToFileURL(entry).href:'http://127.0.0.1:'+port+'/',AFTERGLOW_CHECK_OUTPUT:dir};
  const code=await new Promise((res,rej)=>{
   const fileLog=fs.openSync(log,'w');
   const job=cp.spawn(process.execPath,['scripts/'+file],{env,cwd:project,stdio:['ignore',fileLog,fileLog],windowsHide:true});
   fs.closeSync(fileLog);job.on('error',rej);job.on('close',res);
  });
  fs.appendFileSync(log,'\nexit '+code+'\n');report.checks[file]=code;
  console.log(file,code,code?fs.readFileSync(log,'utf8').slice(-650):'');
  if(code!==0)process.exitCode=1;
 }
 if(report.html!==sha(entry)||report.bundle!==sha(path.join(project,'dist/app.js')))throw Error('Files changed while testing');
 fs.writeFileSync(path.join(out,selected.length?'recheck-'+Date.now()+'.json':'checklist.json'),JSON.stringify(report,null,2));
 }finally{closed=true;server.kill();}
});

