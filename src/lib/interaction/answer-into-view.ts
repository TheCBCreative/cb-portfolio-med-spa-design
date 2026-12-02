/* When someone opens a question (FaqList, or the shared Disclosure) low on the screen, the page glides
   until the question sits just under the fixed header, with its answer below it. Questions opened
   higher up, whose answers already fit, stay put. A reader who is already scrolling is left alone,
   and reduced motion jumps instead of gliding. Listeners sit on the document, so they survive page swaps. */
const QUESTIONS = 'details.faq-list-item, details.disclosure';
const GAP = 24; // breathing room above and below, in px
const LOW_ON_SCREEN = 0.6; // a question opened below this share of the viewport always moves up
const USER_SCROLL_GRACE = 400; // ms since the reader last scrolled

let opened: HTMLDetailsElement | null = null;
let lastUserScroll = -Infinity;

const noteUserScroll = () => (lastUserScroll = performance.now());
addEventListener('wheel', noteUserScroll, { passive: true });
addEventListener('touchmove', noteUserScroll, { passive: true });
addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) noteUserScroll();
});

/* Only a reader's own click or key press counts, not details opened by a script or a deep link. */
document.addEventListener('click', (e) => {
  const details = (e.target as Element | null)?.closest('summary')?.parentElement;
  opened = details instanceof HTMLDetailsElement && details.matches(QUESTIONS) ? details : null;
});

document.addEventListener(
  'toggle',
  (e) => {
    const details = e.target;
    if (details !== opened || !(details instanceof HTMLDetailsElement)) return;
    opened = null;
    if (details.open) requestAnimationFrame(() => bringIntoView(details));
  },
  true,
);

function bringIntoView(details: HTMLDetailsElement) {
  if (performance.now() - lastUserScroll < USER_SCROLL_GRACE) return;
  const box = details.getBoundingClientRect();
  const viewportHeight = window.visualViewport?.height ?? innerHeight;
  const answerCutOff = box.bottom > viewportHeight - GAP;
  const lowOnScreen = box.top > viewportHeight * LOW_ON_SCREEN;
  if (!answerCutOff && !lowOnScreen) return;

  const headerBottom = document.querySelector('[data-nav]')?.getBoundingClientRect().bottom ?? 0;
  const topLimit = Math.max(parseFloat(getComputedStyle(details).scrollMarginTop) || 0, headerBottom + GAP);
  const by = box.top - topLimit;
  if (by <= 0) return;

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  scrollBy({ top: by, behavior: calm ? 'instant' : 'smooth' });
}
