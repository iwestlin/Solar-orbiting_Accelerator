import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    host: '127.0.0.1',
    port: 5177,
  },
  preview: {
    host: '127.0.0.1',
    port: 5177,
  },
  build: {
    target: ['es2020', 'safari14', 'chrome87', 'firefox78', 'edge88'],
    chunkSizeWarningLimit: 2000,
  },
});
