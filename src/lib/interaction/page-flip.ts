/* One "open from where it is" motion for the whole site (phones).

   Two deliberate exceptions to the site's motion rules (README, "How motion works here"):
   - It listens to the router's swap events itself instead of using lib/interaction/on-page, because
     it works at specific moments of a page change: it reads the tapped tile before the swap and
     arms the arrival after it, which "the page has started" can't express.
   - Its timings are numbers here, not the motion tokens: the turn runs on the Web Animations API,
     which takes milliseconds and easing strings, and its open and close were tuned as a pair to
     feel like a page turning, which none of the shared durations do. */
export const isPhone = () => matchMedia('(max-width: 767px)').matches;
export const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const canFlip = () => isPhone() && !calmMotion();

type Box = { left: number; top: number; width: number; height: number };

const OPEN_MS = 480;
const CLOSE_MS = 360;
const OPEN_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const CLOSE_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';

/* A clip-path window onto `page` that matches `card` (a rect on screen), corners rounded like the tile. */
function windowAt(card: Box, page: HTMLElement, radius: string) {
  const p = page.getBoundingClientRect();
  const top = Math.max(0, card.top - p.top);
  const left = Math.max(0, card.left - p.left);
  const right = Math.max(0, p.right - (card.left + card.width));
  const bottom = Math.max(0, p.bottom - (card.top + card.height));
  return `inset(${top}px ${right}px ${bottom}px ${left}px round ${radius})`;
}
const FULL = 'inset(0px 0px 0px 0px round 0px)';

const radiusOf = (el: HTMLElement) => getComputedStyle(el).borderTopLeftRadius || '0px';

function reveal(page: HTMLElement, from: Box, radius: string, fade = false) {
  const start = windowAt(from, page, radius);
  const frames: Keyframe[] = [{ clipPath: start }, { clipPath: FULL }];
  if (fade) {
    page.animate([{ opacity: 0 }, { opacity: 1 }], { duration: OPEN_MS * 0.5, easing: 'ease-out', fill: 'backwards' });
  }
  const a = page.animate(frames, {
    duration: OPEN_MS,
    easing: OPEN_EASE,
    fill: 'backwards',
  });
  page.style.willChange = 'clip-path';
  const done = () => (page.style.willChange = '');
  a.finished.then(done, done);
  return a;
}

const boxOf = (el: HTMLElement): Box => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

/* Open (phones): `reveal` makes the page show (state changes), then it grows out of the tile. */
export function flipOpen(from: HTMLElement, page: HTMLElement, show: () => void, hideFrom: (hidden: boolean) => void) {
  const box = boxOf(from);
  const radius = radiusOf(from);
  show();
  // The tile stays put under the growing page and turns into it; it is hidden only once the page covers it.
  reveal(page, box, radius, true).finished.then(
    () => hideFrom(true),
    () => hideFrom(true),
  );
}

/* Close: the page shrinks back onto the tile, then the tile is shown again. */
export function flipClose(page: HTMLElement, to: HTMLElement, conceal: () => void, showTo: () => void) {
  const end = windowAt(boxOf(to), page, radiusOf(to));
  page.style.willChange = 'clip-path';
  const out = page.animate([{ clipPath: FULL }, { clipPath: end }], {
    duration: CLOSE_MS,
    easing: CLOSE_EASE,
    fill: 'forwards',
  });
  const fade = page.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], {
    duration: CLOSE_MS,
    easing: 'ease-in',
    fill: 'forwards',
  });
  out.onfinish = () => {
    fade.cancel();
    conceal();
    out.cancel();
    page.style.willChange = '';
    showTo();
  };
}

/* ---- Across pages: a tile on one page opens into a full page on the next ---- */

const KEY = 'pf-card';

type Stash = { rect: Box; to: string; t: number; radius?: string; html?: string };

const readStash = (): Stash | null => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
};

/* Keep the new page hidden until its opening turn starts, so it never flashes at full size first. */
const arming = () => {
  const s = readStash();
  if (s && Date.now() - s.t < 6000 && canFlip() && s.to === location.pathname + location.hash) {
    document.documentElement.dataset.pageFlipArrive = '';
    document.documentElement.dataset.pageFlipOpen = '';
    setTimeout(() => {
      delete document.documentElement.dataset.pageFlipArrive;
      delete document.documentElement.dataset.pageFlipOpen;
    }, 1500);
  }
};
arming();
document.addEventListener('astro:after-swap', arming);

/* On the new page: if a tile was just tapped to get here, open the page out of where the tile was. */
export function arriveFromTile(page: HTMLElement, pathHash: string) {
  const s = readStash();
  if (!s || Date.now() - s.t > 6000 || !canFlip() || s.to !== pathHash) {
    delete document.documentElement.dataset.pageFlipArrive;
    return false;
  }
  reveal(page, s.rect, s.radius ?? '0px');
  delete document.documentElement.dataset.pageFlipArrive;
  return true;
}

/* Closing back toward the page that opened this one: shrink onto the tile's old place, then `go` (history back). */
export function shrinkToTile(page: HTMLElement, pathHash: string, go: () => void) {
  const s = readStash();
  if (!s || !canFlip() || s.to !== pathHash || Date.now() - s.t > 30 * 60 * 1000) return false;
  document.documentElement.dataset.pageFlipLeave = ''; // marble behind the shrinking view, not this page's own hero
  page.style.willChange = 'clip-path';
  const face = s.html ? tileFace(s.html, s.rect, s.radius ?? '0px', '108') : null;
  face?.querySelectorAll<HTMLElement>('.tile-label, .tile-sub, .tile-body, .tile-eyebrow, .tile-cue').forEach((t) =>
    t.animate([{ opacity: 0 }, { opacity: 0, offset: 0.55 }, { opacity: 1 }], {
      duration: CLOSE_MS,
      easing: 'ease-out',
      fill: 'backwards',
    }),
  );
  // The page we go back to turns the face into the real tile (see settleOnTile).
  try {
    sessionStorage.setItem(
      RETURN,
      JSON.stringify({ rect: s.rect, radius: s.radius ?? '0px', html: s.html, t: Date.now() }),
    );
  } catch {
    /* private window: no stored return state */
  }
  const a = page.animate([{ clipPath: FULL }, { clipPath: windowAt(s.rect, page, s.radius ?? '0px') }], {
    duration: CLOSE_MS,
    easing: CLOSE_EASE,
    fill: 'forwards',
  });
  page.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], {
    duration: CLOSE_MS,
    easing: 'ease-in',
    fill: 'forwards',
  });
  a.onfinish = go;
  return true;
}

function tileFace(html: string, rect: Box, radius: string, z: string) {
  const host = document.createElement('div');
  host.innerHTML = html.trim();
  const el = host.firstElementChild as HTMLElement | null;
  if (!el) return null;
  el.classList.remove('services-overview-tile', 'concern-grid-tile', 'concern-view-tile');
  el.removeAttribute('href');
  el.removeAttribute('data-concern-view-target');
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('data-page-flip-face', '');
  el.setAttribute('inert', '');
  Object.assign(el.style, {
    position: 'fixed',
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: '0',
    borderRadius: radius,
    zIndex: z,
    pointerEvents: 'none',
    boxSizing: 'border-box',
    overflow: 'hidden',
  });
  document.body.appendChild(el);
  return el;
}

/* ---- Landing back on the page that opened this one ---- */

const RETURN = 'pf-return';

document.addEventListener('astro:before-swap', (e) => {
  const fresh = (raw: string | null, ms: number) => {
    try {
      const v = JSON.parse(raw || 'null');
      return !!v && Date.now() - v.t < ms;
    } catch {
      return false;
    }
  };
  if (!canFlip()) return;
  const swap = e as Event & { newDocument?: Document };
  if (fresh(sessionStorage.getItem(KEY), 6000) || fresh(sessionStorage.getItem(RETURN), 6000)) {
    swap.newDocument?.documentElement.setAttribute('data-page-flip-instant', '');
  }
  if (fresh(sessionStorage.getItem(RETURN), 6000))
    swap.newDocument?.documentElement.setAttribute('data-page-flip-return', '');
});

function settleOnTile() {
  let r: { rect: Box; radius: string; t: number; html?: string } | null = null;
  try {
    r = JSON.parse(sessionStorage.getItem(RETURN) || 'null');
    sessionStorage.removeItem(RETURN);
  } catch {
    /* private window: no stored return state */
  }
  document.documentElement.removeAttribute('data-page-flip-instant');
  document.documentElement.removeAttribute('data-page-flip-leave');
  setTimeout(() => document.documentElement.removeAttribute('data-page-flip-return'), 1500);
  if (!r || Date.now() - r.t > 6000 || !canFlip()) return;
  let veil = r.html ? tileFace(r.html, r.rect, r.radius, '200') : null;
  if (!veil) {
    veil = document.createElement('div');
    Object.assign(veil.style, {
      position: 'fixed',
      left: `${r.rect.left}px`,
      top: `${r.rect.top}px`,
      width: `${r.rect.width}px`,
      height: `${r.rect.height}px`,
      borderRadius: r.radius,
      background: 'var(--bg)',
      zIndex: '200',
      pointerEvents: 'none',
    });
    document.body.appendChild(veil);
  }
  const el = veil;
  const done = () => el.remove();
  el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], {
    duration: 320,
    easing: 'ease-out',
    fill: 'forwards',
  }).finished.then(done, done);
}
document.addEventListener('astro:page-load', settleOnTile);
