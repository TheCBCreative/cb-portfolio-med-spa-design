/* Photos live in src/assets/images so Astro can resize and re-encode them at build time.
   Content and code still name a photo by a short path, "/images/<file>", and these helpers
   turn that path into the imported image (with its width and height). */
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<ImageMetadata>('/src/assets/images/*.{webp,jpg,jpeg,png,avif}', {
  eager: true,
  import: 'default',
});

/* "/images/founder.webp" → the image in src/assets/images/founder.webp. A typo fails the build. */
export function photo(src: string): ImageMetadata {
  const image = files[src.replace(/^\/images\//, '/src/assets/images/')];
  if (!image) throw new Error(`Photo not found: "${src}" (expected a file in src/assets/images/)`);
  return image;
}

/* The original file's URL in dist, for link previews and structured data, which need one real file
   rather than a srcset. Reading `src` is what tells Astro to keep the original in the build. */
export const photoFileUrl = (src: string): string => photo(src).src;
