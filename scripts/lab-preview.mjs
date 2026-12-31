import { preview } from 'astro';

// Run alongside the regular preview rather than replacing its CLI process.
await preview({
  configFile: './astro.lab.config.mjs',
  server: {
    host: '127.0.0.1', port: 4322,
    headers: { 'Cross-Origin-Resource-Policy': 'same-origin', 'Cache-Control': 'no-store' },
  },
});
