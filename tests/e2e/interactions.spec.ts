import { expect, test } from '@playwright/test';
import { isFullyInViewport, openPage, settle } from './helpers';

test.describe('booking', () => {
  test('booking buttons open the demo notice instead of a real booking widget', async ({ page }) => {
    await openPage(page, '/');
    // The hero's own button: on the home page the header's Book waits until this one scrolls away.
    await page.locator('[data-hero-cta] a[href$="#book-now"]').click();
    const dialog = page.getByRole('dialog', { name: 'Booking is off in this demo' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test("on the home page, the header's Book appears only once the hero's button has scrolled away", async ({
    page,
  }) => {
    await openPage(page, '/');
    const headerBook = page.locator('.header-cta');
    await expect(headerBook).toBeHidden();
    await page
      .locator('[data-hero-cta]')
      .evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().bottom + window.scrollY + 10));
    await expect(headerBook).toBeVisible();
  });

  test("the header's Book is hidden on the home page from the first frame, not after the script runs", async ({
    browser,
    baseURL,
  }) => {
    // Regression: it showed, then vanished once the script ran. With no script at all it must already
    // be hidden on the home page, and still shown on a page without a hero booking button.
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('.header-cta')).toBeHidden();
    await page.goto('/about/');
    await expect(page.locator('.header-cta')).toBeVisible();
    await context.close();
  });
});

test.describe('site menu', () => {
  test('opens and closes from the keyboard, returning focus to the toggle', async ({ page }) => {
    await openPage(page, '/');
    const toggle = page.locator('[data-nav-toggle]');
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(
      page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Hair & Scalp' }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
  });
});

test.describe('services', () => {
  test('"All <service> concerns" opened from /services goes to that service page', async ({ page, isMobile }) => {
    // Regression: it used to go back to /services, because the concern views there are borrowed.
    test.skip(isMobile, 'covered on desktop; phones open the same view');
    await openPage(page, '/services/');
    await page
      .locator('a[data-services-overview-tile][href$="/concerns/lips"]')
      .locator('visible=true')
      .first()
      .click();
    await expect(page).toHaveURL(/\/services\/injectables\/concerns\/lips\/?$/);
    const back = page.locator('[data-concern-view].is-active [data-concern-view-back]').first();
    await expect(back).toHaveText(/All Injectables concerns/);
    await back.click();
    await expect(page).toHaveURL(/\/services\/injectables\/?$/);
  });

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1280, height: 720 },
    { width: 1000, height: 700 },
  ]) {
    test(`the "Where would you like to start?" dialog shows its consult button without scrolling at ${viewport.width}×${viewport.height}`, async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, 'desktop layout');
      await page.setViewportSize(viewport);
      await openPage(page, '/services/');
      await page.locator('a[data-services-overview-tile][data-shared-concern]').locator('visible=true').first().click();
      const dialog = page.locator('dialog[data-shared-concern-modal][open]');
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('.shared-concern-modal-routes > li')).toHaveCount(2);
      // Side-by-side tiles, not rows.
      const [a, b] = await dialog
        .locator('.shared-concern-modal-routes > li')
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
      expect(Math.abs(a - b)).toBeLessThan(2);
      expect(
        await isFullyInViewport(
          dialog.locator('.shared-concern-modal-consult a, .shared-concern-modal-consult button').first(),
        ),
      ).toBe(true);
      // Regression: the dialog stretched past its marble panel, leaving a plain strip at the bottom.
      const gap = await dialog.evaluate((el) => {
        const panel = el.querySelector('.shared-concern-modal-panel')!;
        return el.scrollHeight - (panel as HTMLElement).offsetHeight;
      });
      expect(gap).toBeLessThan(1);
    });
  }

  test('on phones, a treatment panel puts its eyebrow beside the close button and shows no scroll cue when it fits', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'phone layout');
    await openPage(page, '/services/injectables/');
    await page.evaluate(() =>
      document.querySelector<HTMLElement>('[data-concern-view-open="lips-lip-filler"]')?.click(),
    );
    const panel = page.locator('#lips-lip-filler');
    await expect(panel).toBeVisible();
    const close = await panel.locator('.concern-view-panel-close').boundingBox();
    // Regression: the eyebrow's box ran under the X, and on iPhones it took the X's taps.
    const eyebrow = (await panel.locator('.concern-view-panel-eyebrow').boundingBox())!;
    expect(Math.abs(eyebrow.y - close!.y)).toBeLessThan(2);
    expect(eyebrow.x + eyebrow.width).toBeLessThanOrEqual(close!.x + 1);
    const fits = await panel.evaluate((el) => el.scrollHeight - el.clientHeight <= 32);
    if (fits) await expect(panel.locator('.concern-view-panel-hint')).toHaveClass(/is-end/);
    // The concern page's own cue sits behind the panel and must not show through it.
    await expect(page.locator('[data-concern-view].is-active > .concern-view-hint')).toHaveCSS('opacity', '0');
  });
});

test.describe('in-site navigation', () => {
  test("waits for the next page's hero photo, so it never shows its dark backdrop first", async ({ page }) => {
    // Regression: the page swapped in as soon as its HTML arrived and the photo popped in after.
    await page.route(/\.(avif|webp)(\?|$)/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 300)); // a phone-ish connection
      await route.continue();
    });
    await openPage(page, '/');
    await page.evaluate(() => {
      const w = window as unknown as { __heroReady: boolean | null };
      w.__heroReady = null;
      document.addEventListener(
        'astro:after-swap',
        () => (w.__heroReady = document.querySelector<HTMLImageElement>('.service-hero img')?.complete ?? false),
        { once: true },
      );
      document.querySelector<HTMLAnchorElement>('a[href^="/services/injectables"]')!.click();
    });
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __heroReady: boolean | null }).__heroReady), {
        timeout: 20_000, // the swap waits for the photo, and a slow runner takes its time
      })
      .toBe(true);
  });
});

test.describe('arriving on a page', () => {
  // Rule: nothing the script does after the first paint may move the page (a class that shows or hides
  // something in flow, or resizes it, reads as a jump). Measured with the layout-shift API, so Chrome only.
  const shiftsAfterArrival = async (page: import('@playwright/test').Page, arrive: () => Promise<void>) => {
    await page.evaluate(() => {
      (window as unknown as { __shift: number }).__shift = 0;
      document.addEventListener(
        'astro:page-load',
        () => {
          (window as unknown as { __shift: number }).__shift = 0;
          new PerformanceObserver((list) =>
            list.getEntries().forEach((e) => {
              const entry = e as PerformanceEntry & { value: number; hadRecentInput: boolean };
              if (!entry.hadRecentInput) (window as unknown as { __shift: number }).__shift += entry.value;
            }),
          ).observe({ type: 'layout-shift' });
        },
        { once: true },
      );
    });
    await arrive();
    await page.waitForTimeout(2000);
    return page.evaluate(() => (window as unknown as { __shift: number }).__shift);
  };

  for (const target of ['/services/', '/services/injectables/', '/about/', '/memberships/', '/']) {
    test(`by an in-site link, ${target} doesn't move once it has appeared`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'the layout-shift API is Chrome only');
      await openPage(page, target === '/' ? '/about/' : '/');
      const shift = await shiftsAfterArrival(page, async () => {
        await page.evaluate((t) => {
          const link = [...document.querySelectorAll<HTMLAnchorElement>('a[href]')].find(
            (a) => a.getAttribute('href')!.replace(/\/$/, '') === t.replace(/\/$/, ''),
          );
          link!.click();
        }, target);
        await page.waitForURL((url) => url.pathname.replace(/\/$/, '') === target.replace(/\/$/, ''));
      });
      expect(shift).toBeLessThan(0.01);
    });
  }
});

test.describe('the global reveal rule', () => {
  /* Walks the page to its end in steps (so every block crosses the reveal line), then waits for the
     reveals themselves. Instant scrolling and no fixed step count or pause: the page scrolls smoothly
     by default, and on a slow machine a fixed number of animated steps stopped short of the footer. */
  const settleAtBottom = async (page: import('@playwright/test').Page) => {
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            // Move on only once everything in the reveal zone has started, so a stalled frame on a
            // slow machine can't carry a block past the screen before its reveal fires.
            const waiting = [...document.querySelectorAll('.reveal, .reveal-row > *, .rv')].some((el) => {
              const box = el.getBoundingClientRect();
              const inZone = box.height > 4 && box.top < innerHeight * 0.85 && box.bottom > 0;
              return (
                inZone && !el.matches('.is-in-view, .is-in') && !el.closest('[hidden], dialog, [data-concern-view]')
              );
            });
            if (waiting) return false;
            const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
            if (!atEnd) window.scrollBy({ top: innerHeight * 0.6, behavior: 'instant' });
            return atEnd;
          }),
        { intervals: [100], timeout: 30_000 },
      )
      .toBe(true);
    // The footer is the last thing to reveal: wait for it to start and to land. If it never does, the
    // assertions that follow say what was left.
    await page
      .waitForFunction(
        () => {
          const footer = document.querySelector('footer')!;
          const started = [...footer.querySelectorAll('.reveal')].every((el) => el.classList.contains('is-in-view'));
          return started && footer.getAnimations({ subtree: true }).every((a) => a.playState !== 'running');
        },
        undefined,
        { timeout: 15_000 },
      )
      .catch(() => {});
  };
  // The rule's promise: every content block is covered by a reveal, and every reveal has played once
  // scrolled past. (What a component then does with its own parts, like a caption shown on hover, is
  // its business.)
  const unrevealed = (page: import('@playwright/test').Page) =>
    page.evaluate(() => {
      const managed = '.reveal, .reveal-row > *, .rv, [class*="load-fade"], [data-reveal="off"]';
      const laidOut = (el: Element) => {
        const box = el.getBoundingClientRect();
        return box.width > 4 && box.height > 4 && !el.closest('[hidden], dialog, [data-concern-view], header');
      };
      const uncovered = [
        ...document.querySelectorAll(
          'main :is(h2, h3, p, li, img, blockquote, .cta, a, input, svg), footer :is(h2, p, img, .cta, a, svg)',
        ),
      ]
        .filter((el) => laidOut(el) && !el.closest(managed))
        .map((el) => `not covered: ${el.tagName.toLowerCase()}.${el.className}`);
      const unplayed = [...document.querySelectorAll('.reveal, .reveal-row > *, .rv')]
        .filter((el) => laidOut(el) && !el.matches('.is-in-view, .is-in'))
        .map((el) => `never revealed: ${el.tagName.toLowerCase()}.${el.className}`);
      return [...uncovered, ...unplayed];
    });

  for (const path of [
    '/',
    '/about/',
    '/services/injectables/',
    '/memberships/',
    '/blog/building-a-simple-skincare-routine/',
  ]) {
    test(`on ${path}, every content block, footer included, has revealed once scrolled through`, async ({ page }) => {
      await openPage(page, path);
      expect(await page.locator('footer .reveal').count()).toBeGreaterThan(0);
      await settleAtBottom(page);
      expect(await unrevealed(page)).toEqual([]);
    });
  }

  test('after an in-site navigation, the page still reveals (the js marker survives the swap)', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'navigation is the same on phones');
    await openPage(page, '/');
    // An in-site link, followed the way a visitor would (ClientRouter swaps the page, no full load).
    await page.evaluate(() => document.querySelector<HTMLAnchorElement>('a[href^="/memberships"]')!.click());
    await expect(page).toHaveURL(/\/memberships\/?$/);
    await expect(page.locator('html')).toHaveClass(/\bjs\b/);
    expect(await page.locator('footer .reveal').count()).toBeGreaterThan(0);
    await settleAtBottom(page);
    expect(await unrevealed(page)).toEqual([]);
  });
});

test.describe('scroll reveals', () => {
  for (const path of ['/', '/about/', '/services/', '/services/injectables/', '/memberships/', '/blog/']) {
    test(`on ${path}, nothing that reveals also transitions its own opacity or position`, async ({ page }) => {
      // Rule: the reveal (an animation, animations.css) and any hover or state effect live on separate
      // elements. When both drove one element's opacity or transform, it blinked on iPhones.
      await openPage(page, path);
      const clashes = await page.evaluate(() =>
        [...document.querySelectorAll('.reveal, .reveal-row > *, .rv')].flatMap((el) => {
          const cs = getComputedStyle(el);
          const durations = cs.transitionDuration.split(',').map((d) => parseFloat(d));
          return cs.transitionProperty
            .split(',')
            .map((prop, i) => [prop.trim(), durations[i] ?? durations[0]] as const)
            .filter(([prop, dur]) => dur > 0 && ['all', 'opacity', 'transform', 'translate', 'scale'].includes(prop))
            .map(([prop]) => `${el.className} (${prop})`);
        }),
      );
      expect(clashes).toEqual([]);
    });
  }
});

test.describe('service tiles on load', () => {
  test('start hidden in the HTML, so the script never hides tiles that were already showing', async ({ request }) => {
    // Regression: the script added the hidden state after load, so tiles on screen flashed off and back.
    const html = await (await request.get('/services/')).text();
    const tiles = html.match(/<li class="services-overview-tile-item[^"]*"/g) ?? [];
    expect(tiles.length).toBeGreaterThan(0);
    for (const tile of tiles) expect(tile).toContain(' rv"');
  });

  test('are still visible without JavaScript', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await page.goto('/services/');
    await expect(page.locator('.services-overview-tile-item:not([hidden])').first()).toHaveCSS('opacity', '1');
    await context.close();
  });
});

test.describe('sideways strips on phones', () => {
  for (const [path, strip] of [
    ['/', '.home-instagram-grid'],
    ['/services/', '.services-overview-tab-row'],
  ]) {
    test(`${strip} on ${path} scrolls sideways only, and holds still on load`, async ({ page, isMobile }) => {
      // Regressions: a swipe could drag these strips up and down by the few px their contents
      // overhang, and the services tabs slid sideways on load as a "more this way" hint.
      test.skip(!isMobile, 'phone layout');
      await openPage(page, path);
      const row = page.locator(strip);
      await expect(row).toHaveCSS('overflow-y', 'hidden');
      await page.waitForTimeout(1600);
      expect(await row.evaluate((el) => el.scrollLeft)).toBe(0);
    });
  }
});

test.describe('a treatment panel after a refresh', () => {
  test('keeps its eyebrow and close button above the top fade on phones', async ({ page, isMobile }) => {
    // Regression: the panel's entrance left a transform behind, making it its own layer, so the fade
    // (which sits between the content and the top row) painted over the eyebrow and the X.
    test.skip(!isMobile, 'phone layout');
    await openPage(page, '/services/injectables/lip-filler/');
    const inner = page.locator('#lips-lip-filler .concern-view-panel-inner');
    await expect(inner).toBeVisible();
    await expect.poll(() => inner.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
  });
});

test.describe('closing a treatment card', () => {
  const activeIsCard = (page: import('@playwright/test').Page) =>
    page.evaluate(() => document.activeElement?.matches('[data-concern-view-open="lips-lip-filler"]') ?? false);

  test('after a tap, the card is not left focused (its outline made it look still open)', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'touch');
    await openPage(page, '/services/injectables/concerns/lips/');
    const card = page.locator('[data-concern-view].is-active a[data-concern-view-open="lips-lip-filler"]');
    await card.tap();
    const panel = page.locator('#lips-lip-filler');
    await expect(panel).toBeVisible();
    await panel.locator('.concern-view-panel-close').tap();
    await expect(panel).toBeHidden();
    await expect(card).toHaveAttribute('aria-expanded', 'false');
    await page.waitForTimeout(800); // the card's turn-back finishes before focus would move
    expect(await activeIsCard(page)).toBe(false);
  });

  test('after closing from the keyboard, focus returns to the card', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard');
    await openPage(page, '/services/injectables/concerns/lips/');
    const card = page.locator('[data-concern-view].is-active a[data-concern-view-open="lips-lip-filler"]');
    await card.focus();
    await page.keyboard.press('Enter');
    const panel = page.locator('#lips-lip-filler');
    await expect(panel).toBeVisible();
    await panel.locator('.concern-view-panel-close').focus();
    await page.keyboard.press('Enter');
    await expect(panel).toBeHidden();
    await expect.poll(() => activeIsCard(page)).toBe(true);
  });
});

test.describe('home hero', () => {
  test('every slide has its photo after arriving by an in-site link, not just on a fresh load', async ({ page }) => {
    // Regression: the later slides waited in <noscript>, which Astro's router deletes on in-site
    // navigation, so slides 2-4 came up empty. They wait in a <template> now.
    await openPage(page, '/about/');
    await page.evaluate(() => document.querySelector<HTMLAnchorElement>('a[href="/"]')!.click());
    await expect(page).toHaveURL(/\/$/);
    const slides = page.locator('[data-home-hero] .home-hero-slide');
    await expect.poll(() => slides.evaluateAll((els) => els.filter((el) => !el.querySelector('img')).length)).toBe(0);
    await expect(page.locator('[data-home-hero]')).toHaveClass(/is-playing/, { timeout: 15_000 });
  });

  test('holds on the first photo until every slide photo has loaded, then plays', async ({ page }) => {
    // Regression: on a slow connection it faded to slides whose photos hadn't arrived, leaving an
    // empty green hero. Hold every photo back and the slideshow must wait, not run.
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(/\/_cascade\/[^/]+\.(avif|webp)/, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/', { waitUntil: 'commit' });
    const hero = page.locator('[data-home-hero]');
    await expect(hero).toBeVisible();
    await page.waitForTimeout(1500);
    await expect(hero).not.toHaveClass(/is-playing/);
    const states = await page
      .locator('.home-hero-slide')
      .evaluateAll((els) => els.map((el) => el.getAnimations()[0]?.playState));
    expect(states.every((state) => state === 'paused')).toBe(true);
    release();
    await expect(hero).toHaveClass(/is-playing/, { timeout: 15_000 });
  });

  test('the later slides load in and their photo zoom runs on the same clock as their fade', async ({ page }) => {
    await openPage(page, '/');
    const slides = page.locator('.home-hero-slide');
    await expect(page.locator('.home-hero-slide img')).toHaveCount(await slides.count());
    const worstOffset = () =>
      slides.evaluateAll((els) =>
        Math.max(
          ...els.map((slide) => {
            const named = (el: Element, name: string) =>
              el.getAnimations().find((a) => a instanceof CSSAnimation && a.animationName === name);
            const fade = named(slide, 'home-hero-fade');
            const zoom = named(slide.querySelector('img')!, 'home-hero-zoom');
            return Math.abs(Number(zoom?.startTime) - Number(fade?.startTime));
          }),
        ),
      );
    await expect.poll(worstOffset).toBeLessThan(1);
  });
});

test.describe('header', () => {
  test('shows the brand mark beside the wordmark on wider screens and drops it on phones', async ({
    page,
    isMobile,
  }) => {
    await openPage(page, '/');
    const mark = page.locator('.header-mark');
    if (isMobile) await expect(mark).toBeHidden();
    else await expect(mark).toBeVisible();
  });
});

test.describe('home page on phones', () => {
  test('Instagram is one swipeable, keyboard-reachable row', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone layout');
    await openPage(page, '/');
    await settle(page);
    const grid = page.locator('.home-instagram-grid');
    await grid.scrollIntoViewIfNeeded();
    const rows = await grid
      .locator('> li')
      .evaluateAll((els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().top))).size);
    expect(rows).toBe(1);
    const { scrollWidth, clientWidth } = await grid.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }));
    expect(scrollWidth).toBeGreaterThan(clientWidth);
    await expect(grid).toHaveAttribute('tabindex', '0');
  });
});

test.describe('demo badge', () => {
  test('at the end of the page it sits below the footer text, not on it', async ({ page }) => {
    await openPage(page, '/about/');
    // Late images can still grow the page after the jump, so keep going until the end stays put.
    await expect
      .poll(() =>
        page.evaluate(() => {
          window.scrollTo(0, document.documentElement.scrollHeight);
          return Math.abs(window.scrollY + window.innerHeight - document.documentElement.scrollHeight) < 2;
        }),
      )
      .toBe(true);
    // The footer reveals (fades and rises), so measure once every block has started and landed:
    // before its reveal starts, a block still sits lower, in its hidden starting position.
    await page.waitForFunction(() => {
      const footer = document.querySelector('footer')!;
      const started = [...footer.querySelectorAll('.reveal')].every((el) => el.classList.contains('is-in-view'));
      const landed = footer.getAnimations({ subtree: true }).every((animation) => animation.playState !== 'running');
      return started && landed;
    });
    const badge = await page.locator('.demo-badge').boundingBox();
    const overlaps = await page.locator('.footer-bottom *').evaluateAll(
      (els, b) =>
        els
          .filter((el) => el.childElementCount === 0 && el.textContent?.trim())
          .some((el) => {
            const r = el.getBoundingClientRect();
            return r.left < b.x + b.width && r.right > b.x && r.top < b.y + b.height && r.bottom > b.y;
          }),
      badge!,
    );
    expect(overlaps).toBe(false);
  });
});

test.describe('FAQ', () => {
  /* Park a closed question at the foot of the screen, open it, and read where its answer lands once
     scrolling stops. The glide starts a frame after the click, so when the page should move this
     waits for it to start before waiting for it to settle; otherwise a slow machine reads "still"
     before it has begun. When it shouldn't move, it allows a full second for any stray scroll. */
  async function openQuestionAtFold(page: import('@playwright/test').Page, gapBelow: number, moves: boolean) {
    await openPage(page, '/faq/');
    await settle(page);
    const item = page.locator('details.faq-list-item').nth(2);
    await item.evaluate((el, gap) => {
      const summary = el.querySelector('summary')!.getBoundingClientRect();
      window.scrollBy({ top: summary.bottom - (innerHeight - gap), behavior: 'instant' });
    }, gapBelow);
    const before = await page.evaluate(() => scrollY);
    await item.locator('summary').click();
    await expect(item).toHaveAttribute('open', '');
    if (moves) await expect.poll(() => page.evaluate(() => scrollY)).not.toBe(before);
    else await page.waitForTimeout(1000);
    let last = -1;
    await expect
      .poll(async () => {
        const y = await page.evaluate(() => scrollY);
        const still = y === last;
        last = y;
        return still;
      })
      .toBe(true);
    const box = await item.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return {
        top: r.top,
        bottom: r.bottom,
        header: document.querySelector('[data-nav]')!.getBoundingClientRect().bottom,
      };
    });
    return { box, scrolled: (await page.evaluate(() => scrollY)) - before };
  }

  test('an answer opened near the bottom of the screen eases fully into view below the header', async ({ page }) => {
    const { box, scrolled } = await openQuestionAtFold(page, 8, true);
    expect(scrolled).toBeGreaterThan(0);
    expect(box.bottom).toBeLessThanOrEqual(page.viewportSize()!.height);
    expect(box.top).toBeGreaterThanOrEqual(box.header);
  });

  test('an answer that already fits on screen does not move the page', async ({ page }) => {
    const { scrolled } = await openQuestionAtFold(page, page.viewportSize()!.height / 2, false);
    expect(scrolled).toBe(0);
  });
});
