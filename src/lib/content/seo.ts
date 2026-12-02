/* JSON-LD schema builders. */

import { business } from './business';
import { photoFileUrl } from './photos';

type Json = Record<string, unknown>;

const abs = (path: string): string => (path.startsWith('http') ? path : new URL(path, business.url).toString());

const postalAddress = (): Json => ({
  '@type': 'PostalAddress',
  streetAddress: business.address.street,
  addressLocality: business.address.locality,
  addressRegion: business.address.region,
  ...(business.address.postalCode ? { postalCode: business.address.postalCode } : {}),
  addressCountry: business.address.country,
});

/* Primary org schema. */
export function medicalBusinessSchema(): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'MedicalBusiness',
    '@id': `${business.url}/#business`,
    additionalType: 'https://schema.org/HealthAndBeautyBusiness',
    name: business.name,
    description: business.description,
    url: `${business.url}/`,
    image: abs(photoFileUrl(business.defaultOgImage)),
    logo: abs(business.logo),
    telephone: business.phoneRaw,
    priceRange: business.priceRange,
    address: postalAddress(),
    founder: {
      '@type': 'Person',
      name: business.founder.name,
      jobTitle: business.founder.jobTitle,
    },
    areaServed: business.areaServed.map((a) => ({
      '@type': 'City',
      name: a.name,
      ...('sameAs' in a && a.sameAs ? { sameAs: a.sameAs } : {}),
    })),
    sameAs: [business.socials.instagram, business.socials.facebook],
    // Only output when business.hours has entries; the demo has none.
    ...(business.hours.length
      ? {
          openingHoursSpecification: business.hours.map((h) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: h.days,
            opens: h.opens,
            closes: h.closes,
          })),
        }
      : {}),
  };
}

/* One per service/treatment page. */
export function serviceSchema(opts: { name: string; description: string; path: string; image?: string }): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: opts.name,
    description: opts.description,
    url: abs(opts.path),
    ...(opts.image ? { image: abs(opts.image) } : {}),
    serviceType: opts.name,
    provider: { '@id': `${business.url}/#business` },
    areaServed: business.areaServed.map((a) => ({ '@type': 'City', name: a.name })),
  };
}

/* The schema AI answer engines actually cite. */
export function faqPageSchema(qas: Array<{ question: string; answer: string }>): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: qas.map((qa) => ({
      '@type': 'Question',
      name: qa.question,
      acceptedAnswer: { '@type': 'Answer', text: qa.answer },
    })),
  };
}

/* One per blog post. */
export function blogPostingSchema(opts: {
  title: string;
  description: string;
  path: string;
  datePublished: Date;
  dateModified?: Date;
  image?: string;
  authorName?: string;
  keywords?: readonly string[];
}): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: opts.title,
    description: opts.description,
    url: abs(opts.path),
    mainEntityOfPage: { '@type': 'WebPage', '@id': abs(opts.path) },
    datePublished: opts.datePublished.toISOString(),
    dateModified: (opts.dateModified ?? opts.datePublished).toISOString(),
    ...(opts.image ? { image: abs(opts.image) } : {}),
    ...(opts.keywords && opts.keywords.length ? { keywords: opts.keywords.join(', ') } : {}),
    author: {
      '@type': opts.authorName ? 'Person' : 'Organization',
      name: opts.authorName ?? business.name,
    },
    publisher: {
      '@type': 'Organization',
      name: business.name,
      logo: { '@type': 'ImageObject', url: abs(business.logo) },
    },
  };
}

/* Mirrors the on-page breadcrumb trail. */
export function breadcrumbSchema(trail: Array<{ name: string; path: string }>): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: abs(item.path),
    })),
  };
}

export function graph(...schemas: Json[]): Json {
  return {
    '@context': 'https://schema.org',
    '@graph': schemas.map(({ '@context': _ctx, ...rest }) => rest),
  };
}
