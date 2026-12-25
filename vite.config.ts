import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  // GitHub Pages serves the site under /<repo>/; dev server stays at /.
  base: command === 'build' ? '/react-quill-rich-editor/' : '/',
  root: 'demo',
  plugins: [react()],
  server: {
    port: 5173,
    host: '127.0.0.1',
  },
  build: {
    outDir: '../demo-dist',
    emptyOutDir: true,
  },
}));
