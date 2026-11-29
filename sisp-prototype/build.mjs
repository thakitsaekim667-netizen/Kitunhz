import fs from 'node:fs/promises';
const files=['index.html','style.css','app.js','data.js','guide.html','assets/world.geojson','assets/thailand.geojson','assets/inspiration.jpg'];
const types={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',geojson:'application/geo+json',jpg:'image/jpeg',pdf:'application/pdf'};
const assets={};for(const file of files){const data=await fs.readFile(file);assets['/'+file]={type:types[file.split('.').pop()],body:data.toString('base64')};}
assets['/']=assets['/index.html'];
let api=await fs.readFile('api.js','utf8');api=api.replace("import {regionFromCoords,regionFromText} from './data.js';",'');
const data=(await fs.readFile('data.js','utf8')).replace(/export /g,'');
const worker=data+'\n'+api+'\nconst assets='+JSON.stringify(assets)+';\nexport default {async fetch(request){const path=new URL(request.url).pathname;if(path.startsWith("/api/")){if(request.method!=="GET")return new Response("Method not allowed",{status:405});return (await apiResponse(request))||new Response("Not found",{status:404});}const asset=assets[path];if(!asset)return new Response("Not found",{status:404});return new Response(Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)),{headers:{"Content-Type":asset.type,"X-Content-Type-Options":"nosniff","Referrer-Policy":"strict-origin-when-cross-origin","Cache-Control":"public, max-age=60"}});}};';
await fs.mkdir('dist/server',{recursive:true});await fs.mkdir('dist/.openai',{recursive:true});await fs.writeFile('dist/server/index.js',worker);await fs.copyFile('.openai/hosting.json','dist/.openai/hosting.json');console.log('Built Worker ESM with '+files.length+' assets · '+Math.round(Buffer.byteLength(worker)/1024)+' KB');
