// Static host profile: download the optional Windows package from GitHub Releases.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url)), src=path.join(root,'public-site');
const dst=path.join(root,'public-web'),dist=path.join(dst,'dist');
if(fs.existsSync(dst))throw Error('Move the last public-web build before generating the next one');
const href='https://github.com/linyin12138/afterglow-four-seasons/releases/download/v2026.12.31/afterglow-wallpaper-x64.zip';
const metadata=JSON.parse(fs.readFileSync(path.join(src,'manifest.json'),'utf8'));
fs.mkdirSync(path.join(dst,'scripts'),{recursive:true});
for(const f of ['build-bundle.mjs','serve.mjs'])fs.copyFileSync(path.join(src,'scripts',f),path.join(dst,'scripts',f));
fs.cpSync(path.join(src,'dist'),dist,{recursive:true,filter:n=>path.basename(n)!=='downloads'});
const update=(f,edit)=>{const p=path.join(dist,f),v=fs.readFileSync(p,'utf8'),s=edit(v);if(s===v)throw Error('Missing template: '+f);fs.writeFileSync(p,s)};
update('index.html',s=>s.replace('href="#desktop-guide" download="余晖-动态壁纸-Windows-x64.zip"','href="'+href+'" target="_blank" rel="noopener noreferrer"').replace('64 位 · ZIP 免安装','64 位 · 由 GitHub 提供 ZIP 下载'));
update('scene-tools.js',s=>s.replace(/ if\(download&&!host\)download\.addEventListener\('click',function downloadHandler\(e\)\{[^]*?(?= desktop\.onclick=async)/,''));
if(spawnSync(process.execPath,['scripts/build-bundle.mjs'],{cwd:dst,stdio:'inherit'}).status!==0)throw Error('build failed');
const result={size:0,wallpaper:metadata.wallpaper,download:href,files:{}};
for(const rel of fs.readdirSync(dist,{recursive:true}).sort()){
 const f=path.join(dist,rel);if(!fs.statSync(f).isFile())continue;
 const b=fs.readFileSync(f);
 if(!/\.(png|webp|m4a|mp3|html|js)$/.test(rel)||(/\.js$/.test(rel)&&/wallpaper\.zip|local-debug/.test(b)))throw Error('Unexpected web file: '+rel);
 result.files[rel.replaceAll('\\','/')]={bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};result.size+=b.length;
}
if(!fs.readFileSync(path.join(dist,'index.html'),'utf8').includes(href))throw Error('No download link');
fs.writeFileSync(path.join(dst,'manifest.json'),JSON.stringify(result,null,2));
console.log('Web-only site',result.size,Object.keys(result.files).length);
