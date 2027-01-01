import { join } from 'node:path';
import { defineConfig } from 'vite';

const web = join(import.meta.dirname, 'web');

export default defineConfig({
  root: web,
  build: {
    outDir: join(import.meta.dirname, 'dist'),
    emptyOutDir: true,
    // Keeps the phone page in files of its own. The server gives other devices nothing else.
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: { tv: join(web, 'index.html'), phone: join(web, 'phone.html') },
    },
  },
  server: {
    proxy: { '/api': 'http://localhost:8026' },
  },
});
