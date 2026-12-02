// Sitewide scroll reveal. Pairs with .reveal / .reveal-row in animations.css,
// and .reveal-line for components that animate their own part (an underline).
//
// Adds .is-in-view once, as an element first comes into view, and then leaves it
// alone. (It used to replay on the way back up, but on phones the browser toolbar
// growing and shrinking moved elements back and forth across the edge, so they
// flickered.) Reduced-motion visitors and browsers without IntersectionObserver
// get everything visible at once.
//
// Timing, from the motion tokens in design-system.css:
// - Content already in view on load joins the page entrance: it starts after the
//   last .load-fade step, in reading order.
// - Items arriving together stagger in reading order, --stagger-row apart, capped
//   so a long row never trails in late.
// - .reveal-row children are watched one by one, so a row that stacks into a tall
//   column on phones reveals card by card.
(function () {
  // The global rule (animations.css hides these from the first frame; keep the two lists identical).
  var AUTO = 'h1, h2, h3, h4, h5, h6, p, li, figure, picture, img, blockquote, dl, table, form, iframe, .cta, a, nav, [role="search"]';
  var SKIP = '.reveal, .reveal-row, .reveal-line, .rv, [class*="load-fade"], [data-reveal="off"], [data-concern-view], header, dialog, [hidden]';
  // A block in a strip that scrolls sideways (the Instagram row on phones) reveals with its strip:
  // tiles off to the side would otherwise stay hidden until swiped to, then pop in mid-swipe.
  function sidewaysStrip(el) {
    var parent = el.parentElement;
    var x = parent && getComputedStyle(parent).overflowX;
    return x === 'auto' || x === 'scroll' ? parent : null;
  }
  document.querySelectorAll('main, footer').forEach(function (root) {
    root.querySelectorAll(AUTO).forEach(function (el) {
      if (el.closest(SKIP) || (el.parentElement && el.parentElement.closest(AUTO))) return;
      (sidewaysStrip(el) || el).classList.add('reveal');
    });
  });

  var blocks = Array.prototype.slice.call(document.querySelectorAll('.reveal, .reveal-line'));
  var items = [];
  // A row that scrolls sideways is watched as one: when it comes into view, all its items play in.
  var groupOf = new Map();
  document.querySelectorAll('.reveal-row').forEach(function (row) {
    var kids = Array.prototype.slice.call(row.children);
    Array.prototype.push.apply(items, kids);
    if (kids.length && sidewaysStrip(kids[0]) === row) groupOf.set(row, kids);
  });
  var all = blocks.concat(items);
  if (!all.length) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    all.forEach(function (el) { el.classList.add('is-in-view'); });
    return;
  }

  var rootStyle = getComputedStyle(document.documentElement);
  var MAX_STAGGER_STEPS = parseFloat(rootStyle.getPropertyValue('--stagger-max-steps')) || Infinity; // the token is the one source
  function ms(token) {
    var v = rootStyle.getPropertyValue(token).trim();
    return /ms$/.test(v) ? parseFloat(v) : parseFloat(v) * 1000;
  }
  var stagger = ms('--stagger-row');

  // Where the page entrance ends: half a step after its last step, as in animations.css.
  var lastStep = -1;
  document.querySelectorAll('.load-fade, .load-fade-in').forEach(function (el) {
    lastStep = Math.max(lastStep, parseFloat(getComputedStyle(el).getPropertyValue('--enter-step')) || 0);
  });
  // After an in-site navigation, content already on screen starts at once, alongside the page's
  // text entrance, rather than waiting it out: the visitor has already waited for the tap.
  var arrivedInSite = document.documentElement.dataset.arrival === 'in-site';
  var afterEntrance = arrivedInSite ? 0 : (lastStep + 1.5) * ms('--stagger-banner');

  function show(entering, offset) {
    entering.sort(function (a, b) {
      return a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
    entering.forEach(function (entry, k) {
      var el = entry.target;
      if (el.classList.contains('is-in-view')) return; // once only: a second pass would restart it
      el.style.animationDelay = offset + Math.min(k, MAX_STAGGER_STEPS) * stagger + 'ms';
      el.classList.add('is-in-view');
    });
  }

  // On arrival (fresh load, back/forward, a deep link or a reload partway down), anything already
  // on screen reveals, even in the bottom strip that scrolling waits for; otherwise it would sit
  // invisible until the reader scrolls.
  function onScreen(entry) {
    var box = entry.boundingClientRect;
    return box.bottom > 0 && box.top < window.innerHeight;
  }

  function watch(bottomMargin) {
    var first = true;
    var observer = new IntersectionObserver(function (entries) {
      var arriving = first;
      first = false;
      var entering = entries.filter(function (e) { return e.isIntersecting || (arriving && onScreen(e)); });
      var shown = [];
      entering.forEach(function (e) {
        var kids = groupOf.get(e.target);
        if (kids) kids.forEach(function (kid) { shown.push({ target: kid }); });
        else shown.push(e);
      });
      show(shown, arriving ? afterEntrance : 0);
      entering.forEach(function (e) { observer.unobserve(e.target); });
    }, { threshold: 0, rootMargin: '0px 0px ' + bottomMargin + ' 0px' });
    return observer;
  }

  // Starts once an element's top passes the lower 10% of the screen. Anything
  // so near the end of the page that it can never get that high reveals as soon
  // as it shows instead.
  var main = watch('-10%');
  var nearEnd = watch('0px');
  var lowestTop = document.documentElement.scrollHeight - window.innerHeight * 0.1;
  var grouped = new Set();
  groupOf.forEach(function (kids) { kids.forEach(function (kid) { grouped.add(kid); }); });
  all.filter(function (el) { return !grouped.has(el); }).concat(Array.from(groupOf.keys())).forEach(function (el) {
    var top = el.getBoundingClientRect().top + window.scrollY;
    (top > lowestTop ? nearEnd : main).observe(el);
  });

  // A deep link (#gift-cards) or a reload restores the scroll position after the first check ran
  // at the top of the page. Once the page has settled, reveal anything on screen still hidden.
  function sweep() {
    var missed = all.filter(function (el) {
      return !el.classList.contains('is-in-view') && onScreen({ boundingClientRect: el.getBoundingClientRect() });
    });
    show(missed.map(function (el) { return { target: el }; }), 0);
    missed.forEach(function (el) { main.unobserve(el); nearEnd.unobserve(el); });
  }
  function afterSettle() {
    requestAnimationFrame(function () { requestAnimationFrame(sweep); });
  }
  // Check early (the jump lands within a frame or two) and again once images have loaded.
  setTimeout(sweep, 250);
  if (document.readyState === 'complete') afterSettle();
  else window.addEventListener('load', afterSettle, { once: true });
}());
