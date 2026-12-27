'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const project=path.resolve(__dirname,'..'),folder=path.dirname(project),out=path.join(project,'verification/local-20261218');
const bytes=f=>fs.readFileSync(f),json=f=>JSON.parse(bytes(f).toString().replace(/^\uFEFF/,''));
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const describe=f=>{const buf=bytes(f);return {file:path.basename(f),bytes:buf.length,sha256:sha(buf)}};
const match=(base,meta)=>{
 const file=path.resolve(base,meta.file);
 assert(file.startsWith(path.resolve(base)+path.sep));
 const actual=describe(file);
 assert.equal(actual.sha256,meta.sha256.toLowerCase(),meta.file+' changed after packing');
 assert.equal(actual.bytes,meta.bytes);return actual;
};
(async()=>{
 const flags=json(path.join(folder,'LOCAL_ONLY_DO_NOT_DEPLOY.json'));
 assert.equal(flags.publish_allowed,false);assert.equal(flags.deepseek_sync_allowed,false);
 const entry=path.join(folder,'点我打开-余晖本地后台测试版.html'),dist=path.join(project,'dist');
 const records=json(path.join(out,'checklist.json')),zip=json(path.join(out,'zip.json'));
 const {payload,scripts}=await import('./build-bundle.mjs?check');
 const app=describe(path.join(dist,'app.js')),html=describe(entry);
 assert.equal(app.sha256,sha(payload),'bundle is not current, rebuild with the declared dependencies');
 assert.equal(sha(bytes(path.join(project,'余晖-离线预览.html'))),html.sha256);
 assert.equal(records.html,html.sha256);assert.equal(records.bundle,app.sha256);
 const suite=Object.entries(records.checks);
 assert(suite.length>=26&&suite.every(([,code])=>code===0),'run the full local checks on this build');
 const source=bytes(entry).toString();
 assert(source.includes(payload.trim())&&source.includes(bytes(path.join(dist,'boot-guard.js')).toString().trim()));
 assert(!/<link\b[^>]+rel=["']preload["']/.test(source));
 const assets=JSON.parse(source.match(/window\.PIXEL_ASSETS=(\{[^\n]+?\});<\/script>/)[1]);
 const parts=JSON.parse(source.match(/id="wallpaper-archive"[^>]*>([^<]+)<\/script>/)[1]);
 const wall=describe(path.join(dist,'downloads','afterglow-wallpaper-x64.zip'));
 const rebuilt=Buffer.concat(parts.map((value,i)=>Buffer.from(i%2?assets[value].split(',')[1]:value,'base64')));
 assert.equal(sha(rebuilt),wall.sha256,'embedded wallpaper download out of date');
 const preview=json(path.join(out,'package/standalone.json'));
 assert(preview.passed&&!preview.externalRequests.length&&!preview.errors.length);
 const compressed=match(path.dirname(folder),zip);
 assert.equal(new Set(zip.files.map(item=>item.file)).size,zip.verified);
 assert.equal(zip.files.length,zip.verified);
 for(const item of zip.files)match(folder,item);
 assert(zip.files.some(f=>f.file===html.file));
 const data={build:flags.local_build,generated:new Date().toISOString(),localOnly:true,html,app,modules:scripts.length,wallpaper:wall,archive:compressed,verified:zip.verified,files:zip.files,checks:records.checks,preview};
 const write=(file,t)=>{const to=path.join(folder,file);fs.writeFileSync(to+'.pending',t);fs.renameSync(to+'.pending',to)};
 const summary=[flags.local_build,'主入口与工程离线页相同。离线运行检查未发现对外请求。',...[html,app,wall,compressed].map(x=>x.file+'　'+x.bytes+' 字节　SHA256 '+x.sha256),
 '构建使用 '+scripts.length+' 个脚本。压缩包逐文件核对 '+zip.verified+' 项。本地套件通过 '+suite.length+' 项。',
 '触控检查使用 Edge 模拟尺寸，未在实体手机上复测。Windows 程序本次只核验文件。未发布或同步。',
 '精确文件清单和各项退出码见「本地交付检查.json」。'].join('\r\n');
 write('本地交付检查.json',JSON.stringify(data,null,2)+'\n');write('检查结果.txt','\ufeff'+summary+'\r\n');
 console.log('Verified',html.sha256,zip.verified,suite.length);
})().catch(e=>{console.error(e);process.exitCode=1});
