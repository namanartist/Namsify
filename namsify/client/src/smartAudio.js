import {search as audiusSearch} from './musicApi.js';
import {archiveSearch,resolveArchive} from './archiveApi.js';
const words=s=>String(s||'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
export function relevant(t,q){const text=words(t.title+' '+t.artist+' '+t.genre).join(' ');const tokens=words(q);return tokens.length>0&&tokens.every(w=>text.includes(w))}
export async function unifiedSearch(q,signal){
 let primary=[],failed=false;try{primary=await audiusSearch(q,signal)}catch(e){if(signal?.aborted)throw e;failed=true}
 if(primary.length)return primary;
 if(signal?.aborted)return [];
 try{const collections=await archiveSearch(q,signal);const candidates=await Promise.allSettled(collections.slice(0,3).map(x=>resolveArchive(x.id,signal)));const result=candidates.flatMap(x=>x.status==='fulfilled'?x.value:[]).filter(t=>relevant(t,q));return [...new Map(result.map(t=>[t.id,t])).values()].slice(0,30)}catch(e){if(signal?.aborted)throw e;if(failed)throw Error('Music providers unavailable. Try again.');return []}
}
export function suggestPreset(genre){const g=String(genre||'').toLowerCase();if(/hip.?hop|rap|edm|dance|electronic|trap|bass|dubstep|club/.test(g))return 'Bass boost';if(/podcast|vocal|acoustic|folk|speech/.test(g))return 'Vocal';if(/ambient|sleep|lo.?fi|classical|jazz/.test(g))return 'Late night';return 'Flat'}
export function estimateTempo(samples,rate){
 if(!samples?.length||!rate)return null;
 const hop=Math.max(1,Math.round(rate/100)),env=[];let previous=0;
 for(let i=0;i+hop<Math.min(samples.length,rate*60);i+=hop){let energy=0;for(let j=i;j<i+hop;j+=4)energy+=samples[j]*samples[j];const rms=Math.sqrt(energy/(hop/4));env.push(Math.max(0,rms-previous));previous=rms}
 if(env.length<800)return null;const avg=env.reduce((a,b)=>a+b,0)/env.length;const v=env.map(x=>x-avg);const power=v.reduce((a,b)=>a+b*b,0);if(power<1e-8)return null;
 let best=0,bestLag=0;for(let lag=30;lag<=86;lag++){let score=0;for(let i=lag;i<v.length;i++)score+=v[i]*v[i-lag];score/=power;if(score>best){best=score;bestLag=lag}}
 return best>=.16?{bpm:Math.round(6000/bestLag),confidence:Math.min(1,best)}:null
}
