import {search as audiusSearch} from './musicApi.js';
import {archiveSearch,resolveArchive} from './archiveApi.js';
import {queryPlan,matchTrack} from './regionalSearch.js';
export const relevant=matchTrack;
export async function unifiedSearch(q,signal){
 const plan=queryPlan(q);if(!plan.terms[0])return [];
 const seen=new Map();let available=false;
 for(const term of plan.terms){
  if(signal?.aborted)throw new DOMException('Aborted','AbortError');
  try{const found=await audiusSearch(term,signal);available=true;for(const t of found)if(matchTrack(t,q))seen.set(t.id,t)}catch(e){if(signal?.aborted)throw e}
  if(seen.size>=20)break;
 }
 if(seen.size<10)for(const term of plan.terms.slice(0,2)){
   if(signal?.aborted)throw new DOMException('Aborted','AbortError');
   try{const collections=await archiveSearch(term,signal);available=true;const resolved=await Promise.allSettled(collections.slice(0,2).map(x=>resolveArchive(x.id,signal)));for(const r of resolved)if(r.status==='fulfilled')for(const t of r.value)if(matchTrack(t,q))seen.set(t.id,t)}catch(e){if(signal?.aborted)throw e}
   if(seen.size>=15)break;
 }
 if(!available&&!seen.size)throw Error('Music search is temporarily unavailable. Please try again.');
 return [...seen.values()].slice(0,40)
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
