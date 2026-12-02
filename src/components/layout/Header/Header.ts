/* Nav behavior: the bar's tone follows the section behind it, and the side panel opens and closes. */
let navController: AbortController | undefined;

document.addEventListener('astro:page-load', () => {
  navController?.abort();
  navController = new AbortController();
  const { signal } = navController;

  const nav = document.querySelector<HTMLElement>('[data-nav]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-nav-toggle]');
  const menu = document.querySelector<HTMLElement>('[data-nav-menu]');
  const scrim = document.querySelector<HTMLElement>('[data-nav-scrim]');

  /* On a page whose hero has its own booking button (the home page), the bar's Book button starts
     hidden (Header.css, so it never flashes before this runs) and shows once that one has scrolled
     away, so two identical buttons never share the screen. */
  const heroCta = document.querySelector<HTMLElement>('[data-hero-cta]');
  if (nav && heroCta) {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        nav.classList.toggle('is-book-shown', !entry.isIntersecting);
      });
      observer.observe(heroCta);
      signal.addEventListener('abort', () => observer.disconnect());
    } else {
      nav.classList.add('is-book-shown');
    }
  }

  /* The bar follows whatever sits behind it, so no page has to declare "photo hero" or "no hero". */
  const toneEls = Array.from(document.querySelectorAll<HTMLElement>('[data-nav-tone]'));
  if (nav && nav.dataset.variant !== 'solid') {
    let current = '';
    const syncTone = () => {
      const y = nav.offsetHeight / 2;
      let tone = 'light';
      for (const el of toneEls) {
        const r = el.getBoundingClientRect();
        if (r.top <= y && r.bottom > y) {
          tone = el.dataset.navTone ?? 'light';
          break;
        }
      }
      if (tone === current) return;
      current = tone;
      nav.classList.toggle('is-ink', tone !== 'dark');
      nav.classList.toggle('is-over-mid', tone === 'mid');
    };
    syncTone();
    window.addEventListener('scroll', syncTone, { passive: true, signal });
    window.addEventListener('resize', syncTone, { signal });
  }

  if (toggle && menu) {
    function setOpen(open: boolean) {
      menu!.classList.toggle('is-open', open);
      menu!.setAttribute('aria-hidden', String(!open));
      // Closed means out of the tab order too, not just hidden from screen readers.
      menu!.toggleAttribute('inert', !open);
      scrim?.classList.toggle('is-open', open);
      scrim?.setAttribute('aria-hidden', String(!open));
      toggle!.setAttribute('aria-expanded', String(open));
      toggle!.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      toggle!.classList.toggle('is-open', open);
      // Hook for menu-open tweaks (toggle color, shadow).
      nav?.classList.toggle('is-menu-open', open);
      // Stops the page scrolling behind the overlay.
      document.documentElement.classList.toggle('is-scroll-locked', open);
    }

    toggle.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')), { signal });

    // Clicking the scrim is the same "close" gesture as clicking outside any other overlay on the site.
    scrim?.addEventListener(
      'click',
      () => {
        setOpen(false);
        toggle.focus();
      },
      { signal },
    );

    // Escape closes and returns focus to the trigger, which is what a dialog-like overlay owes a keyboard user.
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape' && menu.classList.contains('is-open')) {
          setOpen(false);
          toggle.focus();
        }
      },
      { signal },
    );

    // Following a link should close the panel — on same-page anchors there's no navigation to do it for us.
    menu.addEventListener(
      'click',
      (event) => {
        if ((event.target as HTMLElement).closest('a')) setOpen(false);
      },
      { signal },
    );
  }
});

document.addEventListener('astro:before-swap', () => navController?.abort());
