/* Scroll-spy for the sidebar's active-category bar; an opened answer eases into view (lib/answer-into-view). */
import '../../../lib/interaction/answer-into-view';
import { onPage } from '../../../lib/interaction/on-page';

onPage((signal) => {
  const navLinks = document.querySelectorAll<HTMLAnchorElement>('[data-faq-nav-link]');
  const categories = document.querySelectorAll<HTMLElement>('[data-faq-category]');

  if (navLinks.length && categories.length) {
    const setActive = (slug: string) => {
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.dataset.target === slug);
      });
    };

    const faqObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: '-140px 0px -70% 0px' },
    );

    categories.forEach((category) => faqObserver.observe(category));
    signal.addEventListener('abort', () => faqObserver.disconnect());
  }
});
