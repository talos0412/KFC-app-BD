import fs from 'node:fs/promises';
import path from 'node:path';
const src = path.resolve('src/assets/kfc'); const dest = path.resolve('public/images');
await fs.mkdir(dest, { recursive: true });
const files = (await fs.readdir(src)).filter(f=>f.endsWith('.asset.json'));
let count = 0, bytes = 0;
for(let start=0;start<files.length;start+=4) await Promise.all(files.slice(start,start+4).map(async file=>{
  const record = JSON.parse(await fs.readFile(path.join(src,file),'utf8'));
  if(record.url.startsWith('/images/')) { count++; return; }
  const url = new URL(record.url); if(url.hostname !== 'd7364jmfys2bj.cloudfront.net') throw new Error('Unexpected asset host');
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if(!res.ok || !res.headers.get('content-type')?.startsWith('image/')) throw new Error(`Image unavailable: ${file} (${res.status})`);
  const data = Buffer.from(await res.arrayBuffer()); if(data.length > 10_000_000) throw new Error('Image too large');
  const name = file.replace('.asset.json','');
  await fs.writeFile(path.join(dest,name),data);
  await fs.writeFile(path.join(src,file),JSON.stringify({url:'/images/'+name,source:record.url})+'\n'); count++; bytes+=data.length;
}));
console.log(`Localized ${count} reference images (${(bytes/1024/1024).toFixed(2)} MB).`);
