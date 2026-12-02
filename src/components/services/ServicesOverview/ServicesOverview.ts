/* ServicesOverview behavior: the service-tab filter (the search field is components/services/ServiceSearch). */

import { revealTiles } from '../../../lib/interaction/tile-reveal';
import { nudgeTabs } from '../../../lib/interaction/tab-nudge';
import { watchTabInk } from '../../../lib/interaction/tab-ink';
import { watchTabFade } from '../../../lib/interaction/tab-fade';

/* Coming back to this page (the X or Back on a concern page) shows the tab you left, not "All". */
const TAB_KEY = 'so:tab';
let lastDirection = '';
document.addEventListener('astro:before-preparation', (e) => {
  lastDirection = (e as Event & { direction?: string }).direction ?? '';
});
const readTab = () => {
  try {
    return sessionStorage.getItem(TAB_KEY);
  } catch {
    return null;
  }
};
const saveTab = (slug: string) => {
  try {
    sessionStorage.setItem(TAB_KEY, slug);
  } catch {
    /* private window: the tab simply isn't remembered */
  }
};

function initTabs(root: HTMLElement) {
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-services-overview-filter]'));
  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-services-overview-group]'));
  const go = root.querySelector<HTMLAnchorElement>('[data-services-overview-go]');
  const intro = root.querySelector<HTMLElement>('[data-services-overview-intro]');
  const tileList = root.querySelector<HTMLElement>('[data-services-overview-tiles]');
  const blurbs = Array.from(root.querySelectorAll<HTMLElement>('[data-services-overview-blurb]'));

  let stopReveal: () => void = () => {};

  const tabRow = root.querySelector<HTMLElement>('[data-services-overview-tab-row]');
  const moveInk = watchTabInk(tabRow, () => buttons.find((b) => b.getAttribute('aria-pressed') === 'true'));

  const select = (slug: string, name: string) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.servicesOverviewFilter === slug)));
    items.forEach((li) => {
      li.hidden = li.dataset.servicesOverviewGroup !== slug;
    });
    stopReveal();
    stopReveal = revealTiles(items.filter((li) => !li.hidden));
    moveInk();
    tileList?.setAttribute('data-services-overview-count', String(items.filter((li) => !li.hidden).length));
    blurbs.forEach((p) => {
      p.hidden = p.dataset.servicesOverviewBlurb !== slug;
    });
    if (intro) intro.hidden = slug === 'all';
    if (go && slug !== 'all') {
      go.href = `/services/${slug}`;
      go.textContent = `Explore all ${name} →`;
      go.dataset.label = go.textContent;
    }
  };

  const showCardsAtTop = () => {
    if (!tileList) return;
    const cs = getComputedStyle(root);
    const pinned =
      (parseFloat(cs.getPropertyValue('--services-overview-top')) || 64) +
      (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--services-overview-stick-h')) || 0);
    const gap = tileList.getBoundingClientRect().top - (pinned + 16);
    if (gap >= 0) return; // already in view below the pinned tabs
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollBy({ top: gap, behavior: reduce ? 'auto' : 'smooth' });
  };

  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      const slug = b.dataset.servicesOverviewFilter ?? 'all';
      saveTab(slug);
      select(slug, b.textContent?.trim() ?? '');
      showCardsAtTop();
    }),
  );

  const remembered = lastDirection === 'back' || lastDirection === 'traverse' ? readTab() : null;
  lastDirection = '';
  const back = buttons.find((b) => b.dataset.servicesOverviewFilter === remembered);
  if (back && remembered !== 'all') select(remembered!, back.textContent?.trim() ?? '');
  stopReveal();
  stopReveal = revealTiles(items.filter((li) => !li.hidden));
  moveInk();
  watchTabFade(tabRow, moveInk);
  nudgeTabs(tabRow, 'services-overview');
}

let stickyCtl: AbortController | undefined;
document.addEventListener('astro:before-swap', () => stickyCtl?.abort());

document.addEventListener(
  'click',
  (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const tile = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[data-services-overview-tile][href]');
    if (!tile || tile.hasAttribute('data-shared-concern')) return;
    const url = new URL(tile.href, location.href);
    if (url.origin !== location.origin || !/^\/services\/[^/]+\/concerns\/[^/]+\/?$/.test(url.pathname)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    import('../ConcernView/host')
      .then(({ openConcernHere }) => openConcernHere(tile, url.pathname.replace(/\/$/, '')))
      .catch(() => false)
      .then((opened) => {
        if (opened) return;
        import('astro:transitions/client')
          .then(({ navigate }) => navigate(url.pathname + url.search))
          .catch(() => location.assign(url.href));
      });
  },
  true,
);

function init() {
  document.querySelectorAll<HTMLElement>('[data-services-overview]').forEach((root) => {
    if (root.classList.contains('services-overview-ready')) return;
    initTabs(root);
    stickyCtl = new AbortController();
    trackStickyHeight(root, stickyCtl.signal);
    root.classList.add('services-overview-ready');
  });
}

document.addEventListener('astro:page-load', init);

/* Publish the pinned controls' height so scroll-padding clears them exactly. */
function trackStickyHeight(root: HTMLElement, signal: AbortSignal) {
  const bar =
    root.querySelector<HTMLElement>('[data-services-overview-sticky]') ??
    root.querySelector<HTMLElement>('[data-services-overview-tabs]');
  if (!bar || typeof ResizeObserver === 'undefined') return;
  const sync = () => {
    const el =
      getComputedStyle(bar).display === 'contents'
        ? root.querySelector<HTMLElement>('[data-services-overview-tabs]')!
        : bar;
    document.documentElement.style.setProperty('--services-overview-stick-h', `${el.offsetHeight}px`);
  };
  // A 1px sentinel just above the controls tells us when they are pinned.
  if (typeof IntersectionObserver !== 'undefined') {
    const top = parseFloat(getComputedStyle(root).getPropertyValue('--services-overview-top')) || 64;
    const sentinel = document.createElement('div');
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.style.cssText = 'height:1px;margin-bottom:-1px;pointer-events:none';
    bar.parentElement?.insertBefore(sentinel, bar);
    const io = new IntersectionObserver(
      ([e]) => root.classList.toggle('is-stuck', !e.isIntersecting && e.boundingClientRect.top < top),
      { rootMargin: `-${top}px 0px 0px 0px`, threshold: 0 },
    );
    io.observe(sentinel);
    signal.addEventListener('abort', () => {
      io.disconnect();
      sentinel.remove();
    });
  }
  const ro = new ResizeObserver(sync);
  ro.observe(bar);
  window.addEventListener('resize', sync, { signal });
  signal.addEventListener('abort', () => {
    ro.disconnect();
    document.documentElement.style.removeProperty('--services-overview-stick-h');
  });
  sync();
}
