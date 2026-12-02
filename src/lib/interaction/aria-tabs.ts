/**
 * Wires the ARIA authoring-practice tabs interaction: roving tabindex,
 * click-to-select, and ArrowLeft/ArrowRight/Home/End keyboard navigation.
 *
 * This was the same ~20 lines hand-rolled independently in ServicesShowcase's
 * desktop tab strip and MembershipTiers' mobile tier switcher. Callers keep
 * ownership of their own markup, ARIA roles, and "what does selecting a tab
 * do to its panel" logic (hide/show, swap a class, whatever the surface
 * needs) — this only owns the selection/keyboard mechanics, which were
 * identical between the two.
 *
 * HomeTestimonials' carousel dots are NOT wired through this: that's a carousel
 * (auto-advance, prev/next arrows, no roving tabindex on the dots), not a
 * tabs pattern, even though it borrows role="tablist" for the dot row.
 * Forcing it onto this helper would mean bolting on the carousel-only
 * behavior as options nobody else needs.
 *
 * @param tabs - the tab elements, in order
 * @param onSelect - called with the newly-selected index whenever selection
 *   changes; owns updating whatever the tabs control (panel visibility, an
 *   active class, etc). aria-selected and tabindex on the tabs themselves are
 *   handled here, not by the caller.
 * @returns a `select(index, focus)` function so the caller can set the
 *   initial selection (e.g. `select(0, false)` on mount).
 */
export function initTabs(
  tabs: HTMLElement[],
  onSelect: (index: number, focus: boolean) => void,
): (index: number, focus: boolean) => void {
  function select(index: number, focus: boolean) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    onSelect(index, focus);
    if (focus) tabs[index].focus();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i, false));
    tab.addEventListener('keydown', (event) => {
      const target: number | undefined = {
        ArrowRight: (i + 1) % tabs.length,
        ArrowLeft: (i - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      select(target, true);
    });
  });

  return select;
}
