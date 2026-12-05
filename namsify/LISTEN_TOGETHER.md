# Listen Together

Song sharing is independent of room storage. Links identify supported provider tracks; recipients sign in locally before opening the song.

Rooms use Vercel's /api/listen-room endpoint and a shared Redis REST database. Install Upstash for Redis via https://vercel.com/marketplace/upstash/upstash-kv and connect it to the namsify Vercel project. Configure UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_URL and KV_REST_API_TOKEN) as server-only environment variables in each Vercel project serving the app, including the production project for music.namanlahariya.in. Redeploy after configuration. Do not prefix these values with VITE_ or commit secrets. Unconfigured rooms return a clear 503 error. Use a private database with usage limits, and enable endpoint rate limiting before public rollout.

A random invite token identifies a room. A separate random host token is kept in the host tab's session storage; only its hash is stored remotely. Links allow read access to anyone holding the invite; they never contain host credentials. Rooms expire after 4 hours without writes. A host can end a room immediately. Local profile login is a UI gate, not cloud identity verification for the room API.

Each device retrieves the same recording from its provider. Polling and timestamp-based seeks approximate synchronization, rather than sample-accurate speaker grouping. Guests may need to tap Enable playback. No audio is relayed by Namsify.

Acceptance: deploy with configured storage, create a room on a phone, open invite on a separate logged-in laptop, enable playback, verify play/pause/seek/song changes and end-room behavior, and measure drift. Repeat on mobile Safari/Android Chrome and separate networks. Verify guest cannot change the host state. Check expired rooms and offline recovery.
