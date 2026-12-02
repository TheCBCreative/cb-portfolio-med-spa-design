/* Open a concern on the services page without leaving it. */

const have = (el: Element) => {
  if (el instanceof HTMLLinkElement)
    return !!document.head.querySelector(`link[rel="stylesheet"][href="${CSS.escape(el.getAttribute('href') ?? '')}"]`);
  const dev = el.getAttribute('data-vite-dev-id');
  if (dev) return !!document.head.querySelector(`style[data-vite-dev-id="${CSS.escape(dev)}"]`);
  return [...document.head.querySelectorAll('style')].some((s) => s.textContent === el.textContent);
};

/* Bring over the styles the fetched page used that this page does not have yet, and wait for them. */
async function adoptStyles(doc: Document) {
  const waits: Promise<void>[] = [];
  doc.head.querySelectorAll('link[rel="stylesheet"], style').forEach((el) => {
    if (have(el)) return;
    const copy = el.cloneNode(true) as HTMLElement;
    if (copy instanceof HTMLLinkElement) {
      waits.push(
        new Promise((done) => {
          copy.onload = copy.onerror = () => done();
          setTimeout(done, 2000);
        }),
      );
    }
    document.head.appendChild(copy);
  });
  await Promise.all(waits);
}

const loading = new Map<string, Promise<boolean>>();

export function openConcernHere(tile: HTMLElement, path: string): Promise<boolean> {
  const run = (async () => {
    try {
      const main = document.getElementById('main-content');
      if (!main) return false;
      const { initConcernViews, hostApi } = await import('./ConcernView');

      if (!document.querySelector(`[data-concern-view][data-concern-view-path="${CSS.escape(path)}"]`)) {
        const res = await fetch(path, { credentials: 'same-origin' });
        if (!res.ok) return false;
        const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
        const view = doc.querySelector<HTMLElement>('[data-concern-view]');
        if (!view) return false;
        await adoptStyles(doc);

        // The page that was fetched had this view open; here it starts closed, under the Services h1.
        view.classList.remove('is-active');
        const h1 = view.querySelector<HTMLElement>('h1[data-concern-view-title]');
        if (h1) {
          const h2 = document.createElement('h2');
          h2.className = h1.className;
          h2.id = h1.id;
          h2.tabIndex = -1;
          h2.setAttribute('data-concern-view-title', '');
          h2.innerHTML = h1.innerHTML;
          h1.replaceWith(h2);
        }
        // Concern ids can repeat across services, so only the view being opened stays.
        document.querySelectorAll('[data-concern-view][data-concern-view-host-added]').forEach((v) => v.remove());
        view.setAttribute('data-concern-view-host-added', '');
        main.appendChild(view);
        initConcernViews();
      }
      return hostApi.open(path, tile);
    } catch {
      return false;
    }
  })();
  loading.set(path, run);
  run.finally(() => loading.delete(path));
  return run;
}
