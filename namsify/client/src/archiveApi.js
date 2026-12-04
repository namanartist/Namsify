const ARCHIVE='https://archive.org';
const licenseOrigins = [
  'https://creativecommons.org', 'http://creativecommons.org',
  'https://www.creativecommons.org', 'http://www.creativecommons.org',
];
const licensePaths = [
  '/publicdomain/zero/1.0', '/publicdomain/mark/1.0',
  '/licenses/by/2.0', '/licenses/by/2.5', '/licenses/by/3.0', '/licenses/by/4.0',
];
// Anchor the wildcard at the end. The Archive rejects searches that start with one.
const licensePrefixes = ['/publicdomain/zero/', '/publicdomain/mark/', '/licenses/by/'];
const licenseQuery = licenseOrigins.flatMap(origin => licensePrefixes.map(prefix => {
  const escapedPrefix = (origin + prefix).replace(/[:/]/g, '\\$&');
  return 'licenseurl:' + escapedPrefix + '*';
})).join(' OR ');
const scalar=v=>typeof v==='string'?v:Array.isArray(v)?v.find(x=>typeof x==='string')||'':'';
export function allowedLicense(value) {
  try {
    const url = new URL(scalar(value));
    const path = url.pathname.replace(/\/$/, '');
    if (licenseOrigins.includes(url.origin) && licensePaths.includes(path)) {
      return 'https://creativecommons.org' + path + '/';
    }
  } catch { /* An item can omit its license or supply an invalid URL. */ }
  return '';
}
const validId=v=>typeof v==='string'&&/^[a-zA-Z0-9_.-]{1,180}$/.test(v)&&v!=='.'&&v!=='..';
const restricted=v=>v===true||v===1||['true','1','yes'].includes(String(v).toLowerCase());
async function json(url,signal){const deadline=AbortSignal.timeout(12000);const res=await fetch(url,{signal:signal?AbortSignal.any([signal,deadline]):deadline});if(!res.ok)throw Error('Open archive is temporarily unavailable.');return res.json()}
export async function archiveSearch(query,signal){
 const safe=String(query||'').trim().slice(0,100).replace(/[^\p{L}\p{M}\p{N}\s]/gu,' ').trim();
 if(!safe)return [];
 const q='mediatype:audio AND (collection:netlabels OR collection:opensource_audio) AND ('+licenseQuery+') AND (title:("'+safe+'") OR creator:("'+safe+'") OR subject:("'+safe+'"))';
 const u=new URL(ARCHIVE+'/advancedsearch.php');u.searchParams.set('q',q);for(const field of ['identifier','title','creator','licenseurl'])u.searchParams.append('fl[]',field);u.searchParams.set('rows','25');u.searchParams.set('output','json');
 const d=await json(u,signal);
 if (!Array.isArray(d?.response?.docs)) throw Error('Open archive is temporarily unavailable.');
 return d.response.docs.filter(t=>validId(t.identifier)&&allowedLicense(t.licenseurl)).map(t=>({id:t.identifier,title:scalar(t.title)||t.identifier,artist:scalar(t.creator)||'Unknown creator',license:allowedLicense(t.licenseurl)}))
}
export function archiveTracks(id,data){
 if(!validId(id)||!data||restricted(data.is_dark))return [];
 const m=data.metadata||{},license=allowedLicense(m.licenseurl);if(!license||restricted(m['access-restricted-item']))return [];
 return (Array.isArray(data.files)?data.files:[]).filter(f=>typeof f.name==='string'&&f.name.length<500&&/\.mp3$/i.test(f.name)&&!restricted(f.private)&&!f.name.split('/').some(x=>!x||x==='.'||x==='..')).slice(0,35).map(f=>({id:'archive:'+id+':'+f.name,title:scalar(f.title)||f.name.split('/').pop().replace(/\.mp3$/i,''),artist:scalar(f.creator)||scalar(m.creator)||'Unknown creator',genre:Array.isArray(m.subject)?m.subject.join(' '):scalar(m.subject),collectionTitle:scalar(m.title),language:scalar(m.language),duration:Number.isFinite(Number(f.length))?Math.max(0,Number(f.length)):0,cover:ARCHIVE+'/services/img/'+encodeURIComponent(id),audio:ARCHIVE+'/download/'+encodeURIComponent(id)+'/'+f.name.split('/').map(encodeURIComponent).join('/'),source:ARCHIVE+'/details/'+encodeURIComponent(id),license,provider:'Internet Archive'}));
}
export async function resolveArchive(id,signal){if(!validId(id))return [];return archiveTracks(id,await json(ARCHIVE+'/metadata/'+encodeURIComponent(id),signal))}
