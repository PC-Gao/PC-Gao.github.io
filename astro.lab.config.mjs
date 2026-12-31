import { defineConfig } from 'astro/config';
import base from './astro.config.mjs';

// The portfolio prototype and its private samples never enter the Pages build.
export default defineConfig({
  ...base,
  outDir: './.studio',
  vite: { define: { 'import.meta.env.PUBLIC_STUDIO': 'true' } },
  integrations: [...base.integrations, {
    name: 'local-portfolio',
    hooks: {
      'astro:config:setup'({ injectRoute }) {
        injectRoute({ pattern: '/tech', entrypoint: './src/lab/TechHome.astro' });
        injectRoute({ pattern: '/buttons', entrypoint: './src/lab/Buttons.astro' });
        injectRoute({ pattern: '/imaging', entrypoint: './src/lab/Imaging.astro' });
      },
    },
  }],
});
