const base=(import.meta.env?.VITE_ARTIST_SUPABASE_URL||'').replace(/\/$/,'');
const key=import.meta.env?.VITE_ARTIST_SUPABASE_KEY||'';
export const artistConfigured=/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(base)&&Boolean(key);
const bucket='namsify-artist-media';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const audioTypes={'audio/mpeg':'mp3','audio/mp4':'m4a','audio/x-m4a':'m4a','audio/wav':'wav','audio/x-wav':'wav'};
export const imageTypes={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
export function validateMedia(file,types,max){
 if(!file||!Object.hasOwn(types,file.type)||file.size<1||file.size>max)throw Error('Choose a supported file within the size limit.');
 return types[file.type];
}
async function call(path,{token,body,method='GET',signal,headers={}}={}){
 if(!artistConfigured)throw Error('Artist services are not configured yet.');
 const raw=typeof Blob!=='undefined'&&body instanceof Blob;
 const res=await fetch(base+path,{method,signal,headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':raw?body.type:'application/json'}:{}),...headers},body:body?(raw?body:JSON.stringify(body)):undefined});
 const data=await res.json().catch(()=>null);
 if(!res.ok)throw Error(data?.msg||data?.message||data?.error_description||'Artist service unavailable ('+res.status+').');
 return data;
}
const table=(name,params={})=>'/rest/v1/'+name+'?'+new URLSearchParams(params);
const storagePath=path=>path.split('/').map(encodeURIComponent).join('/');
export async function artistAuth(email,password,signup){
 return call('/auth/v1/'+(signup?'signup':'token?grant_type=password'),{method:'POST',body:{email,password}});
}
export const logoutArtist=token=>call('/auth/v1/logout',{method:'POST',token});
export async function readArtist(id,token,signal){
 if(!uuid.test(id))throw Error('Invalid artist profile.');
 return (await call(table('namsify_artists',{id:'eq.'+id,select:'id,name,bio'}),{token,signal}))[0]||null;
}
export async function saveArtist(id,name,bio,token){
 return call(table('namsify_artists',{on_conflict:'id'}),{method:'POST',token,body:{id,name,bio},headers:{Prefer:'resolution=merge-duplicates,return=representation'}});
}
const selection='id,artist_id,title,genre,language,audio_path,cover_path,created_at,namsify_artists(name)';
async function sign(path,signal){
 if(!path)return '';
 const data=await call('/storage/v1/object/sign/'+bucket+'/'+storagePath(path),{method:'POST',body:{expiresIn:21600},signal});
 const relative=data?.signedURL||data?.signedUrl;
 if(typeof relative!=='string'||!relative.startsWith('/object/sign/'))throw Error('Media URL unavailable.');
 return base+'/storage/v1'+relative;
}
async function normalize(row,signal){
 const audio=await sign(row.audio_path,signal);
 const cover=await sign(row.cover_path,signal).catch(()=> '');
 return {id:'artist:'+row.id,artistId:row.artist_id,title:row.title,artist:row.namsify_artists?.name||'Independent artist',genre:row.genre,language:row.language,provider:'Namsify Artists',duration:0,audio,cover,audioExpires:Date.now()+21500000};
}
export async function artistTracks(artistId,signal){
 if(artistId&&!uuid.test(artistId))throw Error('Invalid artist profile.');
 const rows=await call(table('namsify_artist_tracks',{select:selection,order:'created_at.desc',limit:'100',...(artistId?{artist_id:'eq.'+artistId}:{})}),{signal});
 const results=await Promise.allSettled(rows.map(row=>normalize(row,signal)));
 return results.filter(r=>r.status==='fulfilled').map(r=>r.value);
}
export async function freshArtistTrack(id,signal){
 const raw=id.replace(/^artist:/,'');if(!uuid.test(raw))throw Error('Invalid track.');
 const rows=await call(table('namsify_artist_tracks',{select:selection,id:'eq.'+raw}),{signal});
 if(!rows.length)throw Error('Track is not published.');
 return normalize(rows[0],signal);
}
async function removeObjects(paths,token){
 if(paths.length)await call('/storage/v1/object/'+bucket,{method:'DELETE',token,body:{prefixes:paths}});
}
export async function publishArtistTrack({artistId,title,genre,language,audio,cover,rights},token,onStatus=()=>{}){
 if(!uuid.test(artistId)||!rights||!title.trim())throw Error('Confirm your rights and enter a song title.');
 const ext=validateMedia(audio,audioTypes,20*1024*1024), imageExt=cover?validateMedia(cover,imageTypes,3*1024*1024):null;
 const id=crypto.randomUUID(),folder=artistId+'/'+id, audioPath=folder+'/audio.'+ext,coverPath=cover?folder+'/cover.'+imageExt:null;
 const uploaded=[];
 try{
  for(const [path,file] of [[audioPath,audio],[coverPath,cover]]){
   if(!file)continue;
   onStatus(path===audioPath?'Uploading audio…':'Uploading artwork…');
   await call('/storage/v1/object/'+bucket+'/'+storagePath(path),{method:'POST',token,body:file,headers:{'x-upsert':'false'}});
   uploaded.push(path);
  }
  onStatus('Publishing release…');
  await call(table('namsify_artist_tracks'),{method:'POST',token,body:{id,artist_id:artistId,title:title.trim(),genre:genre.trim(),language:language.trim(),audio_path:audioPath,cover_path:coverPath,rights_confirmed:true}});
  return id;
 }catch(e){await removeObjects(uploaded,token).catch(()=>{});throw e;}
}
export const ownTracks=(artistId,token)=>call(table('namsify_artist_tracks',{select:'id,title,genre,language,audio_path,cover_path,created_at',artist_id:'eq.'+artistId,order:'created_at.desc',limit:'100'}),{token});
export async function deleteArtistTrack(row,token){
 await call(table('namsify_artist_tracks',{id:'eq.'+row.id}),{method:'DELETE',token});
 await removeObjects([row.audio_path,row.cover_path].filter(Boolean),token);
}
