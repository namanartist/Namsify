const allowed = new Set(['https://api.audius.co', 'https://archive.org']);
const warmed = new Set();
export function warmAudioOrigin(url) {
  if (!url || typeof document === 'undefined') return;
  try {
    const origin = new URL(url).origin;
    if (!allowed.has(origin) || warmed.has(origin) || navigator.connection?.saveData) return;
    warmed.add(origin);
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = origin;
    document.head.append(link);
  } catch { /* Playback still works without a connection hint. */ }
}
