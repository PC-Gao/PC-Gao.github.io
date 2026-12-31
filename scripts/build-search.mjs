import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as pagefind from 'pagefind';

const output = process.argv.includes('--studio') ? '.studio' : 'dist';

function checked(result) {
  if (result.errors.length) throw new Error(result.errors.join('\n'));
  return result;
}

try {
  const { index } = checked(await pagefind.createIndex());
  checked(await index.addDirectory({ path: output }));
  // Write serially: concurrent directory creation can fail on Windows.
  const { files } = checked(await index.getFiles());
  for (const { path, content } of files) {
    const dest = join(output, 'pagefind', path);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, content);
  }
} finally {
  await pagefind.close();
}
