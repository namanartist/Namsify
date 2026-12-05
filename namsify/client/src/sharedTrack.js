import { normalizeTrack } from './musicApi.js';
import { resolveArchive } from './archiveApi.js';
export function trackRef(track) {
  if (!track?.id) return null;
  const id=String(track.id);
  if (track.provider==='Audius' && /^[A-Za-z0-9_-]{1,100}$/.test(id)) return 'a:'+id;
  if (track.provider==='Internet Archive' && /^archive:[A-Za-z0-9_.-]{1,180}:.{1,499}$/u.test(id)) return id;
  return null;
}
export function trackLink(track) {
  const ref=trackRef(track); if(!ref) throw Error('This track cannot be shared.');
  return new URL('/app/shared/'+encodeURIComponent(ref),location.origin).href;
}
export async function shareLink(url,title='Listen on Namsify') {
  if(navigator.share){try{await navigator.share({title,url});return 'Shared';}catch(e){if(e.name==='AbortError')return '';}}
  if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);return 'Link copied';}
  throw Error('Copy this link manually: '+url);
}
export async function resolveSharedTrack(ref,signal) {
  if(/^a:[A-Za-z0-9_-]{1,100}$/.test(ref)){
    const res=await fetch('https://api.audius.co/v1/tracks/'+encodeURIComponent(ref.slice(2))+'?app_name=Namsify',{signal});
    if(!res.ok)throw Error('Track unavailable.');
    const t=normalizeTrack((await res.json()).data);
    if(t?.id!==ref.slice(2))throw Error('Track unavailable.');
    return t;
  }
  const m=/^archive:([A-Za-z0-9_.-]{1,180}):(.{1,499})$/u.exec(ref);
  if(m){const t=(await resolveArchive(m[1],signal)).find(x=>x.id===ref);if(t)return t;}
  throw Error('This recording is not available to share.');
}
