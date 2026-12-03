// Optional diagnostic. Never commit a token.
const token=process.env.APIFY_TOKEN;
if(!token){console.error('Set APIFY_TOKEN in the environment.');process.exitCode=1}
else{try{const r=await fetch('https://api.apify.com/v2/users/me',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(10000)});console.log('Apify API HTTP status:',r.status);if(!r.ok)process.exitCode=1}catch{console.error('API request failed');process.exitCode=1}}
