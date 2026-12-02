/* Sliding underline for a tab row (CSS: `.ink-tabs` in design-system.css). */
/* Pass the page's signal (lib/interaction/on-page) so its resize observer stops when the page is left. */
export function watchTabInk(
  list: HTMLElement | null,
  selected: () => HTMLElement | null | undefined,
  signal?: AbortSignal,
) {
  if (!list) return () => {};
  const move = () => {
    const on = selected();
    if (!on) return;
    list.style.setProperty('--ink-x', `${on.offsetLeft}px`);
    list.style.setProperty('--ink-w', `${on.offsetWidth}px`);
    list.dataset.ink = '';
  };
  move();
  const observer = new ResizeObserver(move);
  observer.observe(list);
  signal?.addEventListener('abort', () => observer.disconnect());
  document.fonts?.ready.then(move);
  return move;
}
