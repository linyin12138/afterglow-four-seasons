import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const project=fileURLToPath(new URL('../',import.meta.url)),folder=path.join(project,'desktop'),out=path.join(folder,'runtime'),sdk=process.env.WEBVIEW2_SDK;
if(!fs.existsSync(path.join(project,'../LOCAL_ONLY_DO_NOT_DEPLOY.json')))throw new Error('Requires a local preview folder.');
if(sdk){
 fs.mkdirSync(out,{recursive:true});
 for(const file of ['lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll','runtimes/win-x64/native/WebView2Loader.dll','LICENSE.txt','NOTICE.txt']){
  fs.copyFileSync(path.join(sdk,file),path.join(out,path.basename(file)));
 }
}
const csc=path.join(process.env.WINDIR,'Microsoft.NET/Framework64/v4.0.30319/csc.exe');
const wallpaper=process.argv.includes('--wallpaper'),wallFolder=path.join(project,'verification','waterlife','wallpaper-build');
if(wallpaper)fs.mkdirSync(wallFolder,{recursive:true});
for(const [name,mode] of wallpaper?[['启动余晖壁纸','WALLPAPER;DIRECT_DESKTOP']]:[['余晖-无边框本地版','NORMAL'],['一键桌面模式','DIRECT_DESKTOP'],['一键悬浮窗','DIRECT_FLOAT']]){
 const target=path.join(wallpaper?wallFolder:path.join(project,'..'),name+'.exe');
 execFileSync(csc,['/nologo','/codepage:65001','/optimize+','/target:winexe','/platform:x64','/define:'+mode,'/win32manifest:viewer.manifest','/win32icon:sunset.ico','/out:'+target,'/r:System.Drawing.dll','/r:System.Windows.Forms.dll','/r:runtime/Microsoft.Web.WebView2.Core.dll','/r:runtime/Microsoft.Web.WebView2.WinForms.dll','/r:Microsoft.CSharp.dll','Program.cs','Desktop.cs','Check.cs'],{cwd:folder,stdio:'inherit',windowsHide:true});
 console.log(target);
}
