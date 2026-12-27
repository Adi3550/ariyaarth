import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://ariyaarth.in',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
});
