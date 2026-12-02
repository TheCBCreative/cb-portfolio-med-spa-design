/* Sitewide navigation structure. */

export interface NavLink {
  label: string;
  href: string;
}

/* Main navigation, in the order a visitor decides: what's offered and what it costs, who we are and
   what we know, then help. Contact stays last, where people look for it. */
export const navLinks: NavLink[] = [
  { label: 'Home', href: '/' },
  { label: 'Services', href: '/services' },
  { label: 'Memberships', href: '/memberships' },
  { label: 'Our Story', href: '/about' },
  { label: 'Blog', href: '/blog' },
  { label: 'Shop', href: '/shop' },
  { label: 'FAQ', href: '/faq' },
  { label: 'Contact', href: '/contact' },
];

/* Footer bottom-bar links. */
export const footerLinks: NavLink[] = [
  { label: 'Gift Cards', href: '/memberships#gift-cards' },
  { label: 'Events', href: '/events' },
  { label: 'Careers', href: '/careers' },
  { label: 'Contact', href: '/contact' },
  { label: 'Policies', href: '/policies' },
];
