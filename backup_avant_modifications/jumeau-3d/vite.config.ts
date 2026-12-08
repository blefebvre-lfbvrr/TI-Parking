import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// En local, /data est relayé vers la NodeMCU (évite le blocage CORS du navigateur,
// sans rien modifier sur l'ESP8266). Adresse réglable par la variable ESP_URL.
// « npm run build:single » produit un unique fichier HTML autonome (démonstration hors ligne).
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  const env = loadEnv(mode, '.', '');
  const espUrl = env.ESP_URL || 'http://192.168.4.1';
  return {
    plugins: single ? [react(), viteSingleFile()] : [react()],
    server: {
      host: true,
      port: 5173,
      proxy: { '/data': { target: espUrl, changeOrigin: true, timeout: 2000 } },
    },
    preview: {
      host: true,
      port: 4173,
      proxy: { '/data': { target: espUrl, changeOrigin: true, timeout: 2000 } },
    },
    build: { chunkSizeWarningLimit: 1600, outDir: single ? 'dist-single' : 'dist' },
  };
});
