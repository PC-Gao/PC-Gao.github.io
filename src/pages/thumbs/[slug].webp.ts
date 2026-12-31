import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { recentProjects, thumbnails } from '../../lib/posts';

// Directory images only. The comparisons always serve the original pixels.
export function getStaticPaths() {
  const articles = Object.entries(thumbnails).map(([id, src]) => ({
    params: { slug: id.split('/').pop() }, props: { src },
  }));
  const covers = recentProjects.flatMap(({ cover, crop }) => cover.map(({ slug, src }) => ({
    params: { slug }, props: { src, crop, width: 864 / cover.length },
  })));
  return [...articles, ...covers];
}

export const GET: APIRoute = async ({ props }) => {
  const image = sharp('public' + props.src);
  if (props.crop) image.extract(props.crop);
  if (props.width) image.resize({ width: props.width, withoutEnlargement: true });
  else image.resize(360, 216);
  const data = await image.webp({ quality: props.width ? 90 : 83 }).toBuffer();
  return new Response(new Uint8Array(data), { headers: { 'Content-Type': 'image/webp' } });
};
