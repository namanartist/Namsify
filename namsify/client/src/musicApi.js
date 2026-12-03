const BASE = 'https://api.audius.co/v1';
const APP = 'Namsify';
export function normalizeTrack(t) {
  if (!t?.id || t.is_streamable === false || t.is_available === false || t.stream_conditions || t.is_gated || t.access?.stream === false) return null;
  return { id: String(t.id), title: t.title || 'Untitled', artist: t.user?.name || 'Independent artist', genre: t.genre || '', description: typeof t.description==='string'?t.description.slice(0,500):'', language: typeof t.language==='string'?t.language:'', provider:'Audius', duration: Number(t.duration) || 0, cover: t.artwork?.['480x480'] || t.artwork?.['150x150'] || t.artwork?.['1000x1000'] || '', source: t.permalink ? 'https://audius.co' + t.permalink : 'https://audius.co', audio: BASE + '/tracks/' + encodeURIComponent(t.id) + '/stream?app_name=' + APP };
}
async function tracks(path, params, signal) {
  const url = new URL(BASE + path);
  Object.entries({...params, app_name: APP}).forEach(([k,v]) => url.searchParams.set(k, v));
  const deadline=AbortSignal.timeout(12000);
  const res = await fetch(url, {signal:signal?AbortSignal.any([signal,deadline]):deadline});
  if (!res.ok) throw Error(res.status === 429 ? 'Music service is busy. Try again shortly.' : 'Music service unavailable. Try again.');
  const payload = await res.json();
  if (!Array.isArray(payload.data)) throw Error('Unexpected music service response.');
  return [...new Map(payload.data.map(normalizeTrack).filter(Boolean).map(t => [t.id,t])).values()];
}
export const trending = signal => tracks('/tracks/trending', {limit: 40, time: 'week'}, signal);
export const search = (q,signal) => tracks('/tracks/search', {query:q,limit:40},signal);
