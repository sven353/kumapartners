/* Share action: native Web Share where available, copy link as the fallback.
   Only the public page address is shared: never answers, form state or personal data. */
(function () {
  'use strict';
  var btns = document.querySelectorAll('[data-share]');
  if (!btns.length) return;

  function shareUrl(b) {
    var base = b.getAttribute('data-share-url') || '';
    try {
      var u = new URL(base);
      u.search = ''; u.hash = '';
      // Keep the cohort only when the visitor arrived on, or chose, a specific cohort.
      if (/\/offsite\/norrsken-community$/.test(u.pathname)) {
        var t = new URLSearchParams(window.location.search).get('track');
        if (t === 'first-time' || t === 'experienced') u.searchParams.set('track', t);
      }
      return u.toString();
    } catch (e) { return base; }
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      ok ? res() : rej(new Error('copy failed'));
    });
  }

  Array.prototype.forEach.call(btns, function (b) {
    var status = b.parentNode.querySelector('[data-share-status]');
    var timer;
    function say(msg) {
      if (!status) return;
      status.textContent = msg;
      clearTimeout(timer);
      timer = setTimeout(function () { status.textContent = ''; }, 5000);
    }
    b.addEventListener('click', function () {
      var url = shareUrl(b);
      var data = { title: b.getAttribute('data-share-title') || document.title, text: b.getAttribute('data-share-text') || '', url: url };
      if (navigator.share) {
        navigator.share(data).catch(function (err) {
          if (err && err.name === 'AbortError') return; // the visitor closed the share sheet
          copy(url).then(function () { say('Link copied. Paste it into a message to a fellow founder.'); }, function () { say('Sharing is not available here. Copy the address from your browser bar.'); });
        });
        return;
      }
      copy(url).then(function () { say('Link copied. Paste it into a message to a fellow founder.'); }, function () { say('Copying is not available here. Copy the address from your browser bar.'); });
    });
  });
})();
