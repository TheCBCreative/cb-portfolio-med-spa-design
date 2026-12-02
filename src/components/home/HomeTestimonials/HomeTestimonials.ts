/* Testimonial carousel: rotates every 9 seconds until the visitor takes over with the arrows, dots or arrow keys. */
let cleanup: (() => void) | undefined;

document.addEventListener('astro:page-load', () => {
  cleanup?.();
  cleanup = undefined;

  const root = document.querySelector<HTMLElement>('[data-carousel]');
  if (!root) return;

  const controller = new AbortController();
  const { signal } = controller;

  const slides = [...root.querySelectorAll<HTMLElement>('[data-slide]')];
  const dots = [...root.querySelectorAll<HTMLButtonElement>('[data-dot]')];
  let index = 0;
  let timer: number | undefined;

  function show(next: number) {
    index = (next + slides.length) % slides.length;
    slides.forEach((s, i) => {
      s.classList.toggle('is-active', i === index);
    });
    dots.forEach((d, i) => d.setAttribute('aria-selected', i === index ? 'true' : 'false'));
  }

  function stop() {
    if (timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }
  }

  dots.forEach((dot, i) =>
    dot.addEventListener(
      'click',
      () => {
        // Taking manual control ends the rotation for good.
        stop();
        show(i);
      },
      { signal },
    ),
  );

  // Prev/next arrows.
  root.querySelector('[data-prev]')?.addEventListener(
    'click',
    () => {
      stop();
      show(index - 1);
    },
    { signal },
  );

  root.querySelector('[data-next]')?.addEventListener(
    'click',
    () => {
      stop();
      show(index + 1);
    },
    { signal },
  );

  // Arrow keys move between dots, which is what role="tablist" implies.
  root.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      stop();
      show(index + (event.key === 'ArrowRight' ? 1 : -1));
      dots[index]?.focus();
    },
    { signal },
  );

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (slides.length > 1 && !still.matches) {
    timer = window.setInterval(() => show(index + 1), 9000);
    // Don't keep rotating text nobody is looking at.
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) stop();
      },
      { signal },
    );
  }

  cleanup = () => {
    stop();
    controller.abort();
  };
});

document.addEventListener('astro:before-swap', () => cleanup?.());
