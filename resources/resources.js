/* Necessary Endings: enlarge dialog and copy-link. No tracking, no external requests. */
(function () {
  'use strict';
  var dlg = document.getElementById('ne-dlg');
  var openBtn = document.querySelector('[data-ne-open]');
  if (dlg && openBtn && typeof dlg.showModal === 'function') {
    openBtn.addEventListener('click', function () { dlg.showModal(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { openBtn.focus(); });
  } else if (openBtn) {
    // No dialog support: open the original image in the same tab, the browser then offers its own zoom
    openBtn.addEventListener('click', function () { window.location.href = openBtn.querySelector('img').getAttribute('src'); });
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
})();
