/* The blog's three placeholder posts. The rest of the site reads them through
   src/lib/content/posts.ts, so swapping in a real source only touches this file. */

export interface Post {
  id: string;
  slug: string;
  headline: string;
  subheadline?: string;
  excerpt?: string;
  body: string;
  /* url is a photo in src/assets/images, written "/images/<file>" (see src/lib/content/photos.ts). */
  featuredImage?: { url: string; alt: string };
  tags: string[];
  relatedServices: string[];
  authorName: string;
  seoTitle?: string;
  seoDescription?: string;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/* Fixed dates keep builds reproducible; noon UTC keeps the day the same in any time zone. */
const on = (isoDate: string) => new Date(`${isoDate}T12:00:00Z`);

const paragraphs = (topic: string) =>
  [
    `<p>This is placeholder text for a concept demo. A real post here would explain ${topic} in plain language, written by the team for people deciding whether a treatment is right for them.</p>`,
    '<h2>What to expect</h2>',
    '<p>Placeholder paragraph describing a typical visit: a consultation first, a treatment plan that fits your skin and schedule, and clear aftercare instructions.</p>',
    '<ul><li>Placeholder point one</li><li>Placeholder point two</li><li>Placeholder point three</li></ul>',
    '<h2>Is it right for you?</h2>',
    '<p>Placeholder paragraph. The best next step is always a consultation, where a provider can look at your skin and talk through options.</p>',
  ].join('\n');

const POSTS: Post[] = [
  {
    id: '1',
    slug: 'building-a-simple-skincare-routine',
    headline: 'Building a simple skincare routine',
    subheadline: 'Three steps that do most of the work.',
    excerpt: 'Placeholder excerpt about keeping a daily routine short and consistent.',
    body: paragraphs('how to build a simple daily skincare routine'),
    featuredImage: {
      url: '/images/product-skincare-routine.webp',
      alt: 'A cleanser, serum and moisturizer lined up on a bathroom counter',
    },
    tags: ['skincare', 'routines'],
    relatedServices: ['spa-facial'],
    authorName: 'Cascade Aesthetics team',
    publishedAt: on('2026-11-21'),
    createdAt: on('2026-11-21'),
    updatedAt: on('2026-11-21'),
  },
  {
    id: '2',
    slug: 'first-time-injectables-what-to-ask',
    headline: 'First time with injectables? What to ask',
    excerpt: 'Placeholder excerpt with questions to bring to a first consultation.',
    body: paragraphs('the questions worth asking before a first injectables appointment'),
    featuredImage: {
      url: '/images/people-consultation.webp',
      alt: 'A client and provider talking during a consultation',
    },
    tags: ['injectables', 'consultations'],
    relatedServices: ['injectables'],
    authorName: 'Cascade Aesthetics team',
    publishedAt: on('2026-10-31'),
    createdAt: on('2026-10-31'),
    updatedAt: on('2026-10-31'),
  },
  {
    id: '3',
    slug: 'caring-for-skin-in-winter',
    headline: 'Caring for your skin in winter',
    excerpt: 'Placeholder excerpt about dry air, cold wind and keeping skin comfortable.',
    body: paragraphs('how cold, dry weather affects skin and what helps'),
    featuredImage: {
      url: '/images/product-moisturizer-winter.webp',
      alt: 'A jar of moisturizer, a knit scarf and a mug by a frosty window',
    },
    tags: ['skincare', 'seasonal'],
    relatedServices: ['advanced-skin'],
    authorName: 'Cascade Aesthetics team',
    publishedAt: on('2026-10-03'),
    createdAt: on('2026-10-03'),
    updatedAt: on('2026-10-03'),
  },
];

export const postStore = {
  async listLive(_now: Date, { limit }: { limit: number }): Promise<Post[]> {
    return POSTS.slice(0, limit);
  },
  async getBySlug(slug: string): Promise<Post | null> {
    return POSTS.find((p) => p.slug === slug) ?? null;
  },
};

/* Strips tags for word counts and plain-text excerpts. */
export function toPlainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
