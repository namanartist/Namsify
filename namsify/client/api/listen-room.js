import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
const ttl=4*60*60;
const token=()=>randomBytes(24).toString('base64url');
const digest=x=>createHash('sha256').update(x).digest('hex');
const validToken=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{32}$/.test(x);
const validRef=x=>typeof x==='string'&&(/^[a]:[A-Za-z0-9_-]{1,100}$/.test(x)||/^archive:[A-Za-z0-9_.-]{1,180}:.{1,499}$/u.test(x)||/^artist:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x));
const key=id=>'namsify:listen:'+id;
async function redis(...command){
 const url=process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL, secret=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN;
 if(!url||!secret)throw Object.assign(Error('Listening rooms are temporarily unavailable: shared storage is not connected.'),{status:503});
 const res=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify(command),signal:AbortSignal.timeout(6000)});
 if(!res.ok)throw Error('Room storage unavailable');
 const out=await res.json();if(out.error)throw Error('Room storage unavailable');return out.result;
}
const publicState=({host,...state})=>({...state,serverNow:Date.now()});
function snapshot(input){
 if(!validRef(input.track)||typeof input.playing!=='boolean'||typeof input.position!=='number'||!Number.isFinite(input.position)||input.position<0||input.position>86400)throw Object.assign(Error('Invalid playback state'),{status:400});
 return {track:input.track,playing:input.playing,position:input.position,updatedAt:Date.now()};
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');
 if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
 try{
 let input;
 try { input=typeof req.body==='string'?JSON.parse(req.body):req.body; } catch { return res.status(400).json({error:'Invalid request'}); }
 if(!input||typeof input!=='object'||Array.isArray(input))return res.status(400).json({error:'Invalid request'});
 if(input.action==='create'){
 const id=token(),host=token(),state={...snapshot(input),host:digest(host),version:1};
 const ok=await redis('SET',key(id),JSON.stringify(state),'NX','EX',ttl);
 if(ok!=='OK')throw Error('Could not create room');
 return res.status(201).json({id,host,state:publicState(state)});
 }
 if(!validToken(input.id))return res.status(400).json({error:'Invalid room link'});
 const raw=await redis('GET',key(input.id));
 if(!raw)return res.status(404).json({error:'Room has ended or expired'});
 const current=JSON.parse(raw);
 if(input.action==='read')return res.status(200).json({state:publicState(current)});
 if(!['update','end'].includes(input.action)||!validToken(input.host)||!timingSafeEqual(Buffer.from(digest(input.host)),Buffer.from(current.host)))return res.status(403).json({error:'Only the room host can control playback'});
 if(input.action==='end'){await redis('DEL',key(input.id));return res.status(200).json({ended:true});}
 const next={...snapshot(input),host:current.host,version:current.version+1};
 const changed=await redis('EVAL','if redis.call("GET",KEYS[1]) == ARGV[1] then redis.call("SET",KEYS[1],ARGV[2],"EX",ARGV[3]); return 1 else return 0 end','1',key(input.id),raw,JSON.stringify(next),String(ttl));
 if(changed!==1)return res.status(409).json({error:'Room changed; try again'});
 return res.status(200).json({state:publicState(next)});
 }catch(e){return res.status(e.status||503).json({error:e.status?e.message:'Listening rooms temporarily unavailable'});}
}
