let teamController: AbortController | undefined;

document.addEventListener('astro:page-load', () => {
  teamController?.abort();
  teamController = new AbortController();
  const { signal } = teamController;

  const panels = document.querySelectorAll<HTMLElement>('.about-team-grid-panel');
  const overlays = document.querySelectorAll<HTMLElement>('.about-team-grid-overlay');
  if (!panels.length) return;

  const isCompactGrid = () => window.matchMedia('(max-width: 1023px)').matches;

  let lastOpener: HTMLElement | null = null;

  const isStacked = () => window.matchMedia('(max-width: 767px)').matches;

  function closeOverlay() {
    overlays.forEach((o) => {
      o.classList.remove('is-open');
    });
    document.documentElement.classList.remove('is-scroll-locked');
    panels.forEach((p) => p.classList.remove('is-open'));
    lastOpener?.focus();
    lastOpener = null;
  }

  function openOverlay(index: number, opener: HTMLElement) {
    const overlay = overlays[index];
    if (!overlay) return;
    overlays.forEach((o) => o.classList.remove('is-open'));
    // Phones get a full-screen sheet, so the page behind it shouldn't scroll.
    document.documentElement.classList.toggle('is-scroll-locked', isStacked());
    overlay.classList.add('is-open');
    lastOpener = opener;
    overlay.querySelector<HTMLButtonElement>('[data-close-overlay]')?.focus();
  }

  /* Hover is tracked by pointer movement, so panels resizing under a still cursor don't flip-flop. */
  const strip = document.querySelector<HTMLElement>('.about-team-grid-strip');
  const canHover = () => window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)').matches;
  let hoverTimer: number | undefined;
  const setHovered = (target: HTMLElement | null) =>
    panels.forEach((p) => p.classList.toggle('is-hovered', p === target));
  strip?.addEventListener(
    'pointermove',
    (e) => {
      if (!canHover()) return;
      const panel = (e.target as Element).closest<HTMLElement>('.about-team-grid-panel');
      if (panel && !panel.classList.contains('is-hovered')) {
        window.clearTimeout(hoverTimer);
        hoverTimer = window.setTimeout(() => setHovered(panel), 60);
      }
    },
    { signal },
  );
  strip?.addEventListener(
    'pointerleave',
    () => {
      window.clearTimeout(hoverTimer);
      setHovered(null);
    },
    { signal },
  );

  panels.forEach((panel, index) => {
    panel.addEventListener(
      'click',
      () => {
        if (isCompactGrid()) {
          if (overlays[index]?.classList.contains('is-open')) {
            closeOverlay();
          } else {
            openOverlay(index, panel);
          }
          return;
        }

        const wasOpen = panel.classList.contains('is-open');
        panels.forEach((p) => p.classList.remove('is-open'));
        if (!wasOpen) panel.classList.add('is-open');
      },
      { signal },
    );

    panel.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar') return;
        event.preventDefault();
        panel.click();
      },
      { signal },
    );
  });

  overlays.forEach((overlay) => {
    overlay.querySelector('[data-close-overlay]')?.addEventListener('click', closeOverlay, { signal });
  });

  document.addEventListener(
    'click',
    (event) => {
      const target = event.target as Node | null;
      if (!target) return;
      const insidePanel = [...panels].some((p) => p.contains(target));
      const insideOverlay = [...overlays].some((o) => o.contains(target));
      if (!insidePanel && !insideOverlay) closeOverlay();
    },
    { signal },
  );

  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') closeOverlay();
    },
    { signal },
  );
});

document.addEventListener('astro:before-swap', () => {
  teamController?.abort();
  document.documentElement.classList.remove('is-scroll-locked');
});
