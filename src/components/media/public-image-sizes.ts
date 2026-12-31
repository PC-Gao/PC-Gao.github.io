import { readFile } from 'node:fs/promises';
import { imageMetadata } from 'astro/assets/utils';

export function publicImageSizes(sources: string[]) {
  return Promise.all(sources.map(async src => {
    if (!src.startsWith('/') || src.startsWith('//')) return {};
    try {
      const path = decodeURIComponent(src.split(/[?#]/, 1)[0]);
      if (path.includes('\\') || path.split('/').includes('..')) return {};
      const { width, height } = await imageMetadata(await readFile('public' + path), src);
      return { width, height };
    } catch {
      // Some lab images are copied into the output after Astro renders the page.
      return {};
    }
  }));
}
