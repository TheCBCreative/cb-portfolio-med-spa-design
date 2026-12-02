/* Scroll-spy for the sidebar's active-category bar; an opened answer eases into view (lib/answer-into-view). */
import '../../../lib/interaction/answer-into-view';

let faqObserver: IntersectionObserver | undefined;

document.addEventListener('astro:page-load', () => {
  faqObserver?.disconnect();

  const navLinks = document.querySelectorAll<HTMLAnchorElement>('[data-faq-nav-link]');
  const categories = document.querySelectorAll<HTMLElement>('[data-faq-category]');

  if (navLinks.length && categories.length) {
    const setActive = (slug: string) => {
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.dataset.target === slug);
      });
    };

    faqObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: '-140px 0px -70% 0px' },
    );

    categories.forEach((category) => faqObserver!.observe(category));
  }
});
