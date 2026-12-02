let galleryController: AbortController | undefined;

document.addEventListener('astro:page-load', () => {
  galleryController?.abort();
  galleryController = new AbortController();
  const { signal } = galleryController;

  const dialog = document.querySelector<HTMLDialogElement>('[data-lightbox]');
  const tiles = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-gallery-open]'));
  if (!dialog || !tiles.length) return;

  const img = dialog.querySelector<HTMLImageElement>('[data-lightbox-img]')!;
  const count = dialog.querySelector<HTMLElement>('[data-lightbox-count]')!;
  /* The tile's own srcset, so the viewer picks a file sized for the whole screen, not the thumbnail. */
  const photos = tiles.map((tile) => {
    const thumb = tile.querySelector('img')!;
    return {
      src: thumb.src,
      srcset: thumb.srcset,
      alt: (tile.getAttribute('aria-label') ?? '').replace(/^Enlarge photo: /, ''),
    };
  });
  let index = 0;
  let opener: HTMLElement | null = null;

  function show(i: number) {
    index = (i + photos.length) % photos.length;
    img.srcset = photos[index].srcset;
    img.src = photos[index].src;
    img.alt = photos[index].alt;
    count.textContent = `${index + 1} / ${photos.length}`;
  }

  tiles.forEach((tile, i) => {
    tile.addEventListener(
      'click',
      () => {
        opener = tile;
        show(i);
        dialog.showModal();
        document.documentElement.classList.add('is-scroll-locked');
      },
      { signal },
    );
  });

  const close = () => dialog.close();
  dialog.addEventListener(
    'close',
    () => {
      document.documentElement.classList.remove('is-scroll-locked');
      opener?.focus();
    },
    { signal },
  );
  dialog.querySelector('[data-lightbox-close]')?.addEventListener('click', close, { signal });
  dialog.querySelector('[data-lightbox-prev]')?.addEventListener('click', () => show(index - 1), { signal });
  dialog.querySelector('[data-lightbox-next]')?.addEventListener('click', () => show(index + 1), { signal });
  // Clicking the dim backdrop (the dialog element itself, outside the photo) closes it.
  dialog.addEventListener(
    'click',
    (event) => {
      if (event.target === dialog) close();
    },
    { signal },
  );
  dialog.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'ArrowLeft') show(index - 1);
      if (event.key === 'ArrowRight') show(index + 1);
    },
    { signal },
  );
});
