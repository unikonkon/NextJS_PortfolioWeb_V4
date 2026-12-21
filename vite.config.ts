import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'portfolio-web-assets',
      apply: 'build',
      writeBundle({ dir }) {
        // Source photographs and full-size PNGs stay local even on Git-based deployments.
        if (!dir) return;
        for (const file of ['photos', 'project-web', 'favicon.svg', 'Resume — Suthep Jantawee  Software Developer.pdf']) {
          cpSync(resolve('public', file), resolve(dir, file), { recursive: true });
        }
      },
    },
  ],
  build: {
    copyPublicDir: false,
    rollupOptions: {
      output: {
        manualChunks: { three: ['three'] },
      },
    },
  },
});
