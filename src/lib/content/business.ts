import { SITE_URL } from './site-url.mjs';

/* Single source of truth for business/NAP data. Everything here is placeholder
   content for a concept demo: Cascade Aesthetics is not a real business. */

export const business = {
  name: 'Cascade Aesthetics',
  legalName: 'Cascade Aesthetics',
  tagline: 'Med spa & wellness studio',
  /* Default line above the home and service page titles. Sentence case; CSS uppercases it. */
  eyebrow: 'Medical aesthetics & wellness',
  description:
    'Concept demo of a boutique med spa website: injectables, advanced skin treatments, facials, hair services and IV wellness. Cascade Aesthetics is not a real business.',

  url: SITE_URL,

  /* Two variants of the same wordmark badge, both with alpha. */
  logo: '/icons/cascade-logo.svg',
  logoOnDark: '/icons/cascade-logo-on-dark.svg',
  defaultOgImage: '/images/landscape-forest-mist.webp',

  /* 555-01xx numbers are reserved for fiction. */
  phone: '(555) 010-0199',
  phoneRaw: '+1-555-010-0199',
  phoneHref: 'tel:+15550100199',

  email: 'hello@example.com',
  emailHref: 'mailto:hello@example.com',

  address: {
    street: '100 Example Way',
    locality: 'Anytown',
    region: 'USA', // fictional; no real state
    postalCode: '00000',
    country: 'US',
  },

  /* The demo has no real location, so map links point nowhere. */
  mapsUrl: '#',
  mapsEmbedUrl: '',

  founder: {
    name: 'Jordan Ellis',
    credentials: 'NP-C',
    jobTitle: 'NP-C, Founder',
  },

  socials: {
    instagram: '#',
    instagramHandle: '@cascadeaesthetics',
    facebook: '#',
  },

  hours: [] as Array<{ days: string[]; opens: string; closes: string }>,
  byAppointmentOnly: true,

  priceRange: '$$',

  areaServed: [{ name: 'Anytown' }],

  /* In the demo, booking buttons open a "this is a demo" notice. */
  bookingAnchor: '#book-now',
} as const;
