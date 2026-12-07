import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// base './' permite publicar en https://<usuario>.github.io/<repo>/ sin configuración extra.
export default defineConfig({
  base: './',
  plugins: [react()],
  css: {
    postcss: {
      plugins: [],
    },
  },
  test: {
    environment: 'node',
  },
});
