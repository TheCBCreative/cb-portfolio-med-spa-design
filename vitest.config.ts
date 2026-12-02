/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

/* Unit and content-integrity tests. The browser tests live in tests/e2e (Playwright).
   Astro's Vite config lets tests import photos the way the site does, with their real sizes. */
export default getViteConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    /* The style guide reads design-system.css with ?raw, which Vitest otherwise stubs to an empty string. */
    css: { include: [/design-system\.css/] },
  },
});
