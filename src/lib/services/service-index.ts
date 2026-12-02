import type { ThemeName } from '../design/background-themes';
import { gridColumns, tileLooks } from '../design/tile-looks';
import { getCollection, type CollectionEntry } from 'astro:content';
import { concernPath, pathForTreatment, CONCERN_SEGMENT } from './service-pages';
import { slugify } from '../text/slug';

type Service = CollectionEntry<'services'>;

export interface ServiceTab {
  slug: string;
  name: string;
  href: string;
  /* The service's landing description, shown under the tabs when it is selected. */
  blurb: string;
}

export interface ConcernTile {
  /* "all" for the tiles on the All concerns tab, else the service slug. */
  group: string;
  label: string;
  serviceSlug: string;
  serviceName: string;
  /* Set on a shared-concern tile: each service it covers, shown with a visible divider between them. */
  serviceNames?: string[];
  href: string;

  sharedConcern?: string;
  solid: ThemeName;
  texture?: ThemeName;
  /* A concern's own pinned texture, if it has one. */
  pin?: ThemeName;
  theme: ThemeName;
  image?: { src: string; alt: string };
}

export interface SearchEntry {
  kind: 'treatment' | 'concern';
  /* What the visitor reads and types against, e.g. */
  label: string;
  /* Where it lives, e.g. */
  detail: string;
  href: string;
  serviceSlug: string;
  /* Normalised words the query is matched against. */
  haystack: string;
}

/* A tile as written in src/content/pages/services.json. */
export interface PageTile {
  label: string;
  service?: string;
  concern?: string;
  /* A shared-concern modal slug, used instead of service + concern. */
  sharedConcern?: string;
  solid?: ThemeName;
  texture?: ThemeName;
  image?: { src: string; alt: string };
}

/* Lower-case, strip accents and the (R)/(C)/(TM) marks, so "peel" finds "ZO® Peel". */
const normalize = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[®©™]/g, '').toLowerCase();

export async function buildServiceIndex(pageTiles: PageTile[]) {
  const services: Service[] = (await getCollection('services')).sort((a, b) => a.data.order - b.data.order);
  const bySlug = new Map(services.map((s) => [s.id, s]));

  const tabs: ServiceTab[] = services.map((s) => ({
    slug: s.id,
    name: s.data.name,
    href: `/services/${s.id}`,
    blurb: s.data.landing.description,
  }));

  const sharedConcernModals = await getCollection('sharedConcernModals');
  const sharedConcernBySlug = new Map(sharedConcernModals.map((h) => [h.id, h]));

  const curated: ConcernTile[] = pageTiles.map((tile) => {
    if (tile.sharedConcern) {
      const sharedConcern = sharedConcernBySlug.get(tile.sharedConcern);
      if (!sharedConcern)
        throw new Error(
          `services page: tile "${tile.label}" names unknown shared-concern modal "${tile.sharedConcern}".`,
        );
      return {
        group: 'all',
        label: tile.label,
        serviceSlug: 'sharedConcern',
        serviceName: sharedConcern.data.routes.map((route) => route.eyebrow).join(' and '),
        serviceNames: sharedConcern.data.routes.map((route) => route.eyebrow),
        href: sharedConcern.data.routes[0].href,
        sharedConcern: sharedConcern.id,
        solid: tile.solid ?? 'stone-solid',
        texture: tile.texture,
        theme: tile.solid ?? 'stone-solid',
        image: tile.image,
      };
    }
    const service = bySlug.get(tile.service ?? '');
    if (!service) throw new Error(`services page: tile "${tile.label}" names unknown service "${tile.service}".`);
    const concern = service.data.concerns.find((c) => c.slug === tile.concern);
    if (!concern) {
      throw new Error(
        `services page: tile "${tile.label}" names unknown concern "${tile.concern}" in ${tile.service}.`,
      );
    }
    return {
      group: 'all',
      label: tile.label,
      serviceSlug: service.id,
      serviceName: service.data.name,
      href: concernPath(service.id, concern.slug),
      solid: tile.solid ?? service.data.solid,
      texture: tile.texture ?? service.data.texture,
      pin: concern.texture,
      theme: tile.solid ?? service.data.solid,
      image: tile.image,
    };
  });

  // "All concerns" shows every concern card across the services, in service order.
  const sharedConcernTiles = curated.filter((t) => t.sharedConcern);
  const sharedConcernOf = new Map<string, string>();
  for (const sharedConcern of sharedConcernModals)
    for (const route of sharedConcern.data.routes) sharedConcernOf.set(route.href, sharedConcern.id);
  const tiles: ConcernTile[] = [];
  const sharedConcernShown = new Set<string>();
  for (const service of services) {
    for (const concern of service.data.concerns) {
      const href = concernPath(service.id, concern.slug);
      const sharedConcernId = sharedConcernOf.get(href);
      if (sharedConcernId) {
        if (sharedConcernShown.has(sharedConcernId)) continue;
        sharedConcernShown.add(sharedConcernId);
        const sharedConcernTile = sharedConcernTiles.find((t) => t.sharedConcern === sharedConcernId);
        if (sharedConcernTile) {
          tiles.push({ ...sharedConcernTile });
          continue;
        }
      }
      tiles.push({
        group: 'all',
        label: concern.headline,
        serviceSlug: service.id,
        serviceName: service.data.name,
        href,
        solid: service.data.solid,
        texture: service.data.texture,
        pin: concern.texture,
        theme: service.data.solid,
        image: concern.image,
      });
    }
  }

  // Choosing a service tab shows every concern on that page.
  for (const service of services) {
    for (const concern of service.data.concerns) {
      tiles.push({
        group: service.id,
        label: concern.headline,
        serviceSlug: service.id,
        serviceName: service.data.name,
        href: concernPath(service.id, concern.slug),
        solid: service.data.solid,
        texture: service.data.texture,
        pin: concern.texture,
        theme: service.data.solid,
        image: concern.image,
      });
    }
  }

  // A concern that has a shared-concern modal is reached through that modal, so it gets no search result of its own.
  const sharedConcernRoutes = new Set(sharedConcernModals.flatMap((h) => h.data.routes.map((route) => route.href)));

  const search: SearchEntry[] = [];
  const treatmentSeen = new Map<string, { entry: SearchEntry; extra: number }>();
  for (const service of services) {
    for (const concern of service.data.concerns) {
      if (!sharedConcernRoutes.has(concernPath(service.id, concern.slug))) {
        search.push({
          kind: 'concern',
          label: concern.headline,
          detail: service.data.name,
          href: concernPath(service.id, concern.slug),
          serviceSlug: service.id,
          haystack: normalize(`${concern.headline} ${concern.description ?? ''}`),
        });
      }
      for (const t of concern.treatments) {
        // One result per treatment per page, even when it sits under several concerns (a peel or an IV that fits several concerns).
        const key = `${service.id}:${slugify(t.name)}`;
        const found = treatmentSeen.get(key);
        if (found) {
          found.extra += 1;
          continue;
        }
        const entry: SearchEntry = {
          kind: 'treatment',
          label: t.name,
          detail: `${service.data.name} · ${concern.headline}`,
          href: pathForTreatment(service, concern, t),
          serviceSlug: service.id,
          haystack: normalize(`${t.name} ${t.tagline ?? ''} ${(t.searchTerms ?? []).join(' ')}`),
        };
        treatmentSeen.set(key, { entry, extra: 0 });
        search.push(entry);
      }
    }
  }

  // "Microneedling Facial · Advanced Skin · Acne Scarring +1 more" when it appears more than once.
  for (const { entry, extra } of treatmentSeen.values()) {
    if (extra > 0) entry.detail += ` +${extra} more`;
  }

  for (const sharedConcern of sharedConcernModals) {
    for (const route of sharedConcern.data.routes) {
      const [, , serviceId, segment, concernSlug] = route.href.split('/');
      const service = bySlug.get(serviceId);
      if (
        !service ||
        (concernSlug && (segment !== CONCERN_SEGMENT || !service.data.concerns.some((c) => c.slug === concernSlug)))
      ) {
        throw new Error(
          `shared-concern modal "${sharedConcern.id}": route "${route.title}" points at "${route.href}", which does not exist.`,
        );
      }
    }
    for (const route of sharedConcern.data.routes) {
      const [, , routeService, , routeConcern] = route.href.split('/');
      const target = bySlug.get(routeService)?.data.concerns.find((c) => c.slug === routeConcern);
      search.push({
        kind: 'concern',
        label: sharedConcern.data.name,
        detail: `${route.eyebrow} · ${route.title}`,
        href: route.href,
        serviceSlug: routeService,
        /* Includes the target concern's own wording, so searching "neck" or "chin" finds the route that covers it. */
        haystack: normalize(
          `${sharedConcern.data.name} ${route.eyebrow} ${route.title} ${route.description ?? ''} ${target?.headline ?? ''} ${target?.description ?? ''} ${sharedConcern.data.body}`,
        ),
      });
    }
  }

  const sharedConcernDialogs = sharedConcernModals.map((h) => ({ slug: h.id, ...h.data }));

  for (const group of new Set(tiles.map((t) => t.group))) {
    const inGroup = tiles.filter((t) => t.group === group);
    const looks = tileLooks(
      inGroup.map((t) => ({ solid: t.solid, texture: t.texture, photo: t.image, photoKey: t.image?.src, pin: t.pin })),
      gridColumns(inGroup.length),
      ['veined-marble'],
    );
    inGroup.forEach((t, i) => {
      t.theme = looks[i].theme;
      t.image = looks[i].photo;
    });
  }

  return { tabs, tiles, search, sharedConcernModals: sharedConcernDialogs };
}
