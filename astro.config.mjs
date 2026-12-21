import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://huashan258.github.io',
  output: 'static',
  outDir: './_site',
  build: { format: 'file', inlineStylesheets: 'always' },
  integrations: [mdx()],
  vite: { plugins: [tailwindcss()] }
});
