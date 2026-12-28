import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    host: true,
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: true,
    port: 4173,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('@dimforge/rapier3d-compat')) return 'rapier';
          if (
            id.includes('node_modules/three') &&
            !id.includes('/examples/') &&
            !id.includes('/addons/') &&
            !id.includes('postprocessing')
          ) {
            return 'three';
          }
        },
      },
    },
  },
});
