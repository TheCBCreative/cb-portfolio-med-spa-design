/* ConcernView behavior: url-driven view switching, group tabs, in-place treatment panels. */

import {
  arriveFromTile,
  calmMotion,
  canFlip,
  isPhone,
  flipOpen as pageFlipOpen,
  flipClose as pageFlipClose,
  shrinkToTile,
} from '../../../lib/interaction/page-flip';
import { revealTiles } from '../../../lib/interaction/tile-reveal';
import { returnFocus } from '../../../lib/interaction/return-focus';
import { watchTabInk } from '../../../lib/interaction/tab-ink';
import { watchTabFade } from '../../../lib/interaction/tab-fade';

/* Not lib/interaction/on-page: init() also runs mid-page, when the services overview (host.ts) adds
   a borrowed view and re-scans, so it keeps its own controller and restarts on demand. It still
   stops everything when the page is left, like onPage. */
let ctrl: AbortController | null = null;
document.addEventListener('astro:before-swap', () => ctrl?.abort());

let hostTile: HTMLElement | null = null;

export const hostApi = { open: (_path: string, _tile: HTMLElement): boolean => false };

/* Re-scan the page for views (host.ts calls this after adding one). */
export function initConcernViews() {
  init();
}

let hostState: unknown = null;

function init() {
  // Drop the document/window listeners of the previous page so they never pile up.
  ctrl?.abort();
  ctrl = new AbortController();
  const { signal } = ctrl;
  // A service page holds its views itself; the services page (host mode) has them added to <main>.
  const hostMode =
    !document.querySelector('[data-service-page]') && !!document.querySelector('[data-services-overview]');
  const sp =
    document.querySelector<HTMLElement>('[data-service-page]') ??
    (hostMode ? document.getElementById('main-content') : null);
  const views = [...document.querySelectorAll<HTMLElement>('[data-concern-view]')];
  if (!sp || !views.length) return;
  // Scripted from here on: the CSS drops its no-JS :target fallback and shows the group tabs.
  sp.classList.add('concern-view-ready');

  const landing = hostMode
    ? document.querySelector<HTMLElement>('[data-services-overview]')
    : document.querySelector<HTMLElement>('[data-service-page-landing]');
  const servicePath = hostMode ? location.pathname : (views[0].dataset.concernViewService ?? location.pathname);
  const landingTitle = sp.dataset.concernViewLandingTitle ?? document.title;
  // A concern or treatment page arrives with its view already open in the HTML.
  const standalone = views.some((v) => v.classList.contains('is-active'));
  // The first sync only reflects what the url already says: no flips, no smooth scrolling.
  let initial = true;

  // Every view and panel carries its own url.
  const byPath = new Map<string, string[]>();
  document.querySelectorAll<HTMLElement>('[data-concern-view-path]').forEach((el) => {
    const k = el.dataset.concernViewPath!;
    byPath.set(k, [...(byPath.get(k) ?? []), el.id]);
  });
  const norm = (p: string) => (p.length > 1 ? p.replace(/\/$/, '') : p);
  const here = () => norm(location.pathname);
  const pathOf = (id: string) => document.getElementById(id)?.dataset.concernViewPath;
  const owns = (p: string) => p === norm(servicePath) || byPath.has(p);
  /* Replace the current entry's url, keeping the router's own history state intact. */
  const setUrl = (url: string) => history.replaceState(history.state, '', url);
  const goToService = () =>
    import('astro:transitions/client')
      .then(({ navigate }) => navigate(servicePath))
      .catch(() => location.assign(servicePath));
  const cameFromSite = ((history.state as { index?: number } | null)?.index ?? 0) > 0;
  let openedHere = false;
  let activeView: HTMLElement | null = null;
  let lastId = '';

  const nav = () => document.querySelector<HTMLElement>('[data-nav]');
  const setNav = (solid: boolean) => {
    const n = nav();
    if (!n) return;
    n.classList.toggle('is-solid', solid);
    if (solid) {
      n.dataset.prevVariant ??= n.dataset.variant ?? '';
      n.dataset.variant = 'solid';
    } else if (n.dataset.prevVariant !== undefined) {
      n.dataset.variant = n.dataset.prevVariant;
      delete n.dataset.prevVariant;
    }
  };

  // Tiles per row: the tiles that share the first tile's top edge.
  const columns = (ul: HTMLElement) => {
    const tiles = [...ul.querySelectorAll<HTMLElement>(':scope > .concern-view-tile-item')];
    if (!tiles.length) return 1;
    const top = Math.round(tiles[0].getBoundingClientRect().top);
    return tiles.filter((x) => Math.round(x.getBoundingClientRect().top) === top).length || 1;
  };

  /* Set while the user closes a panel themselves, so it folds away instead of vanishing. */
  let foldClose = false;

  function fold(p: HTMLElement) {
    const h = p.offsetHeight;
    p.dataset.closing = '1';
    p.style.overflow = 'hidden';
    const done = () => {
      if (p.dataset.closing !== '1') return;
      delete p.dataset.closing;
      p.style.overflow = '';
      p.hidden = true;
    };
    const a = p.animate(
      [
        { height: `${h}px`, opacity: 1 },
        { height: '0px', opacity: 0 },
      ],
      {
        duration: 280,
        easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
      },
    );
    a.onfinish = done;
    a.oncancel = done;
  }

  function flipOpen(tileLi: HTMLElement, panel: HTMLElement, show: () => void) {
    panel.dataset.flip = '1';
    pageFlipOpen(tileLi, panel, show, (h) => tileLi.classList.toggle('is-flip-hidden', h));
  }

  function flipBack(panel: HTMLElement, tileLi: HTMLElement) {
    tileLi.dataset.flipping = '1';
    tileLi.classList.remove('is-flip-hidden'); // the tile shows under the shrinking panel and the panel fades into it
    pageFlipClose(
      panel,
      tileLi,
      () => (panel.hidden = true),
      () => {
        tileLi.classList.remove('is-flip-hidden');
        delete tileLi.dataset.flipping;
        returnFocus(tileLi.querySelector<HTMLElement>('[data-concern-view-open]'));
      },
    );
  }

  function closePanels(view: HTMLElement) {
    view.querySelectorAll<HTMLElement>('[data-concern-view-panel]').forEach((p) => {
      const flipped = p.previousElementSibling as HTMLElement | null;
      if (foldClose && !p.hidden && !calmMotion() && isPhone() && flipped?.classList.contains('is-flip-hidden'))
        flipBack(p, flipped);
      else if (foldClose && !p.hidden && !calmMotion()) fold(p);
      else p.hidden = true;
    });
    view.querySelectorAll<HTMLElement>('.is-flip-hidden:not([data-flipping])').forEach((li) => {
      if (!(foldClose && !calmMotion() && isPhone())) li.classList.remove('is-flip-hidden');
    });
    view.querySelectorAll<HTMLElement>('[data-concern-view-open]').forEach((t) => {
      t.setAttribute('aria-expanded', 'false');
      const cue = t.querySelector<HTMLElement>('[data-concern-view-cue]');
      if (cue) cue.textContent = cue.dataset.cueOpen ?? '';
    });
  }

  function selectTab(view: HTMLElement, i: number, focus = false) {
    view.querySelectorAll<HTMLElement>('[data-concern-view-tab]').forEach((t, n) => {
      const on = n === i;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    // The last tab is "All": every group shows, each with its heading.
    const all = i === view.querySelectorAll('[data-concern-view-tab]').length - 1;
    view.classList.toggle('concern-view-all', all);
    view.querySelectorAll<HTMLElement>('[data-concern-view-group]').forEach((g, n) => (g.hidden = !all && n !== i));
    revealView(view);
    moveTabInk(view);
  }

  // Tiles of the groups now showing rise in as they enter the modal's viewport.
  let stopReveal: () => void = () => {};
  function revealView(view: HTMLElement) {
    stopReveal();
    stopReveal = revealTiles(
      [...view.querySelectorAll<HTMLElement>('.concern-view-tile-item')].filter((li) => !li.closest('[hidden]')),
    );
  }

  const inkMoves = new WeakMap<HTMLElement, () => void>();
  function moveTabInk(view: HTMLElement) {
    const list = view.querySelector<HTMLElement>('[data-concern-view-tabs]');
    if (!list) return;
    const move =
      inkMoves.get(list) ??
      watchTabInk(list, () => list.querySelector<HTMLElement>('[data-concern-view-tab][aria-selected="true"]'), signal);
    inkMoves.set(list, move);
    move();
    watchTabFade(list, move, signal);
  }

  function openPanel(view: HTMLElement, id: string, animate = true) {
    const panel = view.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    if (!panel) return;
    const group = panel.closest<HTMLElement>('[data-concern-view-group]');
    if (group && view.querySelector('[data-concern-view-tab]')) {
      const cur = view.querySelector('[data-concern-view-tab][aria-selected="true"]') as HTMLElement | null;
      if (cur?.dataset.concernViewTab !== 'all') selectTab(view, Number(group.dataset.concernViewGroup));
    }
    closePanels(view);
    const ul = panel.parentElement as HTMLElement;
    const tiles = [...ul.querySelectorAll<HTMLElement>(':scope > .concern-view-tile-item')];
    const tile = tiles.find((t) => t.querySelector(`[data-concern-view-open="${CSS.escape(id)}"]`));
    if (tile) {
      const cols = columns(ul);
      const idx = tiles.indexOf(tile);
      const last = tiles[Math.min(tiles.length - 1, Math.floor(idx / cols) * cols + cols - 1)];
      last.after(panel);
      const a = tile.querySelector<HTMLElement>('[data-concern-view-open]')!;
      a.setAttribute('aria-expanded', 'true');
      const cue = a.querySelector<HTMLElement>('[data-concern-view-cue]');
      if (cue) cue.textContent = cue.dataset.cueClose ?? '';
    }
    panel.getAnimations().forEach((a) => {
      a.onfinish = null;
      a.oncancel = null;
      a.cancel();
    });
    delete panel.dataset.closing;
    delete panel.dataset.flip;
    panel.style.overflow = '';
    const show = () => {
      panel.hidden = false;
      if (isPhone()) {
        // Full page on phones: the panel is fixed over the view, so there is nothing to scroll to.
        panel.scrollTop = 0;
        panel.querySelector<HTMLElement>('.concern-view-panel-title')?.focus({ preventScroll: true });
        requestAnimationFrame(() => updatePanelHint(panel));
        return;
      }
      // Centre the panel in the modal (just below the header when it is taller than the screen).
      const r = panel.getBoundingClientRect();
      const vr = view.getBoundingClientRect();
      const room = view.clientHeight - r.height;
      const top = view.scrollTop + (r.top - vr.top) - (room > 160 ? room / 2 : 112);
      view.scrollTo({ top: Math.max(0, top), behavior: calmMotion() || !animate ? 'auto' : 'smooth' });
      panel.querySelector<HTMLElement>('.concern-view-panel-title')?.focus({ preventScroll: true });
    };
    const tileLi = tile && ul.contains(tile) && panel.previousElementSibling === tile ? tile : null;
    if (tileLi && animate && isPhone() && !calmMotion()) flipOpen(tileLi, panel, show);
    else show();
  }

  /* The X, Esc and the backdrop: close the modal and return to wherever it was opened from. */
  function dismiss() {
    if (
      !openedHere &&
      cameFromSite &&
      activeView &&
      shrinkToTile(activeView, location.pathname + location.hash, () => history.back())
    )
      return;
    if (openedHere || cameFromSite) {
      history.back();
    } else if (standalone) {
      goToService(); // this page is the concern or treatment itself: "close" means the service page
    } else {
      setUrl(servicePath);
      sync();
    }
  }

  /* "All concerns": stay on this service page, showing its concern grid. */
  function showConcerns() {
    if (openedHere) {
      history.back();
    } else if (standalone) {
      goToService();
    } else {
      history.pushState(null, '', servicePath);
      sync();
    }
  }

  /* A feature concern's one treatment shares the concern's url, so a click on its tile
     says which of the two it meant; the next sync() honors that once. */
  let wanted: string | null = null;

  /* The id of the view or panel the url names: its path, else (an old link) its #hash. */
  function currentId() {
    const pick = wanted;
    wanted = null;
    if (pick && pathOf(pick) === here()) return pick;
    const ids = byPath.get(here());
    if (ids)
      return ids.length === 1 ? ids[0] : (ids.find((i) => activeView?.contains(document.getElementById(i))) ?? ids[0]);
    return decodeURIComponent(location.hash.slice(1));
  }

  function sync() {
    const id = currentId();
    const view = views.find((v) => id === v.id || id.startsWith(v.id + '-')) ?? null;
    if (view) {
      // An old #hash link: show the real url instead.
      const real = pathOf(id);
      if (real && here() !== real && !byPath.has(here())) setUrl(real);
    }
    const title = (view && document.getElementById(id)?.dataset.concernViewDocTitle) || landingTitle;
    if (document.title !== title) document.title = title;

    if (view !== activeView) {
      const prev = activeView;
      const tileFor = (vid: string | null) =>
        !vid
          ? null
          : hostMode
            ? hostTile?.isConnected
              ? hostTile
              : null
            : document.querySelector<HTMLElement>(`a[data-concern-view-target="${CSS.escape(vid)}"]`);
      const onScreen = (t: HTMLElement | null) => {
        const r = t?.getBoundingClientRect();
        return !!t && !!r && r.width > 0 && r.bottom > 0 && r.top < innerHeight;
      };
      activeView = view;

      const enter = () => {
        prev?.classList.remove('is-active');
        view?.classList.add('is-active');
        setNav(!!view);
        if (!view) {
          openedHere = false;
          document
            .querySelectorAll<HTMLElement>('a[data-concern-view-target], a[data-services-overview-tile]')
            .forEach((t) => (t.style.visibility = ''));
        }
        if (landing) landing.inert = !!view;
        if (view) {
          closePanels(view);
          if (view.querySelector('[data-concern-view-tab]')) selectTab(view, 0);
          else revealView(view);
          view.scrollTop = 0;
          view.classList.remove('is-scrolled', 'is-titled');
          updateHint(view);
          if (id === view.id)
            view.querySelector<HTMLElement>('[data-concern-view-title]')?.focus({ preventScroll: true });
        }
      };
      const refocusTile = () => {
        if (!lastId) return;
        const tile = tileFor(lastId);
        const r = tile?.getBoundingClientRect();
        if (tile && r && (r.bottom < 0 || r.top > innerHeight))
          tile.scrollIntoView({ block: 'center', behavior: 'auto' });
        returnFocus(tile);
      };

      const openTile = view && !prev && !initial && canFlip() ? tileFor(view.id) : null;
      const closeTile = prev && !view && canFlip() ? tileFor(prev.id) : null;
      if (view && openTile && onScreen(openTile)) {
        // Phones: the landing tile turns over and expands into the concern's page.
        pageFlipOpen(openTile, view, enter, (h) => (openTile.style.visibility = h ? 'hidden' : ''));
      } else if (prev && closeTile) {
        if (!onScreen(closeTile)) closeTile.scrollIntoView({ block: 'center', behavior: 'auto' });
        openedHere = false;
        setNav(false);
        if (landing) landing.inert = false;
        document
          .querySelectorAll<HTMLElement>('a[data-concern-view-target], a[data-services-overview-tile]')
          .forEach((t) => (t.style.visibility = ''));
        pageFlipClose(
          prev,
          closeTile,
          () => {
            prev.classList.remove('is-active');
          },
          () => returnFocus(closeTile),
        );
      } else {
        enter();
        if (!view) refocusTile();
      }
    }
    if (view && id !== view.id) openPanel(view, id, !initial);
    else if (view) closePanels(view);
    if (view) lastId = view.id;
  }

  /* Show the scroll cue only while there is more below the fold. */
  const updateHint = (view: HTMLElement) => {
    // :scope > — the treatment panels inside the view carry their own cues.
    const hint = view.querySelector<HTMLElement>(':scope > .concern-view-hint');
    if (!hint) return;
    const more = view.scrollHeight - view.scrollTop - view.clientHeight > 32;
    hint.classList.toggle('is-end', !more);
  };

  const updatePanelHint = (panel: HTMLElement) => {
    const hint = panel.querySelector<HTMLElement>('.concern-view-panel-hint');
    if (!hint) return;
    hint.classList.toggle('is-end', !isPhone() || panel.scrollHeight - panel.scrollTop - panel.clientHeight <= 32);
  };

  views.forEach((view) => {
    // Re-checked on scroll and whenever a panel or its content changes size (it opens mid-animation,
    // so a check at open time alone can leave the cue up on a panel that fits the screen).
    const panelRo =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            entries.forEach((entry) => {
              const panel = (entry.target as HTMLElement).closest<HTMLElement>('[data-concern-view-panel]');
              if (panel) updatePanelHint(panel);
            });
          })
        : null;
    if (panelRo) signal.addEventListener('abort', () => panelRo.disconnect());
    view.querySelectorAll<HTMLElement>('[data-concern-view-panel]').forEach((panel) => {
      panel.addEventListener('scroll', () => updatePanelHint(panel), { passive: true, signal });
      panel.addEventListener('animationend', () => updatePanelHint(panel), { signal });
      panelRo?.observe(panel);
      const inner = panel.querySelector('.concern-view-panel-inner');
      if (inner) panelRo?.observe(inner);
    });
    view.addEventListener(
      'scroll',
      () => {
        updateHint(view);
        view.classList.toggle('is-scrolled', view.scrollTop > 8);
        const h = view.querySelector<HTMLElement>('[data-concern-view-title]');
        view.classList.toggle('is-titled', !!h && h.getBoundingClientRect().bottom < 96);
      },
      { passive: true, signal },
    );
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => updateHint(view));
      ro.observe(view);
      const page = view.querySelector('.concern-view-page');
      if (page) ro.observe(page);
      signal.addEventListener('abort', () => ro.disconnect());
    }
    // Panels toggle without adding history entries.
    view.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-concern-view-open], [data-concern-view-close]');
      if (!el) return;
      e.preventDefault();
      const open = el.dataset.concernViewOpen;
      const isOpen = open && el.getAttribute('aria-expanded') === 'true';
      const closing = !open || !!isOpen;
      const panelId =
        el.dataset.concernViewClose !== undefined ? el.closest<HTMLElement>('[data-concern-view-panel]')?.id : open;
      const tile = panelId
        ? view.querySelector<HTMLElement>(`a.concern-view-tile[data-concern-view-open="${CSS.escape(panelId)}"]`)
        : null;
      const next = open && !isOpen ? open : view.id;
      const nextUrl = pathOf(next);
      if (nextUrl) setUrl(nextUrl);
      wanted = next;
      foldClose = !!closing;
      sync();
      foldClose = false;
      // Back to the card that opened it (on phones the card's turn-back does this once it lands).
      if (closing && tile && !isPhone()) returnFocus(tile);
      if (closing && tile) {
        const r = tile.getBoundingClientRect();
        const vr = view.getBoundingClientRect();
        if (r.top < vr.top || r.bottom > vr.bottom)
          tile.scrollIntoView({ block: 'nearest', behavior: calmMotion() ? 'auto' : 'smooth' });
      }
    });
    // Clicking the texture outside the card dismisses the modal.
    view.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t === view || t.classList.contains('concern-view-page')) dismiss();
    });
    view.querySelectorAll('[data-concern-view-dismiss]').forEach((b) =>
      b.addEventListener('click', (e) => {
        e.preventDefault();
        dismiss();
      }),
    );
    view.querySelectorAll('[data-concern-view-back]').forEach((b) =>
      b.addEventListener('click', (e) => {
        // On /services the views are borrowed from every service, so "All <service> concerns"
        // must leave for that service's page (the link's own href), not go back to /services.
        if (hostMode) return;
        e.preventDefault();
        showConcerns();
      }),
    );
    const tabs = [...view.querySelectorAll<HTMLElement>('[data-concern-view-tab]')];
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => {
        closePanels(view);
        selectTab(view, i);
      });
      t.addEventListener('keydown', (e) => {
        const k = e.key;
        const n =
          k === 'ArrowRight'
            ? i + 1
            : k === 'ArrowLeft'
              ? i - 1
              : k === 'Home'
                ? 0
                : k === 'End'
                  ? tabs.length - 1
                  : -1;
        if (n < 0) return;
        e.preventDefault();
        selectTab(view, (n + tabs.length) % tabs.length, true);
      });
    });
  });

  hostApi.open = (path, tile) => {
    if (!byPath.has(norm(path))) return false;
    hostTile = tile;
    if (history.state) {
      hostState = history.state;
      history.replaceState(null, '', location.href);
    }
    history.pushState(null, '', path);
    openedHere = true;
    sync();
    return true;
  };
  // Links inside a view that lead back to the page it sits on just close it (no page load).
  if (hostMode) {
    views.forEach((view) =>
      view.addEventListener(
        'click',
        (e) => {
          const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
          if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
          if (norm(new URL(a.href, location.href).pathname) !== norm(servicePath) || a.hash) return;
          e.preventDefault();
          dismiss();
        },
        { signal },
      ),
    );
  }

  window.addEventListener(
    'click',
    (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-concern-view-target], a[href^="#"]');
      if (!a || a.closest('[data-concern-view]')) return;
      const id = a.dataset.concernViewTarget ?? decodeURIComponent(a.getAttribute('href')!.slice(1));
      if (!views.some((v) => id === v.id || id.startsWith(v.id + '-'))) return;
      e.preventDefault();
      e.stopImmediatePropagation(); // before the router (on document) turns it into a navigation
      history.pushState(null, '', pathOf(id) ?? '#' + id);
      openedHere = true;
      sync();
    },
    { capture: true, signal },
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || !activeView || e.defaultPrevented) return;
      dismiss();
    },
    { signal },
  );
  // The booking widget opens off "#book-now" (public/scripts/booking.js) and clears it again when it closes.
  const onHash = () => {
    if (location.hash === '#book-now') return;
    sync();
  };
  addEventListener('hashchange', onHash, { signal });
  addEventListener(
    'popstate',
    (e) => {
      if (!owns(here())) return;
      if (hostState && here() === norm(servicePath)) {
        history.replaceState(hostState, '', location.href);
        hostState = null;
      }
      e.stopImmediatePropagation();
      onHash();
    },
    { capture: true, signal },
  );
  sync();
  initial = false;
  // Arrived by a tile on the services page flipping open: finish that turn here.
  if (activeView) arriveFromTile(activeView, location.pathname + location.hash);
}

document.addEventListener('astro:page-load', init);
