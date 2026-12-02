import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { THEMES } from '../../src/lib/design/background-themes';
import { business } from '../../src/lib/content/business';
import { photo } from '../../src/lib/content/photos';

/* Content lives in JSON, so a typo in a path or a slug only shows up as a broken page.
   These tests catch that before a build ships. */

const root = process.cwd();
const contentDir = join(root, 'src/content');

function jsonFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? jsonFiles(join(dir, d.name)) : d.name.endsWith('.json') ? [join(dir, d.name)] : [],
  );
}

const files = jsonFiles(contentDir).map((path) => ({ path, data: JSON.parse(readFileSync(path, 'utf8')) }));
const services = new Map(
  readdirSync(join(contentDir, 'services')).map((f) => [
    f.replace(/\.json$/, ''),
    JSON.parse(readFileSync(join(contentDir, 'services', f), 'utf8')),
  ]),
);
const sharedConcernModals = new Set(
  readdirSync(join(contentDir, 'shared-concern-modals')).map((f) => f.replace(/\.json$/, '')),
);

/* Every { src, alt? } object anywhere in a file. Cards with their own visible title (home
   service cards) render the photo as decorative (alt=""), so they need no alt in content. */
function images(node: unknown, out: { src: string; alt?: unknown; titled?: boolean }[] = []) {
  if (Array.isArray(node)) node.forEach((n) => images(n, out));
  else if (node && typeof node === 'object') {
    const o = node as Record<string, unknown>;
    if (typeof o.src === 'string') out.push({ src: o.src, alt: o.alt, titled: typeof o.title === 'string' });
    Object.values(o).forEach((v) => images(v, out));
  }
  return out;
}

/* Photos are written "/images/<file>"; photo() finds the file in src/assets/images or throws. */
const expectPhoto = (src: string) => expect(() => photo(src), src).not.toThrow();

describe('content images', () => {
  for (const { path, data } of files) {
    const imgs = images(data).filter((i) => i.src.startsWith('/images/'));
    if (!imgs.length) continue;
    it(`${path.replace(root + '/', '')}: every image exists and has alt text`, () => {
      for (const img of imgs) {
        expectPhoto(img.src);
        if (img.titled) continue;
        expect(typeof img.alt === 'string' && img.alt.trim().length > 0, `alt for ${img.src}`).toBe(true);
      }
    });
  }

  it('every share image and team portrait exists', () => {
    const team = readdirSync(join(contentDir, 'team')).map(
      (f) => readFileSync(join(contentDir, 'team', f), 'utf8').match(/^photo:\s*(\S+)/m)?.[1],
    );
    for (const src of [business.defaultOgImage, ...files.map((f) => f.data.meta?.ogImage), ...team]) {
      if (src) expectPhoto(src);
    }
  });

  it('resolves a photo with its intrinsic size (no layout shift)', () => {
    expect(photo('/images/room-reception.webp')).toMatchObject({ width: 2400, height: 1029, format: 'webp' });
    expect(() => photo('/images/missing.webp')).toThrow(/Photo not found/);
  });
});

describe('content references', () => {
  const page = JSON.parse(readFileSync(join(contentDir, 'pages/services.json'), 'utf8'));

  it('every concern tile on /services points at a real service, concern or shared-concern modal', () => {
    for (const tile of page.concerns.tiles) {
      if (tile.sharedConcern) {
        expect(sharedConcernModals.has(tile.sharedConcern), `shared-concern modal ${tile.sharedConcern}`).toBe(true);
        continue;
      }
      const service = services.get(tile.service);
      expect(service, `service ${tile.service}`).toBeDefined();
      const slugs = service.concerns.map((c: { slug: string }) => c.slug);
      expect(slugs, `${tile.label}`).toContain(tile.concern);
    }
  });

  it('every shared-concern modal route links to a real concern', () => {
    for (const sharedConcern of sharedConcernModals) {
      const data = JSON.parse(readFileSync(join(contentDir, 'shared-concern-modals', `${sharedConcern}.json`), 'utf8'));
      for (const route of data.routes) {
        const m = route.href.match(/^\/services\/([^/]+)\/concerns\/([^/]+)$/);
        expect(m, route.href).not.toBeNull();
        const slugs = services.get(m![1]).concerns.map((c: { slug: string }) => c.slug);
        expect(slugs).toContain(m![2]);
      }
    }
  });

  it('every home page service card links to a real service', () => {
    const home = JSON.parse(readFileSync(join(contentDir, 'pages/home.json'), 'utf8'));
    for (const card of home.services.cards) {
      expect(services.has(card.href.replace('/services/', '')), card.href).toBe(true);
    }
  });

  it('concern slugs are unique within each service', () => {
    for (const [id, s] of services) {
      const slugs = s.concerns.map((c: { slug: string }) => c.slug);
      expect(new Set(slugs).size, id).toBe(slugs.length);
    }
  });
});

describe('background themes', () => {
  it('every texture theme points at files that exist', () => {
    for (const [name, def] of Object.entries(THEMES)) {
      if (def.background.kind !== 'texture') continue;
      for (const src of [def.background.desktop, def.background.mobile]) {
        expect(existsSync(join(root, 'public', src)), `${name}: ${src}`).toBe(true);
      }
    }
  });

  it('every theme a service or concern names exists', () => {
    for (const [id, s] of services) {
      for (const t of [s.solid, s.texture, s.philosophy?.theme]) if (t) expect(THEMES, id).toHaveProperty(t);
      for (const c of s.concerns) if (c.texture) expect(THEMES, `${id}/${c.slug}`).toHaveProperty(c.texture);
    }
  });
});
