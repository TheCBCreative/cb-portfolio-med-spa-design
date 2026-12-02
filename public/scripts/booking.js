/* Concept demo: booking is turned off. Every "Book" link (they all point at
   #book-now) opens a small dialog explaining that instead of a booking widget. */
(function () {
  if (window.__demoBookingBooted) return;
  window.__demoBookingBooted = true;

  var dialog;
  function getDialog() {
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.className = 'demo-dialog';
    dialog.setAttribute('aria-labelledby', 'demo-dialog-title');
    dialog.innerHTML =
      '<h2 id="demo-dialog-title">Booking is off in this demo</h2>' +
      '<p>Cascade Aesthetics is a concept site, not a real business. On a live site, ' +
      'this button opens the online booking system.</p>' +
      '<form method="dialog"><button class="btn-primary" autofocus>Close</button></form>';
    dialog.addEventListener('close', function () {
      if (location.hash === '#book-now') history.replaceState(null, '', location.pathname + location.search);
    });
    document.body.appendChild(dialog);
    return dialog;
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href$="#book-now"]');
    if (!link) return;
    e.preventDefault();
    getDialog().showModal();
  });

  if (location.hash === '#book-now') getDialog().showModal();
})();
