/* ServiceSearch behavior: the treatment and concern search field. */

interface Entry {
  kind: 'treatment' | 'concern';
  label: string;
  detail: string;
  href: string;
  serviceSlug: string;
  haystack: string;
}

const MAX_RESULTS = 8;

const normalize = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[®©™]/g, '')
    .toLowerCase();

function initSearch(box: HTMLElement) {
  const input = box.querySelector<HTMLInputElement>('[data-service-search-input]');
  const list = box.querySelector<HTMLUListElement>('[data-service-search-results]');
  const status = box.querySelector<HTMLElement>('[data-service-search-status]');
  const noMatch = box.querySelector<HTMLElement>('[data-service-search-nomatch]');
  const raw = box.querySelector<HTMLScriptElement>('[data-service-search-index]')?.textContent;
  if (!input || !list || !status || !noMatch || !raw) return;

  const optPrefix = box.dataset.serviceSearchId ?? 'service-search';
  const { entries, hint } = JSON.parse(raw) as { entries: Entry[]; hint: string };
  let results: Entry[] = [];
  let active = -1;

  const setActive = (i: number) => {
    active = i;
    list.querySelectorAll<HTMLElement>('[role="option"]').forEach((el, n) => {
      el.setAttribute('aria-selected', String(n === i));
      if (n === i) el.scrollIntoView({ block: 'nearest' });
    });
    if (i >= 0) input.setAttribute('aria-activedescendant', `${optPrefix}-opt-${i}`);
    else input.removeAttribute('aria-activedescendant');
  };

  const close = () => {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    setActive(-1);
  };

  const open = () => {
    if (!results.length) return;
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  };

  const search = (query: string): Entry[] => {
    const tokens = normalize(query).split(/\s+/).filter(Boolean);
    if (!tokens.length) return [];
    const seen = new Set<string>();
    return entries
      .filter((e) => tokens.every((t) => e.haystack.includes(t)))
      .filter((e) => (seen.has(e.href + e.label) ? false : (seen.add(e.href + e.label), true)))
      .sort((a, b) => {
        const score = (e: Entry) =>
          (normalize(e.label).startsWith(tokens[0]) ? 0 : 2) + (e.kind === 'treatment' ? 0 : 1);
        return score(a) - score(b);
      })
      .slice(0, MAX_RESULTS);
  };

  const render = () => {
    list.replaceChildren(
      ...results.map((e, i) => {
        const li = document.createElement('li');
        li.id = `${optPrefix}-opt-${i}`;
        li.className = 'service-search-option';
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        const label = document.createElement('span');
        label.textContent = e.label;
        const detail = document.createElement('span');
        // Details are written "A · B"; draw each dot as the shared .sep rule (see ui/Separator/Separator.astro).
        e.detail.split(' · ').forEach((part, j) => {
          if (j > 0) {
            const rule = document.createElement('span');
            rule.className = 'sep';
            rule.setAttribute('aria-hidden', 'true');
            const spoken = document.createElement('span');
            spoken.className = 'sr-only';
            spoken.textContent = ', ';
            detail.append(rule, spoken);
          }
          detail.append(part);
        });
        li.append(label, detail);
        li.addEventListener('mousedown', (ev) => ev.preventDefault()); // keep input focus
        li.addEventListener('click', () => go(e));
        return li;
      }),
    );
  };

  const go = (e: Entry) => {
    window.location.assign(e.href);
  };

  const update = () => {
    const q = input.value.trim();
    results = search(q);
    render();
    setActive(-1);
    noMatch.hidden = !(q && !results.length);
    if (!q) {
      status.textContent = '';
      close();
      return;
    }
    if (results.length) {
      status.textContent = `${results.length} ${results.length === 1 ? 'result' : 'results'}. Use the arrow keys to choose one.`;
      open();
    } else {
      status.textContent = 'No matches.';
      close();
    }
  };

  input.addEventListener('input', update);
  input.addEventListener('focus', () => {
    if (input.value.trim() && results.length) open();
  });

  input.addEventListener('keydown', (ev) => {
    switch (ev.key) {
      case 'ArrowDown':
        if (!results.length) return;
        ev.preventDefault();
        open();
        setActive(active + 1 >= results.length ? 0 : active + 1);
        break;
      case 'ArrowUp':
        if (!results.length) return;
        ev.preventDefault();
        open();
        setActive(active <= 0 ? results.length - 1 : active - 1);
        break;
      case 'Enter':
        ev.preventDefault();
        if (active >= 0 && results[active]) {
          go(results[active]);
        } else if (results.length) {
          // Nothing chosen: do not guess.
          open();
          status.textContent = hint;
        } else if (input.value.trim()) {
          noMatch.hidden = false;
          status.textContent = 'No matches.';
        } else {
          status.textContent = hint;
        }
        break;
      case 'Escape':
        if (!list.hidden) {
          ev.preventDefault();
          close();
        }
        break;
    }
  });

  // Close when focus or a click lands outside the search box.
  document.addEventListener('click', (ev) => {
    if (!box.isConnected) return;
    if (!box.contains(ev.target as Node)) close();
  });
  box.addEventListener('focusout', (ev) => {
    if (!box.contains(ev.relatedTarget as Node | null)) close();
  });
}

function init() {
  document.querySelectorAll<HTMLElement>('[data-service-search]').forEach((box) => {
    if (box.classList.contains('service-search-ready')) return;
    initSearch(box);
    box.classList.add('service-search-ready');
  });
}

document.addEventListener('astro:page-load', init);
