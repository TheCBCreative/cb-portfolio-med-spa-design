/* Tiles rise in once as they scroll into view, staggered like the sitewide reveals (public/scripts/reveal.js):
   the same trigger line, --stagger-row apart, and the same cap on a long run. Tiles carry .rv in their
   markup, so they start hidden from the first frame; adding it here instead made tiles already on
   screen show, vanish, then fade back in. Without JavaScript, BaseLayout's <noscript> style shows them. */

export function revealTiles(items: HTMLElement[]): () => void {
  // Coming back from a page turn, the tiles are already in place: show them at once.
  if (document.documentElement.hasAttribute('data-page-flip-return')) {
    items.forEach((el) => el.classList.add('rv', 'is-in'));
    return () => {};
  }
  items.forEach((el) => {
    el.classList.add('rv');
    el.classList.remove('is-in');
    el.style.animationDelay = '';
  });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
    return () => {};
  }
  const root = getComputedStyle(document.documentElement);
  const stagger = parseFloat(root.getPropertyValue('--stagger-row')) || 0;
  const maxSteps = parseFloat(root.getPropertyValue('--stagger-max-steps')) || Infinity; // the token is the one source
  const io = new IntersectionObserver(
    (entries) => {
      entries
        .filter((e) => e.isIntersecting)
        .sort(
          (a, b) =>
            a.boundingClientRect.top - b.boundingClientRect.top ||
            a.boundingClientRect.left - b.boundingClientRect.left,
        )
        .forEach((e, k) => {
          const el = e.target as HTMLElement;
          el.style.animationDelay = `${Math.min(k, maxSteps) * stagger}ms`;
          el.classList.add('is-in');
          io.unobserve(el);
        });
    },
    { threshold: 0, rootMargin: '0px 0px -10% 0px' },
  );
  items.forEach((el) => io.observe(el));
  return () => io.disconnect();
}
