/* Desktop: one tile is active at a time. Tracking pointer movement (not enter/leave) stops tiles that resize under a still cursor from flip-flopping. */
import { onPage } from '../../../lib/interaction/on-page';

const mq = window.matchMedia('(min-width: 1024px)');

onPage((signal) => {
  const row = document.querySelector<HTMLElement>('.home-services-row');
  if (!row) return;
  const cards = [...row.querySelectorAll<HTMLElement>('.home-services-card')];
  const home = row.querySelector<HTMLElement>('.home-services-card.is-open') ?? cards[0];
  let timer: number | undefined;

  const activate = (card: HTMLElement) => {
    cards.forEach((c) => c.classList.toggle('is-active', c === card));
  };
  const later = (card: HTMLElement) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => activate(card), 60);
  };

  row.addEventListener(
    'pointermove',
    (e) => {
      if (!mq.matches || e.pointerType !== 'mouse') return;
      const card = (e.target as Element).closest<HTMLElement>('.home-services-card');
      if (card && !card.classList.contains('is-active')) later(card);
    },
    { signal },
  );
  row.addEventListener('pointerleave', () => mq.matches && later(home), { signal });
  row.addEventListener(
    'focusin',
    (e) => {
      const card = (e.target as Element).closest<HTMLElement>('.home-services-card');
      if (card) activate(card);
    },
    { signal },
  );
  row.addEventListener(
    'focusout',
    (e) => {
      if (!row.contains((e as FocusEvent).relatedTarget as Node)) activate(home);
    },
    { signal },
  );
});
