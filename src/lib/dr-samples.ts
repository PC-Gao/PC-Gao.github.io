import { existsSync } from 'node:fs';

export type StrengthKey = 'low' | 'med' | 'high';

export const strengthLevels: { key: StrengthKey; label: string }[] = [
  { key: 'low', label: '低' },
  { key: 'med', label: '中' },
  { key: 'high', label: '高' },
];

const sampleIds = ['01', '02', '03', '04'] as const;

export const drSamples = sampleIds
  .map((id) => {
    const original = `/media/design-alg/dr/${id}-default.webp`;
    const oldLevels = {
      low: `/media/design-alg/dr/${id}-old-low.webp`,
      med: `/media/design-alg/dr/${id}-old-med.webp`,
      high: `/media/design-alg/dr/${id}-old-high.webp`,
    };
    const newLevels = {
      low: `/media/design-alg/dr/${id}-new-low.webp`,
      med: `/media/design-alg/dr/${id}-new-med.webp`,
      high: `/media/design-alg/dr/${id}-new-high.webp`,
    };
    return {
      id,
      original,
      oldLevels,
      newLevels,
      // Default 3-panel set (default display / old med / new med), also used for portfolio covers.
      images: [
        { label: '默认显示', src: original },
        { label: '老算法 · 中', src: oldLevels.med },
        { label: '新算法 · 中', src: newLevels.med },
      ],
    };
  })
  .filter((sample) => {
    const allPaths = [
      sample.original,
      ...Object.values(sample.oldLevels),
      ...Object.values(sample.newLevels),
    ];
    return allPaths.every((src) => existsSync('public' + src));
  });
