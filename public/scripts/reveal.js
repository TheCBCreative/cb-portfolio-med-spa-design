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
  var blocks = Array.prototype.slice.call(document.querySelectorAll('.reveal, .reveal-line'));
  var items = [];
  document.querySelectorAll('.reveal-row').forEach(function (row) {
    Array.prototype.push.apply(items, Array.prototype.slice.call(row.children));
  });
  var all = blocks.concat(items);
  if (!all.length) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    all.forEach(function (el) { el.classList.add('is-in-view', 'is-settled'); });
    return;
  }

  var MAX_STAGGER_STEPS = 5;
  var rootStyle = getComputedStyle(document.documentElement);
  function ms(token) {
    var v = rootStyle.getPropertyValue(token).trim();
    return /ms$/.test(v) ? parseFloat(v) : parseFloat(v) * 1000;
  }
  var stagger = ms('--stagger-row');
  var duration = ms('--duration-entrance');

  // Where the page entrance ends: half a step after its last step, as in animations.css.
  var lastStep = -1;
  document.querySelectorAll('.load-fade, .load-fade-in').forEach(function (el) {
    lastStep = Math.max(lastStep, parseFloat(getComputedStyle(el).getPropertyValue('--enter-step')) || 0);
  });
  var afterEntrance = (lastStep + 1.5) * ms('--stagger-banner');

  function show(entering, offset) {
    entering.sort(function (a, b) {
      return a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
    entering.forEach(function (entry, k) {
      var el = entry.target;
      var delay = offset + Math.min(k, MAX_STAGGER_STEPS) * stagger;
      clearTimeout(el._settle);
      el.classList.remove('is-settled');
      el.style.transitionDelay = delay + 'ms';
      el.classList.add('is-in-view');
      // Once the entrance has played, drop the delay so hover transitions start at once.
      el._settle = setTimeout(function () {
        el.style.transitionDelay = '';
        el.classList.add('is-settled');
      }, delay + duration);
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
      show(entering, arriving ? afterEntrance : 0);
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
  all.forEach(function (el) {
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
