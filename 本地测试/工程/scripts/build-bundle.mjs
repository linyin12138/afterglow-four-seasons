import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),dist=path.join(root,'dist');
export const scripts=['interaction.js','season-cycle.js','season-growth.js','seasons.js','cat-life.js','render-budget.js','season-panorama.js','idle-life.js','fish-life.js','butterflies.js','pixel-rig.js','lap-duet.js','heart-balloon.js','companion.js','scene-music.js','local-debug.js','floating-display.js','scene-tools.js','scene-detail.js','lake-surface.js','fireworks.js','firework-sound.js','pixel-seat.js'];
const out=scripts.map(s=>'/* '+s+' */\n'+fs.readFileSync(path.join(dist,s),'utf8')).join('\n;\n')+'\n';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
let terser;
try{terser=require('terser')}catch(error){if(error.code!=='MODULE_NOT_FOUND')throw error}
export async function compact(input){
 if(!terser)return input; // Standalone check fixtures and offline source checkouts.
 return (await terser.minify(input,{ecma:2020,keep_classnames:true,compress:{passes:2},format:{inline_script:true}})).code+'\n';
}
export const payload=await compact(out);
if(!new URL(import.meta.url).searchParams.has("check")){
fs.writeFileSync(path.join(dist,'app.js'),payload);
console.log('Built app.js',Buffer.byteLength(out),'->',Buffer.byteLength(payload),'bytes from',scripts.length,'scripts');
}
