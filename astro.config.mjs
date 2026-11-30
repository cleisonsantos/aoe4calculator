// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import securityHeaders from './integrations/security-headers.mjs';

// https://astro.build/config
export default defineConfig({
  integrations: [react(), securityHeaders()],

  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: ['react-dom/client'],
    },
    ssr: {
      external: ['react-dom'],
    },
  }
});
