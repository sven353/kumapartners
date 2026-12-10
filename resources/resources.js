/* Necessary Endings: enlarge dialog, copy link, local-only worksheet. No tracking, no storage, no external requests. */
(function () {
  'use strict';
  var dlg = document.getElementById('ne-dlg');
  var openers = Array.prototype.slice.call(document.querySelectorAll('[data-ne-open]'));
  var lastOpener = null;
  openers.forEach(function (btn) {
    btn.addEventListener('click', function () {
      lastOpener = btn;
      if (dlg && typeof dlg.showModal === 'function') { dlg.showModal(); }
      else { window.location.href = document.querySelector('.ne-zoom img').getAttribute('src'); }
    });
  });
  if (dlg) {
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { if (lastOpener) lastOpener.focus(); });
  }

  var copy = document.querySelector('[data-ne-copy]');
  var out = document.querySelector('[data-ne-copied]');
  var urlEl = document.getElementById('ne-url');
  if (copy && urlEl) {
    copy.addEventListener('click', function () {
      var url = urlEl.textContent.trim();
      function done(ok) { if (out) { out.textContent = ok ? 'Link copied.' : 'Copy failed. Select the address and copy it.'; setTimeout(function () { out.textContent = ''; }, 4000); } }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(false); });
      } else {
        try {
          var r = document.createRange(); r.selectNodeContents(urlEl);
          var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
          done(document.execCommand('copy'));
        } catch (e) { done(false); }
      }
    });
  }

  // Worksheet: answers live only in the page. Nothing is stored, sent or logged.
  var fields = Array.prototype.slice.call(document.querySelectorAll('.ws-f textarea'));
  var btnPrint = document.querySelector('[data-ws-print]');
  var btnClear = document.querySelector('[data-ws-clear]');
  var box = document.querySelector('[data-ws-confirm]');
  var status = document.querySelector('[data-ws-status]');
  function say(t) { if (status) { status.textContent = t; setTimeout(function () { status.textContent = ''; }, 5000); } }
  function filled() { return fields.some(function (f) { return f.value.trim() !== ''; }); }
  if (btnPrint) {
    btnPrint.hidden = false;
    btnPrint.addEventListener('click', function () {
      document.body.classList.add('print-ws');
      var off = function () { document.body.classList.remove('print-ws'); window.removeEventListener('afterprint', off); };
      window.addEventListener('afterprint', off);
      window.print();
    });
  }
  if (btnClear) {
    btnClear.hidden = false;
    var yes = box && box.querySelector('[data-ws-yes]');
    var no = box && box.querySelector('[data-ws-no]');
    function wipe() { fields.forEach(function (f) { f.value = ''; }); if (box) box.hidden = true; say('Answers cleared.'); btnClear.focus(); }
    btnClear.addEventListener('click', function () {
      if (!filled()) { say('There are no answers to clear.'); return; }
      if (box) { box.hidden = false; if (yes) yes.focus(); }
    });
    if (yes) yes.addEventListener('click', wipe);
    if (no) no.addEventListener('click', function () { box.hidden = true; btnClear.focus(); });
    if (box) box.addEventListener('keydown', function (e) { if (e.key === 'Escape') { box.hidden = true; btnClear.focus(); } });
  }
})();
