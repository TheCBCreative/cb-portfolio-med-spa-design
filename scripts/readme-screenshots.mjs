#!/usr/bin/env node
/* Retakes the README screenshots in docs/screenshots from the built site, so they never fall behind
   the design. Usage: npm run build && npm run docs:screenshots
   Each shot is a real page in its settled state (entrance animations finished), saved as WebP. */
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const PORT = 4331;
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = 'docs/screenshots';
const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.25 }; // 1600×1000
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

const SHOTS = [
  { file: 'home', path: '/', device: DESKTOP, settle: 3500 },
  { file: 'concern-view', path: '/services/injectables/concerns/lips/', device: DESKTOP, settle: 2500 },
  {
    file: 'styleguide',
    path: '/styleguide/',
    device: DESKTOP,
    settle: 1500,
    // The background themes section, with the solid header above it.
    scrollTo: (page) =>
      page.evaluate(() => {
        const heading = [...document.querySelectorAll('h2')].find((h) => h.textContent?.trim() === 'Background themes');
        const eyebrow = heading?.previousElementSibling ?? heading;
        if (eyebrow) window.scrollTo(0, eyebrow.getBoundingClientRect().top + window.scrollY - 120);
      }),
  },
  { file: 'phone-service', path: '/services/advanced-skin/', device: PHONE, settle: 2500 },
];

const server = spawn('node', ['scripts/serve-dist.mjs', String(PORT)], { stdio: 'ignore' });
try {
  await waitForServer();
  const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
  for (const shot of SHOTS) {
    const page = await browser.newPage(shot.device);
    await page.goto(BASE + shot.path, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    if (shot.scrollTo) await shot.scrollTo(page);
    await page.waitForTimeout(shot.settle);
    const png = await page.screenshot();
    await sharp(png).webp({ quality: 82 }).toFile(`${OUT}/${shot.file}.webp`);
    console.log(`${OUT}/${shot.file}.webp`);
    await page.close();
  }
  await browser.close();
} finally {
  server.kill();
}

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`${BASE}/robots.txt`)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('dist server did not start; run npm run build first');
}
