/* Annual review and planning resource page. No storage, no network requests, no analytics. */
(function () {
  'use strict';

  var canonicalEl = document.querySelector('link[rel="canonical"]');
  var CANONICAL = canonicalEl ? canonicalEl.href : location.href;

  /* JS-only controls stay hidden until the script runs */
  document.querySelectorAll('[data-ar-print],[data-ar-copy]').forEach(function (el) { el.hidden = false; });

  /* workbook preview dialog: previous and next, Escape, focus trap, focus restored */
  var dlg = document.getElementById('ar-dlg');
  var img = document.getElementById('ar-dlg-img');
  var title = document.getElementById('ar-dlg-t');
  var count = document.getElementById('ar-dlg-n');
  var pdf = document.getElementById('ar-dlg-pdf');
  var openers = Array.prototype.slice.call(document.querySelectorAll('[data-ar-open]'));
  var opener = null;
  var current = 0;
  var base = '/assets/resources/annual-review-and-planning/annual-review-workbook-page-';
  var pdfBase = '/assets/resources/annual-review-and-planning/kuma-partners-2026-review-2027-plan-workbook.pdf';

  function show(i) {
    var n = openers.length;
    current = (i + n) % n;
    var b = openers[current];
    var page = b.getAttribute('data-page');
    img.src = base + page + '-1100.webp';
    img.alt = b.getAttribute('data-alt') || '';
    title.textContent = 'Workbook page ' + page + ': ' + (b.getAttribute('data-title') || '');
    count.textContent = 'Page ' + page + ' of ' + n;
    pdf.href = pdfBase + '#page=' + page;
  }
  function focusables() {
    return Array.prototype.slice.call(dlg.querySelectorAll('button,a[href]')).filter(function (e) { return !e.disabled && e.offsetParent !== null; });
  }
  function openDlg(btn) {
    opener = btn;
    show(openers.indexOf(btn));
    if (typeof dlg.showModal === 'function') { dlg.showModal(); } else { dlg.setAttribute('open', ''); }
    var close = dlg.querySelector('[data-ar-close]');
    if (close) { close.focus(); }
  }
  function closeDlg() {
    if (typeof dlg.close === 'function') { dlg.close(); } else { dlg.removeAttribute('open'); returnFocus(); }
  }
  function returnFocus() { if (opener && opener.focus) { opener.focus(); } }

  if (dlg && openers.length) {
    openers.forEach(function (b) { b.addEventListener('click', function () { openDlg(b); }); });
    dlg.addEventListener('close', returnFocus);
    dlg.addEventListener('click', function (e) {
      var t = e.target;
      if (t === dlg) { closeDlg(); return; }
      if (!t.closest) { return; }
      if (t.closest('[data-ar-close]')) { closeDlg(); }
      else if (t.closest('[data-ar-prev]')) { show(current - 1); }
      else if (t.closest('[data-ar-next]')) { show(current + 1); }
    });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && typeof dlg.showModal !== 'function') { closeDlg(); return; }
      if (e.key === 'ArrowLeft') { show(current - 1); e.preventDefault(); return; }
      if (e.key === 'ArrowRight') { show(current + 1); e.preventDefault(); return; }
      if (e.key === 'Tab') {
        var f = focusables();
        if (!f.length) { return; }
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
        else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
      }
    });
  }

  /* copy link: announces only after the copy has succeeded */
  var status = document.querySelector('[data-ar-status]');
  function say(msg) { if (status) { status.textContent = ''; setTimeout(function () { status.textContent = msg; }, 30); } }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  var copyBtn = document.querySelector('[data-ar-copy]');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var fail = function () { say('The link could not be copied. Select the address shown below and copy it.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(CANONICAL).then(function () { say('Link copied.'); }, function () {
          if (legacyCopy(CANONICAL)) { say('Link copied.'); } else { fail(); }
        });
      } else if (legacyCopy(CANONICAL)) { say('Link copied.'); } else { fail(); }
    });
  }

  /* print the facilitation agenda on its own */
  document.querySelectorAll('[data-ar-print]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.body.classList.add('print-guide');
      var done = function () { document.body.classList.remove('print-guide'); window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      window.print();
    });
  });
})();
