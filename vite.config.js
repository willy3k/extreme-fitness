import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      manifest: false,
    }),
  ],
  build: {
    chunkSizeWarningLimit: 600, // three.js sozinho tem ~500 kB (130 kB comprimido) e fica em cache
    rollupOptions: {
      output: {
        // three.js num arquivo próprio: só o site baixa, e o navegador guarda em cache.
        manualChunks: { three: ['three'] },
      },
    },
  },
});
