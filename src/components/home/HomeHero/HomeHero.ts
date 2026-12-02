/* Puts the later hero slides in once the first photo has loaded and the browser is idle. The
   second slide first shows about five seconds in; loading all of them up front kept phones busy
   decoding photos for seconds. Each slide's markup waits in a <noscript>, so it also works
   without JavaScript. */

/* A photo that isn't ready when its slide's turn comes fades up once it arrives (.is-loading in
   HomeHero.css) instead of popping in; its push-in zoom is put back on its slide's fade clock,
   which started at page load. */
const byName = (el: Element, name: string) =>
  el.getAnimations().find((a) => a instanceof CSSAnimation && a.animationName === name);

function settle(slide: HTMLElement) {
  const img = slide.querySelector('img');
  if (!img) return;
  const fade = byName(slide, 'home-hero-fade');
  const zoom = byName(img, 'home-hero-zoom');
  // On a busy page the fade can still be pending (no start time yet), so wait until it's running.
  if (fade && zoom) fade.ready.then(() => (zoom.startTime = fade.startTime)).catch(() => {});
  if (img.complete) return;
  img.classList.add('is-loading');
  const done = () => img.classList.remove('is-loading');
  img.addEventListener('load', done, { once: true });
  img.addEventListener('error', done, { once: true });
}

function loadDeferredSlides() {
  document.querySelectorAll<HTMLElement>('noscript[data-home-hero-deferred]').forEach((holder) => {
    const slide = holder.parentElement;
    holder.insertAdjacentHTML('afterend', holder.textContent ?? '');
    holder.remove();
    if (slide) settle(slide);
  });
}

function whenIdle(run: () => void) {
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 500 });
  else setTimeout(run, 200);
}

document.addEventListener('astro:page-load', () => {
  if (!document.querySelector('noscript[data-home-hero-deferred]')) return;
  const first = document.querySelector<HTMLImageElement>('.home-hero-slide img');
  if (!first || first.complete) whenIdle(loadDeferredSlides);
  else first.addEventListener('load', () => whenIdle(loadDeferredSlides), { once: true });
});
