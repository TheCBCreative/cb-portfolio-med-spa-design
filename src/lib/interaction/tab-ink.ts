/* Sliding underline for a tab row (CSS: `.ink-tabs` in design-system.css). */
export function watchTabInk(list: HTMLElement | null, selected: () => HTMLElement | null | undefined) {
  if (!list) return () => {};
  const move = () => {
    const on = selected();
    if (!on) return;
    list.style.setProperty('--ink-x', `${on.offsetLeft}px`);
    list.style.setProperty('--ink-w', `${on.offsetWidth}px`);
    list.dataset.ink = '';
  };
  move();
  new ResizeObserver(move).observe(list);
  document.fonts?.ready.then(move);
  return move;
}
