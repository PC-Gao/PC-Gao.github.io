import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const source = process.env.PORTFOLIO_MATERIALS || 'E:/Claude/个人晋升';
const nii = gunzipSync(execFileSync('pwsh', [
  '-NoProfile', '-File', 'scripts/lab-samples.ps1', '-Source', source,
], { windowsHide: true }), { maxOutputLength: 64 * 1024 * 1024 });

// Little-endian NIfTI-1, a single isotropic volume of 8-bit tooth labels.
assert.equal(nii.readInt32LE(0), 348);
assert.equal(nii.readInt16LE(40), 3);
assert.equal(nii.readInt16LE(70), 2);
assert.equal(nii.readFloatLE(80), nii.readFloatLE(84));
assert.equal(nii.readFloatLE(80), nii.readFloatLE(88));
const [w, h, d] = [42, 44, 46].map(offset => nii.readInt16LE(offset));
const plane = w * h;
const mask = nii.subarray(nii.readFloatLE(108));
assert.equal(mask.length, plane * d);

// Only boundary voxels are needed to render the interactive point cloud.
const points = [];
for (let i = 0; i < mask.length; i++) {
  const id = mask[i];
  if (!id) continue;
  const x = i % w, y = Math.floor(i / w) % h, z = Math.floor(i / plane);
  if (x && x < w-1 && y && y < h-1 && z && z < d-1 &&
      mask[i-1] === id && mask[i+1] === id && mask[i-w] === id &&
      mask[i+w] === id && mask[i-plane] === id && mask[i+plane] === id) continue;
  points.push(x, y, z, id);
}
assert(points.length > 0);
writeFileSync('.studio/samples/surface.bin', new Uint16Array(points));
console.log('Local preview: 10 image pairs and ' + points.length / 4 + ' surface points.');
