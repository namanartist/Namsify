# Namsify Studio / v2
New React/Vite interface and native HTML audio playback, using the official Audius public API. No API key required for typical read-only requests; API limits and artist permissions apply. Public tracks only; gated tracks are excluded where indicated and playback errors are surfaced. No audio is downloaded, rehosted or cached by Namsify.
 
## Run
cd namsify/client
npm ci
npm run dev
npm run build

Vercel project should build the existing namsify/client Vite app. Ensure the configured root is namsify (using existing vercel.json) or namsify/client (Vite defaults). Existing legacy source is retained but no longer used by the new entrypoint. The profile is device-local, not authenticated; favorite tracks, playlists and listening history use local storage. The browser may require a user click before playing. No guarantee of commercial-label catalog, lossless, or offline streaming.
 
## Verify before merging
- Trending, search, empty results and API errors
- Play/pause, seek, next/previous, repeat/shuffle, volume, queue, playback failure
- Local playlist creation and persistence, likes and history
- Desktop and mobile responsiveness, keyboard focus and media controls
- Deploy a preview and test real browser playback on Android/iOS
