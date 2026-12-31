import { cpSync } from 'node:fs';

// Keep the checked-in article directories usable in Markdown previews too.
for (const name of ['ai-studio', 'cr-dr', 'video-stt']) {
  cpSync(`src/blog/${name}-assets`, `public/blog/${name}-assets`, { recursive: true });
}
cpSync('images', 'public/images', { recursive: true });
