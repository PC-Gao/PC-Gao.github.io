import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { visit } from 'unist-util-visit';

// Preserve legacy URLs and the original pixels of scientific images.
function localLinks() {
  return tree => {
    visit(tree, 'blockquote', node => {
      const paragraph = node.children[0];
      const text = paragraph?.children?.[0];
      if (node.children.length !== 1 || paragraph?.children?.length !== 1 || text?.type !== 'text') return;
      const date = text.value.trim().match(/^Updated: (\d{4}-\d{2}-\d{2})（更新日期）$/)?.[1];
      if (!date) return;
      node.data = { hName: 'time', hProperties: { dateTime: date, className: ['updated'] } };
      node.children = [{ type: 'text', value: '更新于 ' + date }];
    });
    visit(tree, 'link', node => {
      if (!/^(?:[a-z]+:|\/\/)/i.test(node.url)) {
        node.url = node.url.replace(/\.mdx?(?=[#?]|$)/, '.html');
      }
    });
    visit(tree, 'image', node => {
      node.url = node.url.replace(/^\.\/(ai-studio|cr-dr|video-stt)-assets\//, '/blog/$1-assets/');
      node.data = { ...node.data, hProperties: { loading: 'lazy', decoding: 'async' } };
    });
  };
}

export default defineConfig({
  site: 'https://pc-gao.github.io',
  build: { format: 'preserve' },
  integrations: [mdx()],
  markdown: {
    processor: unified({
      remarkPlugins: [localLinks, remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
    shikiConfig: { theme: 'github-dark' },
  },
});
