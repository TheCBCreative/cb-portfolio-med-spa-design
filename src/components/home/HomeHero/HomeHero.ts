/* Puts the later hero slides in once the first photo has loaded and the browser is idle (loading
   all four up front kept phones busy decoding photos for seconds), then starts the slideshow once
   every photo is ready. Until then it holds on the first photo (HomeHero.css), so a slow connection
   or a late script never fades to an empty slide. Everything starts together, so each photo's zoom
   stays in step with its fade. Each later slide's markup waits in a <noscript>, so the slideshow
   also works without JavaScript. */

function whenLoaded(img: HTMLImageElement) {
  return img.complete
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        img.addEventListener('load', () => resolve(), { once: true });
        img.addEventListener('error', () => resolve(), { once: true });
      });
}

function loadDeferredSlides(hero: HTMLElement) {
  hero.querySelectorAll<HTMLElement>('noscript[data-home-hero-deferred]').forEach((holder) => {
    holder.insertAdjacentHTML('afterend', holder.textContent ?? '');
    holder.remove();
  });
  Promise.all([...hero.querySelectorAll<HTMLImageElement>('.home-hero-slide img')].map(whenLoaded)).then(() =>
    hero.classList.add('is-playing'),
  );
}

function whenIdle(run: () => void) {
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 500 });
  else setTimeout(run, 200);
}

document.addEventListener('astro:page-load', () => {
  const hero = document.querySelector<HTMLElement>('[data-home-hero]');
  if (!hero) return;
  const first = hero.querySelector<HTMLImageElement>('.home-hero-slide img');
  const next = () => whenIdle(() => loadDeferredSlides(hero));
  if (!first || first.complete) next();
  else first.addEventListener('load', next, { once: true });
});
