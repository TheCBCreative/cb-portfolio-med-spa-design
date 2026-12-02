/* a11y-gate config. Run `npm run build`, then `npm run a11y`. Audits one page of
   every template, served from the static build. (A full crawl finds ~170 URLs,
   most of them repeats of the treatment and tag templates.) */
const PORT = 8777;
const origin = `http://localhost:${PORT}`;

module.exports = {
  urls: [
    '/',
    '/about/',
    '/services/',
    '/services/advanced-skin/',
    '/services/advanced-skin/concerns/fine-lines/',
    '/services/advanced-skin/microneedling/',
    '/services/injectables/',
    '/services/injectables/concerns/lips/',
    '/services/iv-lounge/',
    '/memberships/',
    '/shop/',
    '/faq/',
    '/contact/',
    '/events/',
    '/careers/',
    '/policies/',
    '/blog/',
    '/blog/building-a-simple-skincare-routine/',
    '/blog/tag/skincare/',
    '/styleguide/',
    '/404.html',
  ].map((p) => origin + p),
  server: {
    command: `node scripts/serve-dist.mjs ${PORT}`,
    /* Probe a tiny file, so the readiness check doesn't download a whole page. */
    url: `${origin}/robots.txt`,
    readyTimeout: 15000,
  },
  failOn: 'serious',
  concurrency: 4,
  jsonReport: null,
};
