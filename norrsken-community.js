// Founders offsite page (/offsite/norrsken-community): cohort selection, three-step application and Netlify Forms AJAX submit.
document.addEventListener('DOMContentLoaded', function () {
  var cfg = window.JO || { max: 15, closed: false, earlyUntil: '2026-12-31T23:59:59+01:00', tracks: { 'first-time': { taken: 0, closeAt: '' }, 'experienced': { taken: 0, closeAt: '' } } };
  var now = new Date();
  var early = new Date(cfg.earlyUntil);
  var tier = now <= early ? 'early' : 'standard';

  var root = document.documentElement;
  root.classList.add('js-track');
  var TRACKS = ['first-time', 'experienced'];
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-track]'));
  var onlys = Array.prototype.slice.call(document.querySelectorAll('[data-track-only]'));
  var form = document.getElementById('norrsken-community-form');
  var radios = form ? Array.prototype.slice.call(form.querySelectorAll('input[data-cohort]')) : [];
  var heroRadios = Array.prototype.slice.call(document.querySelectorAll('input[data-hero-track]'));
  var prioBoxes = form ? Array.prototype.slice.call(form.querySelectorAll('input[data-priority]')) : [];
  var prioField = document.getElementById('field-priorities');
  var prioNotice = form ? form.querySelector('[data-prio-notice]') : null;
  var current = 'experienced';

  // Early-bird expiry: remove the early price everywhere once the date has passed
  if (tier !== 'early') {
    Array.prototype.forEach.call(document.querySelectorAll('[data-early]'), function (el) { el.parentNode.removeChild(el); });
  }

  function info(t) {
    var c = (cfg.tracks && cfg.tracks[t]) || { taken: 0, closeAt: '' };
    var closeAt = c.closeAt ? new Date(c.closeAt) : null;
    return { taken: c.taken || 0, closeAt: closeAt, open: !cfg.closed && c.taken < cfg.max && (!closeAt || now <= closeAt) };
  }

  // A selected cohort must never show an empty panel. If the selected cohort does not render its dates and six
  // challenges, fail open: show both cohorts (the content is in the HTML for both) instead of a blank card.
  function visibleCount(sel) {
    var n = 0;
    Array.prototype.forEach.call(document.querySelectorAll('#panel-track ' + sel), function (el) { if (el.getClientRects().length) n++; });
    return n;
  }
  function verifyPanel(t) {
    var panel = document.getElementById('panel-track');
    if (!panel) return;
    panel.hidden = false;
    var ok = visibleCount('.jo-track-dates [data-track-only="' + t + '"]') === 3 && visibleCount('.nx-nav-grid[data-track-only="' + t + '"] li') === 6 && visibleCount('.nx-desc [data-track-only="' + t + '"]') === 1;
    if (!ok) { root.classList.remove('js-track'); if (window.console && console.warn) console.warn('Cohort panel did not render for ' + t + '; showing both cohorts.'); }
  }
  function groupOf(b) { return b.closest('[data-track-only]'); }
  function shown(b) { var g = groupOf(b); return !g || !g.hidden; }
  var otherBox = document.getElementById('pri-other');
  var otherWrap = document.getElementById('other-wrap');
  var otherText = document.getElementById('jo-other');
  var otherField = document.getElementById('field-other');
  function pickedTopics() {
    return prioBoxes.filter(function (b) { return b.checked && shown(b); }).map(function (b) { return b.value; });
  }
  // The typed text is kept while Other challenges is unticked, but only sent while it is ticked
  function syncOther() {
    var on = !!(otherBox && otherBox.checked);
    if (otherWrap) otherWrap.hidden = !on;
    if (otherBox) otherBox.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (otherField) otherField.value = on && otherText ? otherText.value.trim() : '';
    if (!on && otherText && otherText.getAttribute('aria-invalid') === 'true') clearErr(otherText);
  }
  function syncPriorities() {
    var picked = pickedTopics();
    if (prioField) prioField.value = picked.join(' | ');
    syncOther();
    prioBoxes.forEach(function (b) {
      var visible = shown(b);
      b.disabled = !visible || (!b.checked && picked.length >= 3);
      var pill = b.closest('.checkbox-pill'); if (pill) pill.style.opacity = (visible && b.disabled) ? '.55' : '';
    });
    return picked;
  }

  // Root cause of the blank cohort panel: the shared landing script (index-v2.js) binds a generic tab handler to every
  // role="tablist". Both cohort tabs control this one panel, so after any tab click or arrow key the handler sets
  // panel.hidden = true for the unselected tab, leaving a selected tab above an empty area. The cohort panel is never
  // meant to be hidden, so it is held open here without touching the locked landing script.
  (function () {
    var p = document.getElementById('panel-track');
    if (!p || !window.MutationObserver) return;
    p.hidden = false;
    new MutationObserver(function () { if (p.hidden) p.hidden = false; }).observe(p, { attributes: true, attributeFilter: ['hidden'] });
  })();

  function setTrack(t, opts) {
    opts = opts || {};
    var changed = t !== current;
    current = t;
    tabs.forEach(function (b) {
      var on = b.getAttribute('data-track') === t;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    heroRadios.forEach(function (r) { r.checked = r.getAttribute('data-hero-track') === t; });
    Array.prototype.forEach.call(document.querySelectorAll('a[data-cta="worksheet"]'), function (a) { a.setAttribute('href', '/offsite/norrsken-community/worksheet?track=' + encodeURIComponent(t)); });
    onlys.forEach(function (el) { el.hidden = el.getAttribute('data-track-only') !== t; });
    // topics belong to a cohort; tell the visitor when ticked topics are cleared instead of dropping them silently
    var cleared = 0;
    prioBoxes.forEach(function (b) { var g = groupOf(b); if (g && g.getAttribute('data-track-only') !== t && b.checked) { b.checked = false; cleared++; } });
    if (prioNotice) {
      if (cleared && changed) { prioNotice.textContent = 'You changed cohort, so the topics you ticked were cleared. Please choose from the list for this cohort.'; prioNotice.hidden = false; }
      else if (changed) { prioNotice.hidden = true; }
    }
    if (!opts.noRadio) radios.forEach(function (r) { r.checked = r.getAttribute('data-cohort') === t; });
    syncPriorities();
    var panel = document.getElementById('panel-track');
    if (panel) panel.setAttribute('aria-labelledby', 'tab-' + t);
    verifyPanel(t);
    if (opts.focus) { var tb = document.getElementById('tab-' + t); if (tb) tb.focus(); }
    if (opts.url) {
      try { var u = new URL(window.location.href); u.searchParams.set('track', t); history.pushState({ track: t }, '', u.toString()); } catch (x) { /* ignore */ }
    }
  }

  tabs.forEach(function (b, i) {
    b.addEventListener('click', function () { var t = b.getAttribute('data-track'); if (t !== current) setTrack(t, { url: true }); });
    b.addEventListener('keydown', function (e) {
      var k = e.key, n = -1;
      if (k === 'ArrowRight' || k === 'ArrowDown') n = (i + 1) % tabs.length;
      else if (k === 'ArrowLeft' || k === 'ArrowUp') n = (i + tabs.length - 1) % tabs.length;
      else if (k === 'Home') n = 0; else if (k === 'End') n = tabs.length - 1;
      if (n > -1) { e.preventDefault(); setTrack(tabs[n].getAttribute('data-track'), { focus: true, url: true }); }
    });
  });
  radios.forEach(function (r) { r.addEventListener('change', function () { if (r.checked) setTrack(r.getAttribute('data-cohort'), { url: true, noRadio: true }); }); });
  heroRadios.forEach(function (r) { r.addEventListener('change', function () { if (r.checked && r.getAttribute('data-hero-track') !== current) setTrack(r.getAttribute('data-hero-track'), { url: true }); }); });
  prioBoxes.forEach(function (b) { b.addEventListener('change', function () { syncPriorities(); if (prioNotice) prioNotice.hidden = true; if (b === otherBox && b.checked && otherText) otherText.focus({ preventScroll: true }); }); });
  if (otherText) otherText.addEventListener('input', function () { syncOther(); });

  // One validated source for the cohort: trim, lower case, accept an underscore for a hyphen, otherwise the default
  function normaliseTrack(v) {
    var t = String(v == null ? '' : v).trim().toLowerCase().replace(/_/g, '-');
    return TRACKS.indexOf(t) > -1 ? t : 'experienced';
  }
  function trackFromUrl() { return normaliseTrack(new URLSearchParams(window.location.search).get('track')); }
  setTrack(trackFromUrl(), {});
  window.addEventListener('popstate', function () { setTrack(trackFromUrl(), {}); });
  // Restored from the back/forward cache: render the cohort again from the address, never from a stale page
  window.addEventListener('pageshow', function (e) { if (e.persisted) setTrack(trackFromUrl(), {}); });

  // Quotation stays hidden until the owner switches showQuote on in the config file
  var quoteEl = document.querySelector('[data-quote]');
  if (quoteEl && cfg.showQuote === true) quoteEl.hidden = false;

  // Programme: expand or collapse every day, and open all days when printing
  var allBtn = document.querySelector('[data-prog-all]');
  var scheds = Array.prototype.slice.call(document.querySelectorAll('[data-sched]'));
  function setAll(open) { scheds.forEach(function (d) { d.open = open; }); if (allBtn) { allBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); allBtn.textContent = open ? 'Hide the detailed programme' : 'View the detailed programme'; } }
  if (allBtn) allBtn.addEventListener('click', function () { setAll(allBtn.getAttribute('aria-expanded') !== 'true'); });
  window.addEventListener('beforeprint', function () { scheds.forEach(function (d) { d.open = true; }); });
  setAll(true);

  // Sticky application button on small screens, hidden while the form or hero are in view
  var sticky = document.querySelector('[data-sticky]');
  if (sticky && 'IntersectionObserver' in window) {
    var hideFor = {}; 
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { hideFor[e.target.id] = e.isIntersecting; });
      sticky.hidden = !!(hideFor.top || hideFor.apply || hideFor.investment);
    }, { threshold: 0.05 });
    ['top', 'apply', 'investment'].forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }

  var closedPanel = document.querySelector('[data-jo-closed]');
  var successPanel = document.getElementById('review-success-panel');
  var params = new URLSearchParams(window.location.search);
  function showSuccess() {
    if (form) form.hidden = true;
    if (successPanel) {
      successPanel.hidden = false;
      successPanel.focus({ preventScroll: true });
      successPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // Shared field checks: text is trimmed, whitespace-only answers count as empty, no minimum length
  function validPhone(v) {
    if (!/^\+?[0-9()./\s-]+$/.test(v)) return false;
    var digits = v.replace(/\D/g, '').length;
    return digits >= 6 && digits <= 15;
  }
  function textLike(el) { return el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|email|tel|url|search|number)$/.test(el.type)); }
  function isBad(el, commit) {
    if (el.type === 'hidden' || el.disabled || el.name === 'bot-field') return false;
    if (el.id === 'jo-other') {
      if (commit) el.value = el.value.trim();
      return !!(otherBox && otherBox.checked) && el.value.trim() === '';
    }
    if (el.type === 'checkbox') return el.required && !el.checked;
    if (textLike(el)) {
      var trimmed = el.value.trim();
      if (commit && trimmed !== el.value) el.value = trimmed;
      if (el.id === 'jo-phone') return trimmed !== '' && !validPhone(trimmed);
      if (el.required && trimmed === '') return true;
      return trimmed !== '' && !el.checkValidity();
    }
    return !el.checkValidity();
  }

  // Future dates: a voluntary opt-in path with its own form, separate from applications
  var futureToggle = document.getElementById('future-toggle');
  var futureForm = document.getElementById('future-form');
  var futureSuccess = document.getElementById('future-success');
  var futureErr = futureForm ? futureForm.querySelector('[data-future-step-error]') : null;
  var futureFail = futureForm ? futureForm.querySelector('[data-future-error]') : null;
  var futureBtn = futureForm ? futureForm.querySelector('[data-future-submit]') : null;
  var futureBusy = false;
  function futureDone() {
    if (form) form.hidden = true;
    if (futureForm) futureForm.hidden = true;
    if (futureSuccess) { futureSuccess.hidden = false; futureSuccess.focus({ preventScroll: true }); futureSuccess.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }
  function setFuture(on) {
    if (!form || !futureForm) return;
    form.classList.toggle('is-future', on);
    futureForm.hidden = !on;
    if (on) {
      [['jo-name', 'fu-name'], ['jo-email', 'fu-email']].forEach(function (pair) {
        var a = document.getElementById(pair[0]), b = document.getElementById(pair[1]);
        if (a && b && !b.value && a.value) b.value = a.value;
      });
    }
  }
  if (futureForm) {
    futureForm.hidden = true;
    futureForm.noValidate = true;
    if (futureToggle) futureToggle.addEventListener('change', function () { setFuture(futureToggle.checked); if (futureToggle.checked) { var f = document.getElementById('fu-name'); if (f) f.focus({ preventScroll: true }); } });
    futureForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (futureBusy) return;
      var bad = [];
      Array.prototype.forEach.call(futureForm.querySelectorAll('input,select,textarea'), function (el) {
        clearErr(el);
        if (isBad(el, true)) { setErr(el, msgFor(el)); bad.push(el); }
      });
      if (bad.length) {
        var names = bad.map(label);
        futureErr.textContent = 'Please check: ' + names.join(', ') + '.'; futureErr.hidden = false; bad[0].focus(); return;
      }
      futureErr.hidden = true;
      futureBusy = true;
      var t = document.getElementById('future-time'); if (t) t.value = new Date().toISOString();
      if (futureFail) futureFail.hidden = true;
      var orig = futureBtn.innerHTML; futureBtn.disabled = true; futureBtn.textContent = 'Sending…';
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(futureForm)).toString() })
        .then(function (r) { if (!r.ok) throw new Error('Status ' + r.status); futureDone(); })
        .catch(function () { futureBusy = false; futureBtn.disabled = false; futureBtn.innerHTML = orig; if (futureFail) futureFail.hidden = false; });
    });
    futureForm.addEventListener('input', function (e) { var el = e.target; if (el.getAttribute && el.getAttribute('aria-invalid') === 'true' && !isBad(el)) clearErr(el); });
    futureForm.addEventListener('change', function (e) { var el = e.target; if (el.getAttribute && el.getAttribute('aria-invalid') === 'true' && !isBad(el)) clearErr(el); });
    var futureBack = futureForm.querySelector('[data-future-back]');
    if (futureBack) futureBack.addEventListener('click', function () { if (futureToggle) { futureToggle.checked = false; setFuture(false); futureToggle.focus(); } });
  }
  if (params.get('future') === '1') { futureDone(); return; }
  if (params.get('submitted') === '1') { showSuccess(); return; }
  if (!(info('first-time').open || info('experienced').open)) {
    if (form) form.hidden = true;
    if (closedPanel) closedPanel.hidden = false;
    if (futureForm) futureForm.hidden = false;
    return;
  }
  if (!form) return;

  // A full or closed cohort cannot be chosen
  radios.forEach(function (r) {
    var i = info(r.getAttribute('data-cohort'));
    if (!i.open) {
      r.disabled = true;
      var lab = r.closest('.checkbox-pill').querySelector('.pill-label');
      if (lab) lab.textContent += i.taken >= cfg.max ? ' (full)' : ' (applications closed)';
    }
  });

  var tierField = document.getElementById('field-price-tier');
  var timeField = document.getElementById('field-submission-time');
  var errorEl = form.querySelector('[data-review-error]');
  var stepError = form.querySelector('[data-step-error]');
  var btnSubmit = form.querySelector('[data-review-submit]');
  var btnNext = form.querySelector('[data-next]');
  var btnBack = form.querySelector('[data-back]');
  var steps = Array.prototype.slice.call(form.querySelectorAll('[data-step]'));
  var prog = Array.prototype.slice.call(form.querySelectorAll('[data-pstep]'));
  var wsField = document.getElementById('field-worksheet');
  try { var sent = localStorage.getItem('jo-worksheet-sent'); if (wsField && sent) wsField.value = 'Yes, sent ' + sent.slice(0, 10); } catch (x) { /* ignore */ }
  if (tierField) tierField.value = tier === 'early' ? 'Early-bird EUR 2,700 + VAT (pay by 31 December 2026)' : 'Standard EUR 3,000 + VAT';

  form.noValidate = true; // validation is done below, so errors are announced and focused
  var idx = 0;
  var submitting = false;

  function label(el) {
    if (el.getAttribute && el.getAttribute('data-short')) return el.getAttribute('data-short');
    var l = el.id && document.querySelector('label[for="' + el.id + '"]');
    if (l) return l.textContent.trim();
    var g = el.closest('.consent-row'); if (g) return 'Confirmation';
    return el.name || 'This field';
  }
  function clearErr(el) {
    el.removeAttribute('aria-invalid');
    var e = el.id && document.getElementById(el.id + '-err');
    if (e) e.parentNode.removeChild(e);
    var d = el.getAttribute('aria-describedby');
    if (d && el.id) { var nd = d.split(' ').filter(function (x) { return x !== el.id + '-err'; }).join(' '); if (nd) el.setAttribute('aria-describedby', nd); else el.removeAttribute('aria-describedby'); }
  }
  function setErr(el, msg) {
    clearErr(el);
    el.setAttribute('aria-invalid', 'true');
    if (!el.id) return;
    var p = document.createElement('span');
    p.className = 'nx-err'; p.id = el.id + '-err'; p.textContent = msg;
    var host = el.closest('.consent-row') || el;
    host.parentNode.insertBefore(p, host.nextSibling);
    el.setAttribute('aria-describedby', ((el.getAttribute('aria-describedby') || '') + ' ' + p.id).trim());
  }
  function msgFor(el) {
    var custom = el.getAttribute && el.getAttribute('data-err'); if (custom) return custom;
    if (el.type === 'checkbox') return 'Please confirm to continue.';
    if (el.type === 'email' && el.value && !el.validity.valid) return 'Enter a valid email address.';
    if (el.tagName === 'SELECT') return 'Please choose an option.';
    return 'Please complete this field.';
  }
  function validateStep(i) {
    var bad = [];
    var st = steps[i];
    Array.prototype.forEach.call(st.querySelectorAll('input,select,textarea'), function (el) {
      if (el.type === 'hidden' || el.disabled || el.name === 'bot-field' || el.hasAttribute('data-priority')) return;
      if (el.type === 'radio') return;
      clearErr(el);
      if (isBad(el, true)) { setErr(el, msgFor(el)); bad.push(el); }
    });
    if (i === 0 && !form.classList.contains('is-future')) {
      var chosen = radios.some(function (r) { return r.checked; });
      var first = radios[0];
      radios.forEach(clearErr);
      var grp = document.getElementById('cohort-group');
      var old = document.getElementById('cohort-err'); if (old) old.parentNode.removeChild(old);
      if (!chosen) {
        var m = document.createElement('span'); m.className = 'nx-err'; m.id = 'cohort-err'; m.textContent = 'Please choose a cohort.';
        grp.appendChild(m); first.setAttribute('aria-invalid', 'true'); first.setAttribute('aria-describedby', 'cohort-err');
        bad.unshift(first);
      }
    }
    if (i === 1) {
      var n = syncPriorities().length;
      var pg = document.getElementById('priorities-group');
      var po = document.getElementById('prio-err'); if (po) po.parentNode.removeChild(po);
      if (n < 1) {
        var m2 = document.createElement('span'); m2.className = 'nx-err'; m2.id = 'prio-err'; m2.textContent = 'Please tick at least one topic, and no more than three.';
        pg.appendChild(m2);
        var firstBox = prioBoxes.filter(shown)[0];
        if (firstBox) { firstBox.setAttribute('aria-describedby', 'prio-err'); bad.push(firstBox); }
      }
    }
    if (bad.length) {
      var names = bad.map(function (el) { return el.type === 'radio' ? 'Cohort' : el.hasAttribute('data-priority') ? 'Topics' : label(el); });
      var uniq = names.filter(function (x, k) { return names.indexOf(x) === k; });
      stepError.textContent = 'Please check: ' + uniq.join(', ') + '.';
      stepError.hidden = false;
      bad[0].focus();
      return false;
    }
    stepError.hidden = true;
    return true;
  }
  form.addEventListener('input', function (e) { var el = e.target; if (el.getAttribute && el.getAttribute('aria-invalid') === 'true') { if (!isBad(el)) clearErr(el); } });
  form.addEventListener('change', function (e) { var el = e.target; if (el.type === 'radio') { var o = document.getElementById('cohort-err'); if (o) o.parentNode.removeChild(o); radios.forEach(function (r) { r.removeAttribute('aria-invalid'); }); } if (el.hasAttribute && el.hasAttribute('data-priority')) { var p = document.getElementById('prio-err'); if (p) p.parentNode.removeChild(p); } });

  function showStep(i, focus) {
    idx = i;
    steps.forEach(function (s, k) { s.hidden = k !== i; });
    prog.forEach(function (p, k) { p.removeAttribute('aria-current'); p.classList.toggle('is-done', k < i); if (k === i) p.setAttribute('aria-current', 'step'); });
    btnBack.hidden = i === 0;
    btnNext.hidden = i === steps.length - 1;
    btnSubmit.hidden = i !== steps.length - 1;
    stepError.hidden = true;
    if (focus) {
      var lg = steps[i].querySelector('.nx-step-h');
      var top = document.getElementById('apply-h');
      if (top) top.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (lg) lg.focus({ preventScroll: true });
    }
  }
  showStep(0, false);
  btnNext.addEventListener('click', function () { if (validateStep(idx)) showStep(idx + 1, true); });
  btnBack.addEventListener('click', function () { if (idx > 0) showStep(idx - 1, true); });
  // Enter inside a text field moves on instead of submitting early
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'radio' && idx < steps.length - 1) { e.preventDefault(); btnNext.click(); }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (submitting) return;
    for (var k = 0; k < steps.length; k++) {
      if (!validateStep(k)) { if (k !== idx) { showStep(k, false); validateStep(k); } return; }
    }
    submitting = true;
    if (timeField) timeField.value = new Date().toISOString();
    if (errorEl) errorEl.hidden = true;
    var original = btnSubmit.innerHTML;
    btnSubmit.disabled = true; btnSubmit.textContent = 'Sending…';
    // disabled topic boxes carry no name, so the combined Priorities field holds the choice
    fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(form)).toString()
    }).then(function (r) {
      if (!r.ok) throw new Error('Status ' + r.status);
      showSuccess();
    }).catch(function () {
      submitting = false;
      btnSubmit.disabled = false; btnSubmit.innerHTML = original;
      if (errorEl) { errorEl.hidden = false; errorEl.focus && errorEl.focus(); }
    });
  });
});

// Phase 3: manual testimonial carousels (no autoplay, all slides stay in the layout so the height is the longest quote)
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('[data-quotes]').forEach(function (box) {
    var slides = box.querySelectorAll('.nx-q-s');
    var ctl = box.querySelector('[data-q-ctl]');
    var count = box.querySelector('[data-q-count]');
    var prev = box.querySelector('[data-q-prev]');
    var next = box.querySelector('[data-q-next]');
    if (slides.length < 2 || !ctl) return;
    var i = 0;
    box.classList.add('nx-q-js');
    ctl.hidden = false;
    function show(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        if (k === i) { s.removeAttribute('hidden'); s.removeAttribute('aria-hidden'); }
        else { s.setAttribute('hidden', ''); s.setAttribute('aria-hidden', 'true'); }
      });
      count.textContent = (i + 1) + ' of ' + slides.length;
    }
    prev.addEventListener('click', function () { show(i - 1); });
    next.addEventListener('click', function () { show(i + 1); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { show(i - 1); prev.focus(); }
      else if (e.key === 'ArrowRight') { show(i + 1); next.focus(); }
    });
    show(0);
  });
});

// Phase 4: manual venue carousel (native scroll snap, buttons, dots, keyboard; no autoplay)
document.addEventListener('DOMContentLoaded', function () {
  var car = document.querySelector('[data-car]');
  if (!car) return;
  var track = car.querySelector('[data-car-track]');
  var slides = car.querySelectorAll('.nx-car-s');
  var prev = car.querySelector('[data-car-prev]'), next = car.querySelector('[data-car-next]');
  var dotsBox = car.querySelector('[data-car-dots]'), dots = car.querySelectorAll('[data-car-dot]');
  var cap = car.querySelector('[data-car-cap]');
  var i = 0, n = slides.length;
  prev.hidden = next.hidden = dotsBox.hidden = false;
  function paint() {
    dots.forEach(function (d, k) { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    cap.textContent = slides[i].getAttribute('data-cap');
  }
  function go(k) {
    i = (k + n) % n;
    track.scrollTo({ left: i * track.clientWidth });
    paint();
  }
  prev.addEventListener('click', function () { go(i - 1); });
  next.addEventListener('click', function () { go(i + 1); });
  dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });
  var t;
  track.addEventListener('scroll', function () {
    clearTimeout(t);
    t = setTimeout(function () {
      var k = Math.round(track.scrollLeft / track.clientWidth);
      if (k !== i && k >= 0 && k < n) { i = k; paint(); }
    }, 90);
  }, { passive: true });
  car.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
  });
  paint();
});
