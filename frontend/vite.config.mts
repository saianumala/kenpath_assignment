/// <reference types='vitest' />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { nxReadySignal } from '@nx/vite/plugins/nx-ready-signal.plugin';

export default defineConfig(() => {
  const apiTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:3000';

  return {
    root: import.meta.dirname,
    cacheDir: '../node_modules/.vite/frontend',
    server: {
      port: 4200,
      host: 'localhost',
      proxy: {
        '/api': apiTarget,
        '/readings': apiTarget,
        '/reports': apiTarget,
      },
    },
    preview: {
      port: 4300,
      host: 'localhost',
    },
    plugins: [react(), nxReadySignal()],
    test: {
      environment: 'jsdom',
      setupFiles: './src/test-setup.ts',
      include: ['src/**/*.spec.tsx'],
    },
    // Uncomment this if you are using workers.
    // worker: {
    //  plugins: [],
    // },
    build: {
      outDir: './dist',
      emptyOutDir: true,
      reportCompressedSize: true,
      commonjsOptions: {
        transformMixedEsModules: true,
      },
    },
    define: {
      'import.meta.vitest': undefined,
    },
  };
});
