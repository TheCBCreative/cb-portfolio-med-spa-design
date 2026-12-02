/* ConcernGrid behavior: the same staggered tile entrance as the services overview (lib/tile-reveal). */

import { revealTiles } from '../../../lib/interaction/tile-reveal';
import { onPage } from '../../../lib/interaction/on-page';

onPage((signal) => {
  const items = Array.from(document.querySelectorAll<HTMLElement>('[data-concern-grid-tiles] > li'));
  if (items.length) signal.addEventListener('abort', revealTiles(items));
});
