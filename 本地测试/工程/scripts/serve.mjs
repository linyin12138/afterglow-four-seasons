import http from 'node:http';
import {stat,readFile} from 'node:fs/promises';
import {brotliCompressSync,constants,gzipSync} from 'node:zlib';
const encoded=new Map();
import {createReadStream} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const argument=process.argv.indexOf('--port');
const port=Number(argument>=0?process.argv[argument+1]:process.env.PORT||4173);
const types={'.webp':'image/webp','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.m4a':'audio/mp4','.mp3':'audio/mpeg','.wav':'audio/wav','.flac':'audio/flac','.ogg':'audio/ogg','.zip':'application/zip'};
const server=http.createServer(async(req,res)=>{try{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(path.relative(root,file).startsWith('..'+path.sep)||path.isAbsolute(path.relative(root,file))){res.writeHead(403);res.end('Forbidden');return;}
 const info=await stat(file);if(!info.isFile())throw Error('Not a file');const size=info.size,headers={'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'private, no-cache','Accept-Ranges':'bytes'};
 const text=/\.(?:html|css|js)$/.test(file),accept=req.headers['accept-encoding']||'';
 const has=name=>accept.split(',').some(entry=>{const [id,q]=entry.trim().split(/\s*;\s*q=/);return id===name&&(+q>0||q===undefined)});
 const kind=text&&!req.headers.range?(has('br')?'br':has('gzip')?'gzip':''):'';
 if(text)headers.Vary='Accept-Encoding';
 const tag=headers.ETag='W/"'+size+'-'+info.mtimeMs+'-'+kind+'"';
 if(!req.headers.range&&req.headers['if-none-match']===tag){res.writeHead(304,headers);res.end();return;}
 if(kind){
  const key=kind+file;let cached=encoded.get(key);
  if(cached?.tag!==tag){
   const bytes=await readFile(file);
   const body=kind==='br'?brotliCompressSync(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:5}}):gzipSync(bytes);
   encoded.set(key,cached={tag,body});
  }
  res.writeHead(200,{...headers,'Content-Encoding':kind,'Content-Length':cached.body.length});
  res.end(req.method==='HEAD'?undefined:cached.body);return;
 }
 let start=0,end=size-1,status=200;
 if(req.headers.range){const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);if(match&&(match[1]||match[2])){if(match[1]){start=Number(match[1]);end=match[2]?Math.min(size-1,Number(match[2])):size-1;}else{const length=Number(match[2]);start=Math.max(0,size-length);if(length<=0)start=size;}}else start=size;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start){res.writeHead(416,{...headers,'Content-Range':'bytes */'+size});res.end();return;}status=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
 }
 headers['Content-Length']=Math.max(0,end-start+1);res.writeHead(status,headers);if(req.method==='HEAD'||!size){res.end();return;}const stream=createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.once('close',()=>stream.destroy());stream.pipe(res);
}catch{if(!res.headersSent){res.writeHead(404);res.end('Not found');}else res.destroy();}});
server.on('error',error=>{console.error(error.code==='EADDRINUSE'?'Port is in use. Try: npm start -- --port 8080':error.message);process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>{console.log('Afterglow: http://localhost:'+server.address().port);console.log('Press Ctrl+C to stop.');});
