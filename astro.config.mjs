import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import imageLinks from './scripts/rehype-image-links.mjs';
export default defineConfig({ site: process.env.SITE_URL || 'https://blog.ccoshong.top', base: process.env.BASE_PATH || '/', output: 'static', markdown: {processor: unified({rehypePlugins: [imageLinks]})} });
