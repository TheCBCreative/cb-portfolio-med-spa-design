/* Service collection, its concerns and treatments, the shared-concern modals, and the /services overview copy. */
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { SOLID_THEME_NAMES, TEXTURE_THEME_NAMES } from '../lib/design/background-themes';
import { business } from '../lib/content/business';
import { image, pageMeta } from './shared';

/* How a treatment is booked. */
const booking = z.enum(['direct', 'consult', 'ahead']);

/* One treatment in a concern section — a list row (name + tagline) that opens a detail modal. */
const treatment = z.object({
  name: z.string().describe('Product/treatment name, e.g. "Fractional CO2 Laser". Title case.'),
  tagline: z
    .string()
    .optional()
    .describe('Short line shown under the name in the list (and as the modal sub-heading).'),
  description: z.string().describe('Main copy in the detail modal.'),
  searchTerms: z
    .array(z.string())
    .optional()
    .describe('Extra words people search for that never appear on the page, e.g. a common brand name. Search only.'),
  modality: z
    .enum(['laser', 'peel', 'microneedling', 'facial', 'combo'])
    .optional()
    .describe(
      'Kind of treatment — a small label on each row of an ungrouped list (and the modal eyebrow). Use combo only when a visit genuinely mixes modalities.',
    ),
  group: z
    .string()
    .optional()
    .describe("Which heading the row sits under — must match a `name` in the concern's `groups`."),
  detailTitle: z
    .string()
    .optional()
    .describe('Modal heading when it differs from `name`, e.g. "RF Microneedling" for a longer list name.'),
  detailTagline: z.string().optional().describe('Modal sub-heading when it differs from `tagline`.'),
  facts: z
    .array(z.object({ label: z.string(), value: z.string(), note: z.string().optional() }))
    .optional()
    .describe(
      'Label/value facts in the modal, e.g. Downtime / 1–2 days, Series / 3 recommended. Keep values short; put extra detail in `note`, shown as a footnote with a marker next to the value.',
    ),
  levels: z
    .object({
      title: z.string(),
      rows: z.array(z.object({ name: z.string(), description: z.string() })).min(1),
    })
    .optional()
    .describe('Options within one treatment (e.g. microneedling facial levels).'),
  faq: z
    .object({
      label: z.string().describe('The common question.'),
      href: z.string().describe('Link to the full FAQ item.'),
      answer: z
        .string()
        .optional()
        .describe('Short answer shown under the question; without it the modal just links to the FAQ.'),
    })
    .optional(),
  booking: booking.optional().describe('How this treatment books. Leave out to inherit the concern, then the service.'),
  related: z
    .object({ label: z.string(), name: z.string() })
    .optional()
    .describe(
      'Modal link to one other treatment in the section (e.g. "Built from" → RF Microneedling); `name` must match its `name`. Other treatments in the same group are linked automatically.',
    ),
});

const concern = z
  .object({
    slug: z.string().describe('Anchor id and URL fragment, e.g. "fine-lines". Unique within the service.'),
    layout: z
      .enum(['side-list', 'top-list', 'feature'])
      .describe(
        "'side-list': text column beside the treatment list. 'top-list': full-width header above a two-column list. 'feature': the concern's one treatment shown open on the page, no list or modal.",
      ),
    side: z.enum(['left', 'right']).default('left').describe("'side-list' only: which column the text sits in."),
    texture: z
      .enum(TEXTURE_THEME_NAMES)
      .optional()
      .describe(
        "Optional. Pins this concern's grid tile to one texture (e.g. honey gel for Relaxation). Leave out and the tile takes whatever the grid's mix gives it. Use sparingly: every pin is a look someone has to maintain.",
      ),
    headline: z
      .string()
      .describe(
        'Section H2, e.g. "Fine Lines, Wrinkles & Skin Laxity". Plain text, no manual line breaks — the headline wraps naturally.',
      ),
    image: image
      .optional()
      .describe(
        "Photo for this concern's tile on the grids. Leave out while awaiting photography: the tile then shows the service's texture or color. Which tiles are photos is decided by position (lib/tile-looks.ts).",
      ),
    headlineAccent: z
      .string()
      .optional()
      .describe(
        'A trailing qualifier rendered smaller and in pine on its own line after `headline`, e.g. "(Body)". Not part of the main headline\'s line breaks.',
      ),
    description: z.string().describe('Intro copy under the headline.'),
    ctaLabel: z.string().default('Book a Consultation').describe('CTA button label.'),
    ctaHref: z
      .string()
      .default('#book-now')
      .describe("CTA destination. Same booking widget anchor sitewide unless there's a reason to override."),
    booking: booking.optional().describe('Default booking mode for this concern. Leave out to inherit the service.'),
    treatments: z.array(treatment).default([]),
    groups: z
      .array(
        z.object({
          name: z.string().describe('Group heading, also the modal eyebrow for its treatments.'),
          intro: z.string().optional().describe('One-line intro under the heading.'),
          single: z
            .boolean()
            .optional()
            .describe("Render the group's only treatment as one large row with no heading or list."),
        }),
      )
      .optional()
      .describe(
        "Optional headings in display order. Each treatment's `group` must match one of these names; leave out for one plain list.",
      ),
  })
  .superRefine((c, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
    const groups = c.groups ?? [];
    if (!c.treatments.length) fail('A concern needs at least one treatment.');
    if (c.layout === 'feature') {
      if (c.treatments.length !== 1)
        fail(`layout "feature" needs exactly one treatment (this section has ${c.treatments.length}).`);
      if (groups.length) fail('layout "feature" cannot have groups.');
    }
    for (const t of c.treatments) {
      if (groups.length && !groups.some((g) => g.name === t.group))
        fail(`"${t.name}" has group "${t.group ?? ''}", which is not in this section's groups.`);
      if (!groups.length && t.group) fail(`"${t.name}" has a group but the section defines no groups.`);
      if (t.related && !c.treatments.some((o) => o.name === t.related!.name))
        fail(`"${t.name}" relates to "${t.related.name}", which is not in this section.`);
    }
    for (const g of groups) {
      const n = c.treatments.filter((t) => t.group === g.name).length;
      if (!n) fail(`Group "${g.name}" has no treatments.`);
      if (g.single && n !== 1) fail(`Single group "${g.name}" must have exactly one treatment.`);
    }
  });

/* One file per service, and the filename is the URL slug. */
export const services = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/services' }),
  schema: z
    .object({
      name: z.string().describe('Short name used in the nav, breadcrumbs and cards, e.g. "Injectables".'),
      title: z.string().describe('The page H1. Can be longer than `name`, e.g. "Advanced Skin Rejuvenation".'),
      solid: z
        .enum(SOLID_THEME_NAMES)
        .describe(
          "The service's flat color (src/lib/design/background-themes.ts). Every service has one. Its concern tiles use it when they have no texture or their texture would repeat a neighbor's, and an opened concern uses it for its treatment tiles.",
        ),
      texture: z
        .enum(TEXTURE_THEME_NAMES)
        .optional()
        .describe(
          "The service's texture. Its concern tiles show it where the grid calls for a texture card (photo cards alternate automatically, see lib/tile-looks.ts). Leave out until a fitting texture exists; tiles then use the flat color.",
        ),
      order: z.number().default(0).describe('Sort position wherever services are listed. Lower first.'),
      description: z.string().optional().describe('Meta description for search results. Falls back to hero.lede.'),
      booking: booking.default('direct').describe('Default booking mode for every treatment on this page.'),
      concernEyebrow: z
        .string()
        .default('If you want to treat')
        .describe('Small line above every concern headline on this page.'),

      hero: z.object({
        eyebrow: z
          .string()
          .default(business.eyebrow)
          .describe(
            'Line above the page title. Leave out to use the site-wide default (src/lib/content/business.ts). Store in sentence case; CSS sets the case.',
          ),
        lede: z.string().describe('Paragraph under the title, on the photo.'),
        image,
        imageMobile: image.optional().describe('Mobile crop. Leave out to reuse `image` at every width.'),
      }),

      philosophy: z.object({
        eyebrow: z.string().default('Our philosophy').describe('Names the section for screen readers; not shown.'),
        headline: z.string().describe('Section headline, e.g. "Naturally You, Just Refreshed."'),
        body: z.array(z.string()).min(1).describe('One entry per paragraph.'),
        ctaLabel: z.string().default('Book a Consultation').describe('Button text.'),
        ctaHref: z.string().default('#book-now').describe('Button destination.'),
        image,
      }),

      faq: z.object({
        category: z.string().describe('Sitewide FAQ category whose answers show at the foot of the page.'),
        headline: z.string().default('Questions About These Treatments').describe('Heading above those answers.'),
      }),

      /* How this service is presented on the /services landing page. */
      landing: z.object({
        teaser: z
          .string()
          .describe('Short line under the card title on mobile, e.g. "Botox, filler & biostimulators".'),
        description: z
          .string()
          .describe('One or two sentences. Shown in both the desktop tab panel and the mobile card.'),
        /* Treatment rows in the tab panel. */
        rows: z
          .array(
            z.object({
              label: z.string().describe('Treatment name as shown in the list.'),
              section: z
                .string()
                .optional()
                .describe(
                  'Roman numeral of the section this links to on the service page. Omit to link to the page itself.',
                ),
            }),
          )
          .min(1),
        image,
      }),

      concerns: z.array(concern).min(1).describe('The page sections, top to bottom.'),
    })
    .superRefine((svc, ctx) => {
      const seen = new Set<string>();
      for (const c of svc.concerns) {
        if (seen.has(c.slug)) ctx.addIssue({ code: 'custom', message: `Duplicate concern slug "${c.slug}".` });
        seen.add(c.slug);
      }
    }),
});

export const sharedConcernModals = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/shared-concern-modals' }),
  schema: z.object({
    name: z.string().describe('Short name in the visitor\'s words, e.g. "Fine Lines & Wrinkles". Shown in search.'),
    eyebrow: z.string().describe('Small line above the dialog title. Store in sentence case; CSS sets the case.'),
    title: z.string().describe('Dialog title.'),
    body: z.string().describe('One or two sentences under the title.'),
    routes: z
      .array(
        z.object({
          eyebrow: z.string().describe('Which service page this opens, e.g. "Injectables".'),
          title: z.string().describe('Card title, e.g. "Wrinkle Relaxers".'),
          description: z.string().describe('One or two sentences on this route.'),
          href: z
            .string()
            .describe(
              'The page and concern this opens, e.g. "/services/injectables/concerns/wrinkle-relaxers". Checked at build time.',
            ),
          image,
        }),
      )
      .min(2)
      .describe('Two or more pages that treat this concern.'),
    consult: z.object({
      label: z.string(),
      href: z.string(),
    }),
  }),
});

/* The /services overview page. */
export const servicesPageCopy = defineCollection({
  loader: glob({ pattern: 'services.json', base: './src/content/pages' }),
  schema: z.object({
    meta: pageMeta,
    intro: z.object({
      lede: z
        .string()
        .describe(
          'Short line beside the page title, e.g. "Five ways to glow, each calibrated to your face and your long-term goals."',
        ),
      help: z
        .object({
          body: z
            .string()
            .describe('One or two sentences offering a consultation, in the same wording as the consult band.'),
          ctaLabel: z.string(),
          ctaHref: z.string().describe('Same booking target as the consult band, e.g. "#book-now".'),
        })
        .describe(
          'Consultation wording and button on the right of the page header (a philosophy-style block folded into the hero).',
        ),
    }),
    tabs: z.object({
      label: z
        .string()
        .default('Browse Services')
        .describe('Small label above the service tabs. Store in sentence case; CSS sets the case.'),
      allLabel: z
        .string()
        .default('All concerns')
        .describe('First tab and the default view; shows every concern card.'),
    }),
    /* Labels shared by every service page's concern view, FAQ band and shared-concern modals. */
    labels: z.object({
      concernView: z.object({
        allTab: z.string().describe('First tab, listing every treatment.'),
        detailsOpen: z.string().describe('Cue on a closed treatment tile, e.g. "Details +".'),
        detailsClose: z.string().describe('Cue on an open treatment tile, e.g. "Details −".'),
        closeDetails: z.string().describe('Screen-reader name for the close button on a treatment panel.'),
        faqLink: z.string().describe("Link under a treatment's FAQ box."),
        modalities: z
          .object({
            laser: z.string(),
            peel: z.string(),
            microneedling: z.string(),
            facial: z.string(),
            combo: z.string(),
          })
          .describe('Small label on a treatment tile. Store in sentence case; CSS sets the case.'),
      }),
      serviceFaq: z.object({
        eyebrow: z.string().describe('Store in sentence case; CSS sets the case.'),
        allLink: z.string().describe('Link to the full FAQ page.'),
      }),
      sharedConcernExplore: z
        .string()
        .describe('Link on a shared-concern modal card; "{name}" is replaced with the route name.'),
    }),
    search: z.object({
      placeholder: z
        .string()
        .describe('Example searches, e.g. "Search by treatment or concern, like "peel" or "Fine lines"".'),
      hint: z
        .string()
        .default('Choose a result from the list.')
        .describe('Shown when Enter is pressed without choosing a result.'),
      noMatches: z
        .string()
        .default('No matches. Try another word, or book a consultation and we will help you choose.'),
      noMatchesCtaLabel: z.string().default('Book a consultation'),
      noMatchesCtaHref: z.string().default('#book-now'),
    }),
    concerns: z.object({
      eyebrow: z
        .string()
        .describe(
          'Small line above the tiles, e.g. "Start with your concern". Store in sentence case; CSS sets the case.',
        ),
      tiles: z
        .array(
          z
            .object({
              label: z.string().describe('Short, in the visitor\'s words, e.g. "Redness & rosacea".'),
              service: z
                .string()
                .optional()
                .describe('The service file name (the URL slug), e.g. "advanced-skin". Checked at build time.'),
              concern: z
                .string()
                .optional()
                .describe('The concern slug inside that service, e.g. "redness". Checked at build time.'),
              sharedConcern: z
                .string()
                .optional()
                .describe(
                  'Use instead of service + concern when the tile opens a shared-concern modal, e.g. "fine-lines-wrinkles". Checked at build time.',
                ),
              solid: z
                .enum(SOLID_THEME_NAMES)
                .optional()
                .describe(
                  "Flat color for this tile. Leave out on a service + concern tile to use the concern's own; a shared-concern tile defaults to stone.",
                ),
              texture: z
                .enum(TEXTURE_THEME_NAMES)
                .optional()
                .describe("Texture for this tile. Leave out on a service + concern tile to use the concern's own."),
              image: image.optional().describe('Optional photo that replaces the theme background.'),
            })
            .refine((t) => Boolean(t.sharedConcern) !== Boolean(t.service && t.concern), {
              message: 'A tile needs either a shared-concern modal, or a service and a concern, not both.',
            }),
        )
        .min(1),
    }),
    consult: z.object({
      eyebrow: z.string(),
      headline: z.string(),
      headlineAccent: z.string().optional().describe('Italic phrase at the end of the headline.'),
      body: z.string(),
      ctaLabel: z.string(),
      ctaHref: z.string(),
    }),
    beforeYouBook: z
      .array(
        z.object({
          eyebrow: z.string(),
          headline: z.string(),
          body: z.string(),
          ctaLabel: z.string(),
          ctaHref: z.string(),
        }),
      )
      .length(2)
      .describe('Exactly two columns, with a divider between them.'),
  }),
});
