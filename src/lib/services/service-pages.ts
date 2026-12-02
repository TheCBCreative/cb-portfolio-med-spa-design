import type { CollectionEntry } from 'astro:content';
import { slugify } from '../text/slug';

/* The path segment that holds concern pages. */
export const CONCERN_SEGMENT = 'concerns';

type Service = CollectionEntry<'services'>;
type Concern = Service['data']['concerns'][number];
type Treatment = Concern['treatments'][number];

export const servicePath = (service: string) => `/services/${service}`;
export const concernPath = (service: string, concern: string) => `/services/${service}/${CONCERN_SEGMENT}/${concern}`;
export const treatmentPath = (service: string, name: string) => `/services/${service}/${slugify(name)}`;

/* The id a treatment's panel has in the DOM (matches ConcernView.astro `rowId`). */
export const panelId = (concern: string, name: string) => `${concern}-${slugify(name)}`;

export interface TreatmentPage {
  slug: string;
  item: Treatment;
  /* The concern the page opens in. */
  concern: Concern;
  /* Every concern (of any layout) the treatment is listed under, in page order. */
  concerns: Concern[];
  path: string;
}

/* One entry per treatment url on a service, in page order. */
export function treatmentPages(service: Service): TreatmentPage[] {
  const bySlug = new Map<string, TreatmentPage>();
  const claimed = new Set<string>();
  for (const concern of service.data.concerns) {
    for (const item of concern.treatments) {
      const slug = slugify(item.name);
      const seen = bySlug.get(slug);
      if (seen) {
        seen.concerns.push(concern);
        if (seen.concern.layout === 'feature' && concern.layout !== 'feature') seen.concern = concern;
        continue;
      }
      bySlug.set(slug, { slug, item, concern, concerns: [concern], path: treatmentPath(service.id, item.name) });
      claimed.add(slug);
    }
  }
  if (claimed.has(CONCERN_SEGMENT)) {
    throw new Error(
      `${service.id}: a treatment slug equals "${CONCERN_SEGMENT}", which is reserved for concern pages.`,
    );
  }
  // A treatment shown only inside a feature concern has no page of its own: the concern page is it.
  return [...bySlug.values()].filter((t) => t.concerns.some((c) => c.layout !== 'feature'));
}

/* Where a treatment lives, given the concern it is being linked from. */
export function pathForTreatment(service: Service, concern: Concern, item: Treatment): string {
  return concern.layout === 'feature' ? concernPath(service.id, concern.slug) : treatmentPath(service.id, item.name);
}

/* Browser-tab and search-result title for a page about `subject`, kept to about 60 characters. */
export function docTitle(subject: string): string {
  const name = subject.replace(/[®©™]/g, '').trim();
  for (const suffix of [' — Cascade Aesthetics']) {
    if (name.length + suffix.length <= 62) return name + suffix;
  }
  const cut = name.slice(0, 59);
  return cut.slice(0, cut.lastIndexOf(' ')) + '…';
}

const DESCRIPTION_TAIL = ' Book a consultation at Cascade Aesthetics.';

/* Short descriptions get the booking tail so search snippets aren't a few words. */
function withTail(text: string, max: number): string {
  return text.length < 90 && text.length + DESCRIPTION_TAIL.length <= max ? text + DESCRIPTION_TAIL : text;
}

/* A meta description: whole sentences of `text` up to about 155 characters. */
export function metaDescription(text: string, max = 158): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return withTail(flat, max);
  const sentences = flat.match(/[^.!?]+[.!?]+/g) ?? [flat];
  let out = '';
  for (const s of sentences) {
    if ((out + s).trim().length > max) break;
    out = (out + s).trim() + ' ';
  }
  if (out.trim()) return withTail(out.trim(), max);
  const cut = flat.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(' ')) + '…';
}
