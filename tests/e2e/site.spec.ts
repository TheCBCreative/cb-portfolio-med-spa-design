import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

/* Whole-site checks over every page in the sitemap: the demo must never look like a real,
   indexable business, and nothing may point at a missing page or image. */
const sitemap = readFileSync('dist/sitemap-0.xml', 'utf8');
const paths = [...sitemap.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]);

test.describe('every page', () => {
  test.skip(({ isMobile }) => isMobile, 'HTML checks are viewport-independent');

  test('the sitemap lists the site', () => {
    expect(paths.length).toBeGreaterThan(20);
  });

  test('is noindex, shows the demo badge, has a link-preview image, and links only to things that exist', async ({
    request,
  }) => {
    test.setTimeout(120_000);
    const checked = new Map<string, number>();
    const status = async (url: string) => {
      if (!checked.has(url)) checked.set(url, (await request.get(url)).status());
      return checked.get(url)!;
    };

    for (const path of paths) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      const html = await res.text();
      expect(html, `${path} noindex`).toContain('<meta name="robots" content="noindex, nofollow"');
      expect(html, `${path} demo badge`).toContain('Concept demo · not a real business');

      // Link previews: a 1200×630 JPG that exists (WebP previews don't show on every network).
      const og = html.match(/<meta property="og:image" content="https?:\/\/[^/]+(\/[^"]+)"/)?.[1];
      expect(og, `${path} og:image`).toMatch(/\.jpg$/);
      expect(await status(og!), `${path} og:image file`).toBe(200);
      expect(html, `${path} og:image size`).toContain('<meta property="og:image:width" content="1200"');

      const refs = [...html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)].map((m) => m[1]).filter((u) => !u.startsWith('//'));
      for (const ref of new Set(refs)) {
        expect(await status(ref), `${path} → ${ref}`).toBe(200);
      }
    }
  });

  test('every background theme in the registry appears on a page, not only in the style guide', async ({ request }) => {
    // Regression: themes at the back of the tile recipe's pools were never reached, so the style guide
    // listed looks the site didn't use. A theme nothing shows should be assigned or removed.
    const registry = readFileSync('src/lib/design/background-themes.ts', 'utf8');
    const themes = [...registry.matchAll(/^ {2}'([a-z-]+)': \{$/gm)].map((m) => m[1]);
    expect(themes.length).toBeGreaterThan(5);
    const seen = new Set<string>();
    for (const path of paths) {
      const html = await (await request.get(path)).text();
      for (const m of html.matchAll(/textures\/([a-z-]+)-(?:desktop|mobile)\.webp/g)) seen.add(m[1]);
      if (/class="[^"]*\bbg-stone\b/.test(html)) seen.add('stone-solid');
    }
    expect(themes.filter((theme) => !seen.has(theme))).toEqual([]);
  });

  test('robots.txt blocks crawlers', async ({ request }) => {
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toMatch(/Disallow:\s*\/\s*$/m);
  });
});
