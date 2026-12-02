/* Home page copy and site-wide copy. */
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { business } from '../lib/content/business';
import { cta, pageMeta, photoSlot } from './shared';

export const homePage = defineCollection({
  loader: glob({ pattern: 'home.json', base: './src/content/pages' }),
  schema: z.object({
    meta: pageMeta,
    hero: z.object({
      eyebrow: z
        .string()
        .default(business.eyebrow)
        .describe(
          'Line above the headline. Leave out to use the site-wide default (src/lib/content/business.ts). Store in sentence case; CSS sets the case.',
        ),
      headlineHtml: z
        .string()
        .describe(
          'Rendered with set:html so the <br /> line breaks and the italic <em> on "your best self" survive. HTML here is intentional.',
        ),
      body: z.string(),
      primaryCta: cta,
      secondaryCta: cta,
      slides: z
        .array(
          photoSlot.extend({
            focus: z
              .number()
              .min(0)
              .max(100)
              .default(50)
              .describe(
                'Where the subject sits across the photo, 0 (left) to 100 (right). Phones show a portrait crop centred here; after changing it, run `npm run images:phone-crops`.',
              ),
          }),
        )
        .describe('Cross-fading hero slideshow. Timing is derived from the count, so adding a slide is enough.'),
      slideshowAlt: z.string().describe('One alt text for the slideshow as a whole, not per slide.'),
    }),
    infoStrip: z
      .object({
        appointmentLabel: z.string(),
        appointmentValue: z.string(),
        phoneLabel: z.string().describe('Label only — the number itself comes from src/lib/content/business.ts.'),
        consultationsLabel: z.string(),
        consultationsValue: z.string(),
        locationLabel: z.string().describe('Label only — the address comes from src/lib/content/business.ts.'),
      })
      .describe('The floating card straddling the hero and the section below it.'),
    whyUs: z.object({
      eyebrow: z.string(),
      headlineHtml: z.string().describe('Rendered with set:html for the line break. Two short lines.'),
      body: z.array(z.string()).describe('One entry per paragraph. Plain text.'),
      stats: z
        .array(z.object({ value: z.string(), label: z.string() }))
        .describe('Short numeric proof points, e.g. "17+ / Years of Experience".'),
      cta,
      quote: z.object({
        text: z.string().describe('Without surrounding quote marks — the layout draws them.'),
        attribution: z.string(),
        role: z.string(),
      }),
      photo: photoSlot,
      photoDetail: photoSlot.optional().describe('Small square detail shot overlapping the main photo.'),
    }),
    services: z.object({
      eyebrow: z.string(),
      headline: z.string(),
      cta,
      cards: z
        .array(
          z.object({
            title: z.string().describe('Service name. Must match the category on that service page.'),
            body: z.string().describe('One short line, shorter than the service page description.'),
            href: z
              .string()
              .describe(
                'Must match the service file name under src/content/services/, which is where the URL slug comes from. "/services/spa-facials" was a 404 for exactly this reason.',
              ),
            concerns: z
              .string()
              .optional()
              .describe('The concerns that service covers, in one line. Shown when the card is open.'),
            src: z
              .string()
              .optional()
              .describe(
                'Card photo, "/images/<file>" for a file in src/assets/images. Falls back to the placeholder while unset.',
              ),
            subject: z.string().describe('Photography brief for the card image.'),
          }),
        )
        .describe('Five edge-to-edge cards. Also emitted as Service nodes in the page schema.'),
    }),
    whyChooseUs: z.object({
      eyebrow: z.string(),
      headline: z.string(),
      reasons: z
        .array(
          z.object({
            numeral: z.string().describe('Roman numeral, e.g. "III". Rendered in italic serif.'),
            title: z.string(),
            body: z.string(),
          }),
        )
        .describe('The headline names a count, so changing the number of reasons means changing the headline too.'),
    }),
    teamTeaser: z.object({
      eyebrow: z.string(),
      headline: z.string(),
      body: z.array(z.string()).describe('One entry per paragraph.'),
      cta,
      photo: photoSlot,
    }),
    testimonials: z
      .object({
        eyebrow: z.string(),
        headline: z.string(),
      })
      .describe(
        'Framing only. The rating and review count come from src/lib/content/google-rating.ts (a fixed placeholder in this demo), and the quotes from the testimonials collection — a second copy here would drift, and the stale one would be the one people trust.',
      ),
    instagram: z.object({
      eyebrow: z.string().describe('The handle, including the @.'),
      headline: z.string(),
      cta,
      fallbackTiles: z.array(photoSlot).describe('Static grid shown until a live Instagram feed is wired.'),
    }),
  }),
});

/* Site copy */
export const siteCopy = defineCollection({
  loader: glob({ pattern: 'site.json', base: './src/content/pages' }),
  schema: z.object({
    header: z
      .object({
        bookLabel: z.string().describe('Booking button in the site header. Store in sentence case; CSS sets the case.'),
        bookShortLabel: z.string().describe('The same button on phones, e.g. "Book".'),
      })
      .describe('Site header, on every page.'),
    finalCta: z
      .object({
        headline: z.string(),
        body: z.string(),
        cta,
      })
      .describe('The closing CTA in the footer, on every page. Pages can override it per-page via props.'),
  }),
});
