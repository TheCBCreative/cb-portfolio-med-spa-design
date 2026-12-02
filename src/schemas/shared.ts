/* Schema pieces reused across collections: images, links, photo slots, page metadata, banners. */
import { z } from 'astro/zod';

/* An image plus the alt text that belongs to it. */
export const image = z.object({
  src: z
    .string()
    .describe('Photo in src/assets/images, written "/images/<file>", e.g. "/images/treatment-injection.webp".'),
  alt: z
    .string()
    .describe(
      'What the photo shows, for screen readers. Use "" only if the image is purely decorative and nearby text already names it.',
    ),
});

/* Page copy */
export const pageMeta = z.object({
  title: z.string().describe('Browser tab and search-result title. Include the brand.'),
  description: z.string().describe('Meta description for search results. Aim for 150–160 characters.'),
  ogImage: z.string().describe('Social share photo in src/assets/images, written "/images/<file>".'),
});

/* A link rendered as a button or an arrow link — label plus destination. */
export const cta = z.object({
  label: z.string().describe('Button or link text. Store in sentence case; CSS sets the case.'),
  href: z.string().describe('Destination. "#book" opens the booking widget rather than navigating.'),
});

/* A photography slot — awaiting real assets, or already filled. */
export const photoSlot = z.object({
  subject: z.string().describe('What the photograph should show. Doubles as the shot-list brief.'),
  ratio: z.enum(['16:9', '4:5', '1:1', '4:3', '3:2', '2:1']).describe('Aspect ratio, as it appears in the shot list.'),
  src: z
    .string()
    .optional()
    .describe(
      'Photo in src/assets/images, written "/images/<file>", e.g. "/images/room-treatment-chair.webp". Omit while awaiting photography.',
    ),
  alt: z.string().optional().describe('Required once src is set — accessible description of the actual photo.'),
});

export const pageBanner = z.object({
  image,
  title: z.string().describe('Banner H1, e.g. "Contact".'),
  lede: z.string().describe('Paragraph under the title, on the banner photo.'),
});

/* Closing CTA. */
export const pageCta = z.object({
  headline: z.string(),
  body: z.string(),
  ctaLabel: z.string(),
  ctaHref: z.string(),
});
