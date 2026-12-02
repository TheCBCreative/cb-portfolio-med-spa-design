/* Content collections. The schemas live in src/schemas, grouped by area; this file only registers them. */

import { sharedConcernModals, services, servicesPageCopy } from './schemas/services';
import { homePage, siteCopy } from './schemas/home';
import {
  aboutPage,
  blogPage,
  careersPage,
  contactPage,
  eventsPage,
  faqPage,
  membershipsPage,
  notFoundPage,
  policiesPage,
  shopPage,
  styleguidePage,
} from './schemas/pages';
import { team, testimonials } from './schemas/people-and-events';

// Blog posts and events are placeholder data in src/lib (post-store.ts, events.ts), not collections.
export const collections = {
  services,
  team,
  testimonials,
  homePage,
  aboutPage,
  membershipsPage,
  faqPage,
  sharedConcernModals,
  servicesPageCopy,
  siteCopy,
  contactPage,
  eventsPage,
  policiesPage,
  careersPage,
  shopPage,
  blogPage,
  notFoundPage,
  styleguidePage,
};
