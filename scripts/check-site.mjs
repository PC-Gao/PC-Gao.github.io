import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const output = process.argv.includes('--studio') ? '.studio' : 'dist';
const files = new Set(readdirSync(output, { recursive: true }).map(p => p.replaceAll('\\', '/')));
if (output === 'dist') assert(!files.has('samples') && !files.has('buttons.html') && !files.has('imaging.html') && !files.has('tech.html'));
const html = [...files].filter(file => file.endsWith('.html'));
const old = readFileSync('src/SUMMARY.md', 'utf8');
const legacy = [...old.matchAll(/\]\(([^)]+)\.mdx?\)/g)].map(match => match[1] + '.html');
const articles = readdirSync('src/blog', { recursive: true })
  .filter(name => /\.mdx?$/.test(name) && name !== 'index.md')
  .map(name => 'blog/' + name.replaceAll('\\', '/').replace(/\.mdx?$/, '.html'));
// Restrict the check to the visible directory: the search dialog also links every post.
const writing = readFileSync(output + '/writing.html', 'utf8').match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
assert(writing, 'Writing directory missing');
for (const article of articles) {
  assert.equal(writing.split('href="/' + article + '"').length - 1, 1, 'Expected one directory entry: ' + article);
}
const broken = new Set();
for (const file of legacy) assert(files.has(file), 'Missing legacy URL: ' + file);
for (const file of html) {
  const page = readFileSync(output + '/' + file, 'utf8');
  const base = new URL(file, 'https://pc-gao.github.io/');
  if (legacy.includes(file) || articles.includes(file)) {
    const term = file === 'about.html' ? 'index' : base.pathname.replace(/\/index\.html$/, '/');
    assert(page.includes('data-term="' + term + '"'), 'Missing Giscus thread: ' + file);
    assert(page.includes('data-pagefind-body'), 'Article not indexed: ' + file);
  }
  for (const [, view] of page.matchAll(/<image-inspector\b[^>]*data-mode="compare"[^>]*>([\s\S]*?)<\/image-inspector>/g)) {
    const pair = [...view.matchAll(/<img\b[^>]*\ssrc="([^"]+)"/g)].map(([, src]) => new URL(src, base));
    assert.equal(pair.length, 2, 'Incomplete comparison: ' + file);
    if (pair.some(url => url.origin !== base.origin)) continue;
    // Lab samples arrive after Astro rendering; check the actual deployed pixels.
    const sizes = [];
    for (const url of pair) {
      const { width, height } = await sharp(output + decodeURIComponent(url.pathname)).metadata();
      sizes.push([width, height]);
    }
    assert.deepEqual(sizes[0], sizes[1], 'Mismatched comparison dimensions: ' + file);
  }
  for (const [, attribute] of page.matchAll(/<(?:a|img|link|script|video|source)\b[^>]*?\s(?:href|src|poster)="([^"]+)"/g)) {
    const url = new URL(attribute, base);
    if (url.origin !== base.origin) continue;
    const target = decodeURIComponent(url.pathname.slice(1)).replace(/(^|\/)$/, '$1index.html');
    if (!files.has(target)) broken.add(file + ' -> ' + target);
  }
}
assert.equal(broken.size, 0, [...broken].join('\n'));
assert(files.has('pagefind/pagefind.js'), 'Missing search bundle');
console.log('Verified ' + html.length + ' pages, ' + articles.length + ' articles, ' + legacy.length + ' legacy routes, comparisons, Giscus IDs and local links.');
