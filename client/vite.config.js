// vite.config.js - configurazione di Vite (sviluppo e build) e di Vitest (test)
//
// - plugin react: permette di scrivere JSX nei file .jsx
// - proxy: in sviluppo le chiamate a /api vengono inoltrate al server Express (porta 3001)
//   perché: il browser vede una sola origine, quindi non serve configurare CORS
// - fs.allow: Vite di norma serve solo i file dentro client/, qui aggiungo la cartella
//   del progetto perché il client importa anche shared/validation.js
// - test: Vitest usa jsdom, un browser simulato in Node, per provare i componenti senza aprire Chrome

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    fs: { allow: ['..'] },
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/tests/setup.js',
  },
});
