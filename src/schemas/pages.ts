/* Copy for the content pages: about, memberships, FAQ, contact, events, policies, shop, blog, 404, style guide. */
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { THEME_NAMES } from '../lib/design/background-themes';
import { cta, image, pageBanner, pageCta, pageMeta } from './shared';

export const aboutPage = defineCollection({
  loader: glob({ pattern: 'about.json', base: './src/content/pages' }),
  schema: z.object({
    meta: pageMeta,
    banner: z.object({
      title: z.string().describe('Banner H1, e.g. "Our Story".'),
      lede: z.string().describe('Paragraph under the title.'),
    }),

    founder: z.object({
      eyebrow: z.string().describe('e.g. "Meet the owner". Store in sentence case; CSS sets the case.'),
      headline: z.string().describe("Founder's name and credentials."),
      body: z.array(z.string()).length(2).describe('Plain text, two paragraphs. No HTML.'),
      quote: z.object({
        text: z.string().describe('Include the surrounding curly quote marks; the layout does not add them.'),
        attribution: z.string().describe('e.g. "— Jordan".'),
      }),
      image,
    }),
    team: z.object({
      eyebrow: z.string().describe('e.g. "The team". Store in sentence case; CSS sets the case.'),
      headline: z.string(),
      detailsLabel: z
        .string()
        .describe('Cue on each team card that opens the bio. Store in sentence case; CSS sets the case.'),
    }),
    /* A six-photo grid of the studio. */
    gallery: z.object({
      eyebrow: z.string().describe('e.g. "Inside the studio". Store in sentence case; CSS sets the case.'),
      headline: z.string(),
      photos: z.array(image).length(6).describe('Exactly six — the desktop grid is a fixed 3×2, mobile a fixed 2×3.'),
    }),
    /* A band stating the practice's mission in one word. */
    mission: z.object({
      eyebrow: z.string().describe('e.g. "Our mission". Store in sentence case; CSS sets the case.'),
      headline: z
        .string()
        .describe('A single word, rendered large, e.g. "Trust". Store in sentence case; CSS sets the case.'),
      body: z
        .string()
        .describe('What the headline word means at the studio. A blank line (\\n\\n) starts a new paragraph.'),
      quote: z
        .object({
          text: z.string().describe('Include the surrounding curly quote marks.'),
          attribution: z.string().describe('e.g. "— Jordan".'),
        })
        .optional(),
    }),
  }),
});

/* A single membership tier card. */
const membershipTier = z.object({
  style: z.enum(['dark', 'light']).describe('dark = charcoal card with a watermark. light = cream card.'),
  name: z.string().describe('Tier name, e.g. "Evergreen".'),
  price: z.string().describe('Digits only with the currency symbol, e.g. "$229". No "/ month" — that\'s separate.'),
  period: z.string().default('/ month'),
  commitmentNote: z.string().describe('e.g. "Minimum 6-month commitment".'),
  servicesLabel: z
    .string()
    .default('Choice of 1 service per month')
    .describe('Label above the services list. Store in sentence case; CSS sets the case.'),
  services: z.array(z.string()).min(1).describe('The dash-bulleted list of included services.'),
  benefitsLabel: z.string().default('Additional benefits'),
  benefits: z.array(z.string()).min(1),
  ctaLabel: z.string().describe('Button text, e.g. "Join Evergreen". Store in sentence case; CSS sets the case.'),

  ctaHref: z.string().default('#book-now'),
});

export const membershipsPage = defineCollection({
  loader: glob({ pattern: 'memberships.json', base: './src/content/pages' }),
  schema: z.object({
    meta: pageMeta,
    banner: z.object({
      image,
      title: z.string().describe('Banner H1, e.g. "Memberships".'),
      lede: z.string().describe('Paragraph under the title, on the banner photo.'),
    }),
    content: z.object({
      eyebrow: z.string().describe('e.g. "Our plans". Store in sentence case; CSS sets the case.'),
      headline: z.string().describe('e.g. "Save more with membership."'),
      faqLabel: z.string().describe('e.g. "Have more questions about membership? See our FAQ →"'),
      faqHref: z.string().default('/faq'),
    }),
    tiers: z.array(membershipTier).min(1),
    /* Gift card band between the tiers and the closing CTA. */
    giftCards: z.object({
      eyebrow: z.string(),
      headline: z.string(),
      body: z.string(),
      ctaLabel: z.string(),
      ctaHref: z.string(),
    }),
    /* Closing CTA. */
    cta: z.object({
      headline: z.string(),
      body: z.string(),
      ctaLabel: z.string(),
      ctaHref: z.string(),
    }),
  }),
});

/* One Q&A row in the FAQ accordion. */
const faqItem = z.object({
  question: z.string(),
  quickAnswer: z.string().describe('Short answer, always visible in the question row.'),
  detailedAnswer: z.string().describe('Fuller paragraph revealed when the question is opened.'),
});

const faqCategory = z.object({
  slug: z
    .string()
    .describe('Anchor id and sidebar jump-target, e.g. "payment-policies". Kebab-case, must be unique on the page.'),
  label: z.string().describe('Sidebar link text and category eyebrow, e.g. "Payment & Policies".'),
  items: z.array(faqItem).min(1),
});

export const faqPage = defineCollection({
  loader: glob({ pattern: 'faq.json', base: './src/content/pages' }),
  schema: z.object({
    meta: pageMeta,
    banner: z.object({
      image,
      title: z.string().describe('Banner H1, e.g. "FAQ".'),
      lede: z.string().describe('Paragraph under the title, on the banner photo.'),
    }),
    content: z.object({
      eyebrow: z.string().describe('e.g. "Common questions". Store in sentence case; CSS sets the case.'),
      headline: z.string().describe('e.g. "Answers before you book."'),
      jumpTo: z.object({
        label: z.string().describe('Heading over the category links. Store in sentence case; CSS sets the case.'),
        navLabel: z.string().describe('Screen-reader name for the category links.'),
      }),
    }),
    categories: z.array(faqCategory).min(1),
    /* Closing CTA. */
    cta: z.object({
      headline: z.string(),
      body: z.string(),
      ctaLabel: z.string(),
      ctaHref: z.string(),
    }),
  }),
});

export const contactPage = defineCollection({
  loader: glob({ pattern: 'contact.json', base: './src/content/pages' }),
  schema: z.object({
    meta: pageMeta,
    banner: pageBanner,
    content: z.object({
      eyebrow: z.string().describe('e.g. "Get in touch". Store in sentence case; CSS sets the case.'),
      headline: z.string().describe('e.g. "We\'d love to hear from you."'),
      locationLabel: z.string().default('Our Location'),
      hoursLabel: z.string().default('Our Hours'),
      hoursLines: z
        .array(z.string())
        .describe('One entry per line, e.g. ["By Appointment Only", "Book online", "or", "Call/Text to Book"].'),
      optOutLabel: z.string().default('Opt-Out'),
      optOutBody: z.string(),
      getInTouchLabel: z.string().default('Get In Touch'),
      followLabel: z.string().default('Follow Us'),
    }),
    cta: pageCta,
  }),
});

/* One condensed card in the Events page's Past Events grid. */
const pastEvent = z.object({
  dateLabel: z
    .string()
    .describe('Month or season shown on the card, e.g. "October". Store in sentence case; CSS sets the case.'),
  title: z.string(),
  description: z.string().describe('One sentence.'),
});

export const eventsPage = defineCollection({
  loader: glob({ pattern: 'events.json', base: './src/content/pages' }),
  schema: z.object({
    meta: pageMeta,
    banner: pageBanner,
    content: z.object({
      upcomingEyebrow: z.string().default('Upcoming events').describe('Store in sentence case; CSS sets the case.'),
      upcomingHeadline: z.string(),
      upcomingEmptyBody: z.string().describe('Shown when there are no upcoming events.'),
      upcomingInfoLabels: z
        .object({ date: z.string(), time: z.string(), where: z.string() })
        .describe('Row labels on an upcoming event card. Store in sentence case; CSS sets the case.'),
      pastEyebrow: z.string().default('Past events').describe('Store in sentence case; CSS sets the case.'),
      pastHeadline: z.string(),
      pastIntro: z.string(),
      pastEvents: z.array(pastEvent).default([]),
    }),
    cta: pageCta,
  }),
});

/* One policy section — a heading plus an ordered list of blocks (each optionally sub-labeled). */
const policyBlock = z.object({
  subhead: z
    .string()
    .optional()
    .describe('Bold sub-label ahead of the paragraph, e.g. "Cancellation Fees". Omit for a plain paragraph.'),
  text: z.string(),
});

const policySection = z.object({
  heading: z.string().describe('e.g. "Cancellation Policy".'),
  blocks: z.array(policyBlock).min(1),
});

export const policiesPage = defineCollection({
  loader: glob({ pattern: 'policies.json', base: './src/content/pages' }),
  schema: z.object({
    meta: pageMeta,
    banner: pageBanner,
    content: z.object({
      eyebrow: z.string().default('Our policies').describe('Store in sentence case; CSS sets the case.'),
      headline: z.string(),
      sections: z.array(policySection).min(1),
    }),
    cta: pageCta,
  }),
});

/* One retailer link-out card on the Shop page. */
const retailer = z.object({
  name: z.string().describe('Brand name, e.g. "Brand A".'),
  description: z.string().describe('General, factual brand positioning — not a specific product claim.'),
  url: z
    .string()
    .describe(
      'Full destination URL, including any practice-specific referral/location tracking params. Reproduce exactly.',
    ),
  domainLabel: z.string().describe('Short display domain shown under the button, e.g. "brand-a.example".'),

  image,
  /* CSS `object-position` for the card's image crop, e.g. "center top". */
  imagePosition: z.string().default('center'),
  /* "cover" fills the box edge-to-edge, cropping the sides (the sitewide default — see HomeServices.css). */
  imageFit: z.enum(['cover', 'contain']).default('cover'),
});

export const shopPage = defineCollection({
  loader: glob({ pattern: 'shop.json', base: './src/content/pages' }),
  schema: z.object({
    meta: pageMeta,
    banner: pageBanner,
    content: z.object({
      eyebrow: z.string().default('Shop our brands').describe('Store in sentence case; CSS sets the case.'),
      headline: z.string(),
      retailers: z.array(retailer).min(1),
    }),
    /* Unused: the Shop page ends on the footer's closing CTA instead of its own band. */
    cta: pageCta.optional(),
  }),
});

/* Blog copy shared by the index, post cards, single posts and tag pages. */
export const blogPage = defineCollection({
  loader: glob({ pattern: 'blog.json', base: './src/content/pages' }),
  schema: z.object({
    meta: z.object({ description: z.string().describe('Meta description for the blog index.') }),
    banner: z.object({
      title: z.string().describe('Blog index H1, also used in the browser tab title.'),
      lede: z.string(),
    }),
    index: z.object({
      empty: z.string().describe('Shown when no posts are published.'),
      paginationLabel: z.string().describe('Screen-reader name for the pagination links.'),
      previous: z.string(),
      next: z.string(),
      pageCount: z.string().describe('"{current}" and "{last}" are replaced with page numbers.'),
    }),
    card: z.object({
      readMore: z.string(),
      minRead: z.string().describe('Follows the reading time in minutes, e.g. "min read".'),
    }),
    post: z.object({
      relatedServicesHeading: z.string().describe('Heading over the treatments a post links to.'),
      relatedEyebrow: z.string().describe('Store in sentence case; CSS sets the case.'),
      relatedHeadline: z.string(),
      navLabel: z.string().describe('Screen-reader name for the previous/next post links.'),
      previousPost: z.string(),
      nextPost: z.string(),
    }),
    tag: z.object({
      eyebrow: z.string().describe('Above the tag name on tag pages. Store in sentence case; CSS sets the case.'),
      allPosts: z.string(),
    }),
    /* Closing band on the blog index. */
    cta: pageCta,
  }),
});

export const notFoundPage = defineCollection({
  loader: glob({ pattern: 'not-found.json', base: './src/content/pages' }),
  schema: z.object({
    meta: z.object({ title: z.string(), description: z.string() }),
    title: z.string(),
    lede: z.string(),
    linksLabel: z.string().describe('Screen-reader name for the links.'),
    links: z.array(cta).min(1).describe('Places to pick back up. The first is the solid button, the rest outlined.'),
  }),
});

/* Style guide (/styleguide/): copy only. Every value it shows is read from the source at build time. */
const styleguideSection = z.object({
  eyebrow: z.string().describe('Store in sentence case; CSS sets the case.'),
  headline: z.string(),
  intro: z.string(),
});
const styleguideGroup = z.object({ heading: z.string(), intro: z.string().optional() });
const roleToken = z
  .string()
  .regex(/^--[a-z0-9-]+$/)
  .describe('A color role in design-system.css, e.g. "--text".');

export const styleguidePage = defineCollection({
  loader: glob({ pattern: 'styleguide.json', base: './src/content/pages' }),
  schema: z.object({
    meta: z.object({ title: z.string(), description: z.string() }),
    banner: z.object({ title: z.string(), lede: z.string() }),
    color: styleguideSection.extend({
      palette: styleguideGroup,
      roles: styleguideGroup,
      contrast: styleguideGroup.extend({
        headers: z.object({
          sample: z.string(),
          text: z.string(),
          surface: z.string(),
          use: z.string(),
          ratio: z.string(),
        }),
      }),
      /* Text-on-surface role pairs to measure, in display order. */
      pairs: z.array(z.object({ text: roleToken, bg: roleToken, use: z.string() })).min(1),
    }),
    type: styleguideSection.extend({
      fonts: styleguideGroup,
      scale: styleguideGroup,
      sample: z.string().describe('Sample line set at every size.'),
      phoneLabel: z.string().describe('Prefix for a phone override, e.g. "Phones".'),
    }),
    shape: styleguideSection.extend({ spacing: styleguideGroup, radius: styleguideGroup, shadow: styleguideGroup }),
    buttons: styleguideSection.extend({
      notes: z
        .array(z.string())
        .min(1)
        .describe('{primaryBg} and {primaryHover} become the palette colors those roles point to.'),
      /* One entry per .cta--<variant> in Cta.css; the build fails if one is missing. */
      variants: z
        .array(
          z.object({
            variant: z.string(),
            label: z.string().describe('Store in sentence case; CSS sets the case.'),
            href: z.string().describe('"#book-now" opens the booking notice.'),
            surface: z.union([z.literal('page'), z.enum(THEME_NAMES)]).describe('"page" or a theme name.'),
            use: z.string(),
          }),
        )
        .min(1),
    }),
    backgrounds: styleguideSection.extend({
      method: z.string().describe('How the ratios on the cards are measured.'),
      sample: z.object({ eyebrow: z.string(), heading: z.string(), body: z.string() }),
      labels: z.object({
        surface: z.string(),
        texture: z.string(),
        solid: z.string(),
        ink: z.string(),
        filter: z.string(),
        veil: z.string(),
        contrast: z.string(),
        none: z.string(),
      }),
      photo: z
        .object({
          name: z.string(),
          src: z.string().describe('A photo from src/assets/images, as "/images/<file>".'),
          alt: z
            .string()
            .describe('What the photo shows. Kept with every content photo; this one is a card background.'),
          surface: z.string(),
          ink: z.string(),
          scrim: z.string(),
          contrast: z.string(),
        })
        .describe('The photo tile shown after the themes: a tile with a subject photo instead of a theme.'),
    }),
    navLabel: z.string().describe('Screen-reader name for the section jump links.'),
    contrastLabels: z.object({
      AA: z.string(),
      'AA-large': z.string(),
      fail: z.string(),
    }),
  }),
});
