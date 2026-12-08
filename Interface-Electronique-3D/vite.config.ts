import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' : la version compilée (dist/) s'ouvre aussi depuis un sous-dossier quelconque
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 2000,
    // Bibliothèques 3D dans des fichiers séparés : mieux mises en cache par le navigateur
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          r3f: ['@react-three/fiber', '@react-three/drei'],
          react: ['react', 'react-dom', 'zustand'],
        },
      },
    },
  },
});
