import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(), {
    name: 'preview-player-routes',
    configurePreviewServer(server) {
      // Match the Vercel rewrites during production preview and browser regression.
      server.middlewares.use((req, _res, next) => {
        const path = req.url?.split('?')[0];
        if (/^\/(?:login\/?|signup\/?|app(?:\/.*)?)$/.test(path)) req.url = '/player.html';
        next();
      });
    },
  }],
  build: { manifest: true },
  server: { port: 5173 },
});
