import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import imageLinks from './scripts/rehype-image-links.mjs';
const site = process.env.SITE_URL || `https://${readFileSync(new URL('./public/CNAME', import.meta.url), 'utf8').trim()}`;

export default defineConfig({
  site,
  base: process.env.BASE_PATH || '/',
  output: 'static',
  markdown: { processor: unified({ rehypePlugins: [imageLinks] }) },
});
