const recent=new Map(),cache=new Map();
const MAX_CACHE=150, TTL=5*60*1000;
function safeText(v){return String(v||'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&#x27;/gi,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>')}
async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed'})}
 const q=typeof req.query?.q==='string'?req.query.q.trim():'';if(!q||q.length>160)return res.status(400).json({error:'Enter a search query of 1–160 characters.'});
 const key=process.env.YOUTUBE_API_KEY;if(!key)return res.status(503).json({error:'YouTube search requires server configuration. You can still paste a video link or search on YouTube Music.'});
 const now=Date.now(),cacheKey=q.toLowerCase();for(const [k,v] of cache)if(now-v.at>TTL)cache.delete(k);const hit=cache.get(cacheKey);if(hit)return res.status(200).json({items:hit.items});
 // Best-effort instance rate limit; enforce a shared Vercel firewall/rate limit for public launch.
 const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'unknown').split(',')[0].trim();for(const [k,v] of recent)if(now-v.at>60000)recent.delete(k);
 const counter=recent.get(ip)||{at:now,count:0};if(counter.count>=5){res.setHeader('Retry-After','60');return res.status(429).json({error:'Too many searches. Try again in a minute.'})}
 if(recent.size>10000)recent.clear();recent.set(ip,{at:counter.at,count:counter.count+1});
 try{
  const url=new URL('https://www.googleapis.com/youtube/v3/search');url.search=new URLSearchParams({part:'snippet',type:'video',videoCategoryId:'10',videoEmbeddable:'true',videoSyndicated:'true',safeSearch:'moderate',maxResults:'25',q,key}).toString();
  const upstream=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!upstream.ok){const b=await upstream.json().catch(()=>({}));const reason=b.error?.errors?.[0]?.reason;return res.status(upstream.status===429||['quotaExceeded','dailyLimitExceeded','rateLimitExceeded'].includes(reason)?429:502).json({error:upstream.status===429||['quotaExceeded','dailyLimitExceeded','rateLimitExceeded'].includes(reason)?'YouTube search quota is exhausted. Use a video link or search on YouTube Music.':'YouTube search is temporarily unavailable.'})}
  const data=await upstream.json();const items=(data.items||[]).filter(x=>/^[\w-]{11}$/.test(x.id?.videoId||'')).map(x=>({id:x.id.videoId,title:safeText(x.snippet?.title),channel:safeText(x.snippet?.channelTitle),thumbnail:x.snippet?.thumbnails?.medium?.url||x.snippet?.thumbnails?.default?.url||''}));
  if(cache.size>=MAX_CACHE)cache.delete(cache.keys().next().value);cache.set(cacheKey,{at:now,items});return res.status(200).json({items})
 }catch{return res.status(502).json({error:'Could not reach YouTube. Try again later.'})}
}

export default handler;
