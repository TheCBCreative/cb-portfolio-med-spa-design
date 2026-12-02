// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { SITE_URL } from './src/lib/content/site-url.mjs';

// https://astro.build/config
export default defineConfig({
  site: SITE_URL,

  /* Concept demo: every page is prerendered and there is no server. */
  output: 'static',

  /* Bundled CSS/JS go under /_cascade instead of the default /_astro, so this
     demo can't collide with another Astro demo served from the same domain. */
  build: { assets: '_cascade' },

  /*
   * Every public page is fully static and small, so prefetching a linked page
   * the instant it scrolls into view costs little and makes in-site
   * navigation (nav links, footer, service cards, "keep reading") feel
   * instant rather than waiting for a click to trigger the fetch. Astro only
   * ever prefetches same-origin links, so this can't leak a fetch out to an
   * external site.
   */
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport',
  },

  integrations: [
    sitemap({
      // The /privacy redirect and the style guide stay out of the sitemap.
      filter: (page) => !page.endsWith('/privacy/') && !page.endsWith('/styleguide/'),
    }),
  ],
});
