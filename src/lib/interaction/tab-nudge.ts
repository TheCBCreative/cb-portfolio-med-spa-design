export function nudgeTabs(row: HTMLElement | null, key: string) {
  if (!row || !matchMedia('(max-width: 1023px)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches)
    return;
  try {
    if (sessionStorage.getItem(`nudge:${key}`)) return;
  } catch {
    /* private window: nudge anyway */
  }
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const max = row.scrollWidth - row.clientWidth;
      if (max < 8 || row.scrollLeft > 0) return;
      try {
        sessionStorage.setItem(`nudge:${key}`, '1');
      } catch {
        /* ignore */
      }
      setTimeout(() => {
        row.scrollTo({ left: Math.min(64, max), behavior: 'smooth' });
        setTimeout(() => row.scrollTo({ left: 0, behavior: 'smooth' }), 900);
      }, 500);
    },
    { threshold: 0.9 },
  );
  io.observe(row);
}
