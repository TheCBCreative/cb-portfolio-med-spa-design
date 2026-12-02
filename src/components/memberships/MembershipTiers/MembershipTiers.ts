import { initTabs } from '../../../lib/interaction/aria-tabs';
import { watchTabInk } from '../../../lib/interaction/tab-ink';
import { onPage } from '../../../lib/interaction/on-page';

onPage((signal) => {
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('.membership-tiers-tab')];
  const panels = [...document.querySelectorAll<HTMLElement>('.membership-tiers-card')];

  if (tabs.length > 0) {
    const list = tabs[0].parentElement as HTMLElement;
    let current = Math.max(
      0,
      tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'),
    );
    const moveInk = watchTabInk(list, () => tabs[current], signal);

    initTabs(tabs, (index) => {
      current = index;
      moveInk();
      panels.forEach((panel) => {
        panel.classList.toggle('is-active', Number(panel.dataset.tierIndex) === index);
      });
    });
  }
});
