// Optional diagnostic. Credentials must be supplied by the environment.
const key=process.env.YOUTUBE_API_KEY;
if(!key){console.error('Set YOUTUBE_API_KEY in the environment.');process.exitCode=1}
else{try{const u=new URL('https://www.googleapis.com/youtube/v3/search');u.search=new URLSearchParams({part:'snippet',type:'video',maxResults:'1',q:'music',key});const r=await fetch(u,{signal:AbortSignal.timeout(10000)});console.log('YouTube API HTTP status:',r.status);if(!r.ok)process.exitCode=1}catch{console.error('API request failed');process.exitCode=1}}
