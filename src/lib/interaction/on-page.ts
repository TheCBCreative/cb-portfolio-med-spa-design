/* The one way a component script starts and stops with the page.

   Why: the site swaps pages in place (Astro's ClientRouter), so a script's module runs once but its
   page comes and goes. Each script used to wire this up its own way, and the ones that skipped the
   clean-up left listeners from earlier pages running on top of later ones: overlapping behaviour
   that showed up as animation glitches. onPage runs setup on every arrival (a full load or an
   in-site navigation) and aborts the signal when the page is left, so anything registered with
   { signal } is removed for you. */
export function onPage(setup: (signal: AbortSignal) => void): void {
  let controller: AbortController | undefined;
  document.addEventListener('astro:page-load', () => {
    controller?.abort();
    controller = new AbortController();
    setup(controller.signal);
  });
  document.addEventListener('astro:before-swap', () => controller?.abort());
}
