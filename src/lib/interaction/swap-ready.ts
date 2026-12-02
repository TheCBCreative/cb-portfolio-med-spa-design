/* In-site navigations: wait, briefly, for the next page's main photo before swapping it in.

   Why: the router swaps as soon as the next page's HTML arrives, so its hero showed its dark
   backdrop for a moment and then the photo popped in, which read as a glitch. Here the photo marked
   fetchpriority="high" (the home hero's first slide, a service hero) is fetched and decoded first, so
   it's on screen the moment the page is. The wait is capped, so a slow connection still moves on. */
import type { TransitionBeforePreparationEvent } from 'astro:transitions/client';

const MAX_WAIT_MS = 500; // a network cap, not a motion timing: past this, swap anyway

function preload(img: HTMLImageElement): Promise<void> {
  // A copy of its <picture> (or the bare img) in this document, so the browser picks the same file.
  const copy = document.importNode(img.closest('picture') ?? img, true);
  const target = copy instanceof HTMLImageElement ? copy : copy.querySelector('img');
  if (!target) return Promise.resolve();
  target.loading = 'eager';
  return target.decode().catch(() => {});
}

document.addEventListener('astro:before-preparation', (event) => {
  const e = event as TransitionBeforePreparationEvent;
  const load = e.loader;
  e.loader = async () => {
    await load();
    const photos = [...e.newDocument.querySelectorAll<HTMLImageElement>('img[fetchpriority="high"]')];
    if (!photos.length) return;
    await Promise.race([Promise.all(photos.map(preload)), new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS))]);
  };
});
