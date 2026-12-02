/* Scrolling tab rows (below 1280px):
   - Fade only the edge that has more tabs past it, so the first and last tabs read
     clearly once scrolled into view (CSS: `[data-fade-*]` in design-system.css).
   - Peek: nudge the gap between tabs so the row's right edge cuts a tab mid-word.
     A half-shown word reads as "there's more" without adding a chevron. */

const watched = new WeakSet<HTMLElement>();

/* How much of the cut tab should show: enough to read as a word (a few letters past
   the fade), never so much it looks complete. Long tabs aim for a fixed slice. */
const PEEK_MIN_PX = 40;
const PEEK_MAX = 0.65;
const peekTarget = (w: number) => Math.min(Math.max(w * 0.45, 64), 110);
/* How far the gap may shrink or grow from its CSS value (32px → 16–56px). */
const GAP_MIN = 0.5;
const GAP_MAX = 1.75;

function peek(row: HTMLElement) {
  row.style.removeProperty('column-gap');
  if (row.scrollWidth - row.clientWidth < 2) return;

  const tabs = Array.from(row.children).filter(
    (el): el is HTMLElement => el instanceof HTMLElement && getComputedStyle(el).position !== 'absolute',
  );
  if (tabs.length < 2) return;

  const base = parseFloat(getComputedStyle(row).columnGap) || 0;
  if (!base) return;
  const start = tabs[0].offsetLeft;
  const widths = tabs.map((t) => t.getBoundingClientRect().width);
  // The fade eats the last 2rem, so judge the cut a little inside the true edge.
  const edge = row.clientWidth - 12;

  /* The cut tab at this gap: [px of it shown, its width], or null if the edge falls in a gap. */
  const cut = (gap: number): [number, number] | null => {
    let left = start;
    for (const w of widths) {
      if (left + w > edge) return left >= edge ? null : [edge - left, w];
      left += w + gap;
    }
    return null;
  };

  let best = base;
  let bestScore = Infinity;
  const lo = Math.round(base * GAP_MIN);
  const hi = Math.round(base * GAP_MAX);
  for (let gap = lo; gap <= hi; gap++) {
    const c = cut(gap);
    if (!c || c[0] < PEEK_MIN_PX || c[0] > c[1] * PEEK_MAX) continue;
    // Prefer a clean mid-word cut, then staying close to the designed gap.
    const target = peekTarget(c[1]);
    const score = Math.abs(c[0] - target) / target + Math.abs(gap - base) / base / 2;
    if (score < bestScore) {
      bestScore = score;
      best = gap;
    }
  }
  if (best !== base) row.style.columnGap = `${best}px`;
}

/* Pass the page's signal (lib/interaction/on-page) so its listener and observer stop when the page is left. */
export function watchTabFade(row: HTMLElement | null, onLayout?: () => void, signal?: AbortSignal) {
  if (!row || watched.has(row)) return;
  watched.add(row);
  const syncFade = () => {
    const max = row.scrollWidth - row.clientWidth;
    row.toggleAttribute('data-fade-start', row.scrollLeft > 1);
    row.toggleAttribute('data-fade-end', max - row.scrollLeft > 1);
  };
  const layout = () => {
    peek(row);
    onLayout?.();
    syncFade();
  };
  layout();
  row.addEventListener('scroll', syncFade, { passive: true, signal });
  const observer = new ResizeObserver(layout);
  observer.observe(row);
  signal?.addEventListener('abort', () => {
    observer.disconnect();
    watched.delete(row); // so a fresh start on the same row (a concern view re-scan) watches it again
  });
  document.fonts?.ready.then(layout);
}
