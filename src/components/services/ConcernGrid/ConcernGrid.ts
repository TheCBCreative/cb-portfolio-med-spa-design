/* ConcernGrid behavior: the same staggered tile entrance as the services overview (lib/tile-reveal). */

import { revealTiles } from '../../../lib/interaction/tile-reveal';

let stopReveal = () => {};
document.addEventListener('astro:page-load', () => {
  stopReveal();
  const items = Array.from(document.querySelectorAll<HTMLElement>('[data-concern-grid-tiles] > li'));
  stopReveal = items.length ? revealTiles(items) : () => {};
});
