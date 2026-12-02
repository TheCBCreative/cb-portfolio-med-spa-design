import { defineConfig, devices } from '@playwright/test';

/* End-to-end tests against the production build in dist/ (`npm run test:e2e` builds first).
   Desktop and Android run in Chrome (locally the installed Google Chrome; CI installs Playwright's
   Chromium). The iPhone project runs in WebKit, the engine behind every iPhone browser, Chrome
   included, so Safari-side bugs are caught too. */
const PORT = 4322;
const channel = process.env.CI ? undefined : 'chrome';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel, viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel } },
    { name: 'iphone', use: { ...devices['iPhone 14'] } },
  ],
  /* The same static server as the a11y gate (scripts/serve-dist.mjs). */
  webServer: {
    command: `node scripts/serve-dist.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}/robots.txt`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
