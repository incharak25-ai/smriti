import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  root: '.',
  server: {
    port: 5174,
    open: false,
    host: true
  },
  resolve: {
    alias: {
      'three/addons': 'three/examples/jsm'
    }
  },
  build: {
    outDir: 'dist'
  }
});
