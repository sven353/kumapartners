/* Karisma resource page. No storage, no network requests, no analytics. */
(function () {
  'use strict';

  var canonicalEl = document.querySelector('link[rel="canonical"]');
  var CANONICAL = canonicalEl ? canonicalEl.href : location.href;

  /* JS-only controls stay hidden until the script runs */
  document.querySelectorAll('[data-kr-print],[data-kr-copy]').forEach(function (el) { el.hidden = false; });

  /* workbook preview dialog */
  var dlg = document.getElementById('kr-dlg');
  var img = document.getElementById('kr-dlg-img');
  var title = document.getElementById('kr-dlg-t');
  var pdf = document.getElementById('kr-dlg-pdf');
  var opener = null;
  var base = '/assets/resources/karisma/karisma-workbook-page-';
  var pdfBase = '/assets/resources/karisma/karisma-2026-review-2027-plan-workbook.pdf';

  function openDlg(btn) {
    var n = btn.getAttribute('data-page');
    opener = btn;
    img.src = base + n + '-1100.webp';
    img.alt = btn.getAttribute('data-alt') || '';
    title.textContent = 'Workbook page ' + n + ': ' + (btn.getAttribute('data-title') || '');
    pdf.href = pdfBase + '#page=' + n;
    if (typeof dlg.showModal === 'function') { dlg.showModal(); } else { dlg.setAttribute('open', ''); }
    var close = dlg.querySelector('[data-kr-close]');
    if (close) { close.focus(); }
  }
  function closeDlg() {
    if (typeof dlg.close === 'function') { dlg.close(); } else { dlg.removeAttribute('open'); returnFocus(); }
  }
  function returnFocus() { if (opener && opener.focus) { opener.focus(); } }

  if (dlg) {
    document.querySelectorAll('[data-kr-open]').forEach(function (b) {
      b.addEventListener('click', function () { openDlg(b); });
    });
    dlg.addEventListener('close', returnFocus);
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || (e.target.closest && e.target.closest('[data-kr-close]'))) { closeDlg(); }
    });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && typeof dlg.showModal !== 'function') { closeDlg(); }
    });
  }

  /* copy link: announces only after the copy has succeeded */
  var status = document.querySelector('[data-kr-status]');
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
  var copyBtn = document.querySelector('[data-kr-copy]');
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

  /* print the facilitation guide on its own */
  document.querySelectorAll('[data-kr-print]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.body.classList.add('print-guide');
      var done = function () { document.body.classList.remove('print-guide'); window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      window.print();
    });
  });
})();
