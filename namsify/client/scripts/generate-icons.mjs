import {writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=fileURLToPath(new URL('../public/',import.meta.url));
const table=Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function chunk(type,data){const tag=Buffer.from(type),body=Buffer.concat([tag,data]);let crc=0xffffffff;for(const b of body)crc=table[(crc^b)&255]^(crc>>>8);const len=Buffer.alloc(4),check=Buffer.alloc(4);len.writeUInt32BE(data.length);check.writeUInt32BE((crc^0xffffffff)>>>0);return Buffer.concat([len,body,check])}
const points=[[150,327],[150,185],[220,291],[220,185],[292,327],[292,185],[362,291],[362,185]];
function distance(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],u=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-u*dx,y-a[1]-u*dy)}
function color(x,y,mask){const radius=mask?172:182;if(Math.hypot(x-256,y-256)>radius)return [9,9,11];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(distance(x,y,a,b)<=14.5)return [9,9,11]}return [255,82,119]}
for(const [name,size,mask] of [['icon-192.png',192,false],['icon-512.png',512,false],['icon-maskable-512.png',512,true],['apple-touch-icon.png',180,false]]){const row=size*3+1,raw=Buffer.alloc(row*size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const c=[0,0,0];for(const oy of [.25,.75])for(const ox of [.25,.75]){const p=color((x+ox)*512/size,(y+oy)*512/size,mask);for(let k=0;k<3;k++)c[k]+=p[k]}const i=y*row+1+x*3;for(let k=0;k<3;k++)raw[i+k]=Math.round(c[k]/4)}const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=2;const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);writeFileSync(join(dir,name),png)}
