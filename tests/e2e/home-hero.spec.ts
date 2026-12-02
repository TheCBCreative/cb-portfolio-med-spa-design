import { expect, test } from '@playwright/test';
import { creamTextContrast, openPage, settle } from './helpers';

/* Pause the slideshow and step it with the Web Animations API, so a 28-second loop is
   checked deterministically in well under a second. Every slide shares one clock (same cycle
   length, its own delay), so all are set to the same moment: one full cycle in, plus the
   fraction, which puts every slide past its start delay. */
async function pauseSlideshowAt(page: import('@playwright/test').Page, fraction: number) {
  await page.evaluate((fraction) => {
    for (const a of document.getAnimations()) {
      if (!(a as CSSAnimation).animationName?.startsWith('home-hero-')) continue;
      const cycle = Number(a.effect?.getTiming().duration ?? 0);
      a.pause();
      a.currentTime = cycle * (1 + fraction);
    }
  }, fraction);
}

test.describe('home hero', () => {
  test('the crossfade never dips to the dark background', async ({ page }) => {
    await openPage(page, '/');
    const slides = page.locator('.home-hero-slide');
    await expect(slides.first()).toBeVisible();
    for (let step = 0; step <= 100; step++) {
      await pauseSlideshowAt(page, step / 100);
      // Composite the slides top to bottom: 1 means the photo fully covers the dark hero background.
      const coverage = await page.evaluate(() => {
        const s = [...document.querySelectorAll<HTMLElement>('.home-hero-slide')].map((el) => ({
          o: Number(getComputedStyle(el).opacity),
          z: Number(getComputedStyle(el).zIndex) || 0,
        }));
        s.sort((a, b) => a.z - b.z);
        return s.reduce((cov, x) => x.o + cov * (1 - x.o), 0);
      });
      expect(coverage, `at ${step}% of the loop`).toBeGreaterThan(0.99);
    }
  });

  test('the scrim sits above every slide', async ({ page }) => {
    await openPage(page, '/');
    for (const step of [0, 0.3, 0.6, 0.9]) {
      await pauseSlideshowAt(page, step);
      const { scrim, topSlide } = await page.evaluate(() => ({
        scrim: Number(getComputedStyle(document.querySelector('.home-hero-vignette')!).zIndex),
        topSlide: Math.max(
          ...[...document.querySelectorAll('.home-hero-slide')].map((el) => Number(getComputedStyle(el).zIndex) || 0),
        ),
      }));
      expect(scrim).toBeGreaterThan(topSlide);
    }
  });

  test('hero and info-strip text meets WCAG AA over every slide', async ({ page }) => {
    test.slow(); // samples pixels on every slide, which runs long on a busy machine
    await openPage(page, '/');
    await settle(page);
    const count = await page.locator('.home-hero-slide').count();
    for (let i = 1; i <= count; i++) {
      const show = await page.addStyleTag({
        // The fixed demo badge can sit over the strip on a short screen; it's an overlay, not the
        // background the text is read against, so it's hidden while measuring.
        content: `.home-hero-slide, .home-hero-slide img { animation: none !important; }
          .home-hero-slide { opacity: 0 !important; } .home-hero-slide:nth-child(${i}) { opacity: 1 !important; }
          .demo-badge { visibility: hidden !important; }`,
      });
      const results = [
        ...(await creamTextContrast(page, '.home-hero', [
          '.home-hero-eyebrow',
          '#home-hero-heading',
          '.home-hero-body',
          '.home-hero-link',
        ])),
        ...(await creamTextContrast(page, '.home-info-strip', ['.home-info-strip-label', '.home-info-strip-value'])),
      ];
      expect(results.length).toBeGreaterThan(0);
      for (const r of results) {
        expect(r.ratio, `slide ${i}: ${r.label}`).toBeGreaterThanOrEqual(r.large ? 3 : 4.5);
      }
      await show.evaluate((el) => (el as Element).remove());
    }
  });

  test('with reduced motion the slideshow holds still', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await openPage(page, '/');
    const running = await page.evaluate(
      () => document.getAnimations().filter((a) => (a as CSSAnimation).animationName?.startsWith('home-hero-')).length,
    );
    expect(running).toBe(0);
    await expect(page.locator('.home-hero-slide').first()).toHaveCSS('opacity', '1');
    await context.close();
  });
});
