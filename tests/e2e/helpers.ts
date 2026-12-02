import type { Locator, Page } from '@playwright/test';

/* Open a page and wait until it is ready to use: the router starts each page's scripts after
   the browser's load event, so wait for the network to settle and the web fonts to load. */
export async function openPage(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
}

/* Text over photos and textures: axe can't judge it, so we measure. Hide the text, screenshot
   the viewport, and take the 90th-percentile luminance behind each text box (bright spots
   count, a few stray pixels don't). Returns the cream-text contrast ratio per box. */
const CREAM = [0xf4, 0xf2, 0xee] as const;

export interface TextContrast {
  label: string;
  ratio: number;
  large: boolean;
}

export async function creamTextContrast(page: Page, scope: string, textSelectors: string[]): Promise<TextContrast[]> {
  const boxes = await page.evaluate(
    ({ scope, textSelectors }) =>
      textSelectors.flatMap((sel) =>
        [...document.querySelectorAll<HTMLElement>(`${scope} ${sel}`)]
          .filter((el) => el.getClientRects().length && el.textContent?.trim())
          .map((el) => {
            const r = el.getBoundingClientRect();
            return {
              label: sel,
              x: r.x,
              y: r.y,
              w: r.width,
              h: r.height,
              large: parseFloat(getComputedStyle(el).fontSize) >= 24,
            };
          })
          .filter((b) => b.y < innerHeight && b.y + b.h > 0),
      ),
    { scope, textSelectors },
  );

  const hide = await page.addStyleTag({
    content: `${scope} * { color: transparent !important; text-shadow: none !important; }`,
  });
  const png = await page.screenshot({ scale: 'css' });
  await hide.evaluate((el) => (el as Element).remove());

  return page.evaluate(
    async ({ b64, boxes, cream }) => {
      const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const canvas = new OffscreenCanvas(img.width, img.height);
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      const lum = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const lc = lum(cream[0], cream[1], cream[2]);
      return boxes.map((b) => {
        const x = Math.max(0, Math.floor(b.x));
        const y = Math.max(0, Math.floor(b.y));
        const w = Math.max(1, Math.min(img.width - x, Math.ceil(b.w)));
        const h = Math.max(1, Math.min(img.height - y, Math.ceil(b.h)));
        const { data } = ctx.getImageData(x, y, w, h);
        const ls: number[] = [];
        for (let i = 0; i < data.length; i += 8) ls.push(lum(data[i], data[i + 1], data[i + 2]));
        ls.sort((a, c) => a - c);
        return { label: b.label, large: b.large, ratio: (lc + 0.05) / (ls[Math.floor(ls.length * 0.9)] + 0.05) };
      });
    },
    { b64: png.toString('base64'), boxes, cream: CREAM },
  );
}

/* Freeze entrance animations so measurements see the settled page. */
export async function settle(page: Page) {
  await page.addStyleTag({
    content: `.load-fade-in, .home-hero-wipe, .reveal, .reveal-row > * {
      animation: none !important; transition: none !important; opacity: 1 !important;
      transform: none !important; filter: none !important; -webkit-mask: none !important; mask: none !important; }`,
  });
}

export async function isFullyInViewport(locator: Locator): Promise<boolean> {
  return locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
  });
}
