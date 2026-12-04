import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {newsAPI,alertsAPI} from './api.js';
const source=path.dirname(fileURLToPath(import.meta.url));
const repo=path.dirname(source);
const output=path.join(repo,'site-dist');
const sisp=path.join(output,'sisp-rsu');
await fs.mkdir(sisp,{recursive:true});
// Keep the existing personal website at the repository root.
for(const entry of await fs.readdir(repo,{withFileTypes:true})){
  if(entry.name==='assets'||entry.name==='.nojekyll'||(!entry.isDirectory()&&/\.(html|css|js|svg)$/.test(entry.name))){
    await fs.cp(path.join(repo,entry.name),path.join(output,entry.name),{recursive:true});
  }
}
const files=JSON.parse(await fs.readFile(path.join(source,'public-files.json'),'utf8'));
for(const file of files){
  if(/\.pdf$|guide\.html|^\./.test(file))throw Error('Unexpected public asset: '+file);
  const dest=path.join(sisp,file);await fs.mkdir(path.dirname(dest),{recursive:true});await fs.copyFile(path.join(source,file),dest);
}
await fs.mkdir(path.join(sisp,'data'),{recursive:true});
const results=await Promise.allSettled([newsAPI(),alertsAPI()]);
for(const [i,name] of ['news','alerts'].entries()){
  if(results[i].status!=='fulfilled')throw results[i].reason;
  const payload=results[i].value;
  if(!payload.sources.some(s=>s.ok))throw Error('All '+name+' sources failed; retain the last deployed website');
  if(name==='news'&&!payload.sources.some(s=>s.ok&&/Thai PBS|ประชาชาติ/.test(s.name)))throw Error('No domestic news source is available; retain the last deployment');
  await fs.writeFile(path.join(sisp,'data',name+'.json'),JSON.stringify(payload));
  console.log(name+': '+payload.items.length+' items; sources: '+payload.sources.filter(s=>s.ok).map(s=>s.name).join(', '));
}
await fs.writeFile(path.join(output,'.nojekyll'),'');
// Keep the original source folder URL usable without publishing source-only files.
await fs.mkdir(path.join(output,'sisp-prototype'),{recursive:true});
await fs.writeFile(path.join(output,'sisp-prototype/index.html'),'<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=../sisp-rsu/"><a href="../sisp-rsu/">SISP RSU</a>');
console.log('Built GitHub Pages: site-dist/sisp-rsu/');
