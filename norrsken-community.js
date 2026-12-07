// Founders offsite page (/offsite/norrsken-community): cohort tabs, topic priorities and Netlify Forms AJAX submit.
document.addEventListener('DOMContentLoaded', function () {
  var cfg = window.JO || { max: 15, closed: false, earlyUntil: '2026-12-31T23:59:59+01:00', tracks: { 'first-time': { taken: 0, closeAt: '' }, 'experienced': { taken: 0, closeAt: '' } } };
  var now = new Date();
  var early = new Date(cfg.earlyUntil);
  var tier = now <= early ? 'early' : 'standard';
  function daysTo(d) { return Math.max(0, Math.ceil((d - now) / 86400000)); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  var root = document.documentElement;
  root.classList.add('js-track');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-track]'));
  var onlys = Array.prototype.slice.call(document.querySelectorAll('[data-track-only]'));
  var form = document.getElementById('norrsken-community-form');
  var radios = form ? Array.prototype.slice.call(form.querySelectorAll('input[data-cohort]')) : [];
  var prioBoxes = form ? Array.prototype.slice.call(form.querySelectorAll('input[data-priority]')) : [];
  var prioField = document.getElementById('field-priorities');
  var prioError = form ? form.querySelector('[data-priorities-error]') : null;
  var current = 'first-time';

  function info(t) {
    var c = (cfg.tracks && cfg.tracks[t]) || { taken: 0, closeAt: '' };
    var closeAt = c.closeAt ? new Date(c.closeAt) : null;
    return { taken: c.taken || 0, closeAt: closeAt, open: !cfg.closed && c.taken < cfg.max && (!closeAt || now <= closeAt) };
  }

  function syncPriorities() {
    var picked = prioBoxes.filter(function (b) { return b.checked && !b.closest('[data-track-only]').hidden; }).map(function (b) { return b.value; });
    if (prioField) prioField.value = picked.join(' | ');
    prioBoxes.forEach(function (b) {
      var visible = !b.closest('[data-track-only]').hidden;
      b.disabled = !visible || (!b.checked && picked.length >= 3);
      var pill = b.closest('.checkbox-pill'); if (pill) pill.style.opacity = (visible && b.disabled) ? '.5' : '';
    });
    if (prioError && picked.length) prioError.hidden = true;
    return picked;
  }

  function setTrack(t, focus) {
    current = t;
    tabs.forEach(function (b) {
      var on = b.getAttribute('data-track') === t;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    onlys.forEach(function (el) { el.hidden = el.getAttribute('data-track-only') !== t; });
    // topics of the other cohort are cleared so they never reach the submission
    prioBoxes.forEach(function (b) { if (b.closest('[data-track-only]').getAttribute('data-track-only') !== t) b.checked = false; });
    radios.forEach(function (r) { r.checked = r.getAttribute('data-cohort') === t; });
    syncPriorities();
    var panel = document.getElementById('panel-track');
    if (panel) panel.setAttribute('aria-labelledby', 'tab-' + t);
    if (focus) { var tb = document.getElementById('tab-' + t); if (tb) tb.focus(); }
    try { var u = new URL(window.location.href); u.searchParams.set('track', t); history.replaceState(null, '', u.toString()); } catch (x) { /* ignore */ }
  }

  tabs.forEach(function (b, i) {
    b.addEventListener('click', function () { setTrack(b.getAttribute('data-track')); });
    b.addEventListener('keydown', function (e) {
      var k = e.key, n = -1;
      if (k === 'ArrowRight' || k === 'ArrowDown') n = (i + 1) % tabs.length;
      else if (k === 'ArrowLeft' || k === 'ArrowUp') n = (i + tabs.length - 1) % tabs.length;
      else if (k === 'Home') n = 0; else if (k === 'End') n = tabs.length - 1;
      if (n > -1) { e.preventDefault(); setTrack(tabs[n].getAttribute('data-track'), true); }
    });
  });
  radios.forEach(function (r) { r.addEventListener('change', function () { if (r.checked) setTrack(r.getAttribute('data-cohort')); }); });
  prioBoxes.forEach(function (b) { b.addEventListener('change', syncPriorities); });

  var params = new URLSearchParams(window.location.search);
  var startTrack = params.get('track');
  setTrack(startTrack === 'experienced' ? 'experienced' : 'first-time');
  // do not leave a cohort pre-ticked until the visitor chooses one
  radios.forEach(function (r) { r.checked = false; });

  // Urgency line
  var urgency = document.querySelector('[data-urgency]');
  var anyOpen = info('first-time').open || info('experienced').open;
  var parts = ['Up to ' + cfg.max + ' companies per cohort, a private suite for each.'];
  ['first-time', 'experienced'].forEach(function (t) {
    var i = info(t);
    if (i.taken > 0) parts.push((t === 'first-time' ? 'First-time cohort' : 'Experienced cohort') + ': ' + i.taken + ' of ' + cfg.max + ' places taken.');
  });
  if (tier === 'early') {
    var d = daysTo(early);
    parts.push('The early-bird rate (€2,700 + VAT) applies if you pay by 31 December 2026, which is ' + (d <= 1 ? 'today.' : 'in ' + plural(d, 'day') + '.') + ' Payment is possible after your one-hour conversation, so apply early.');
  } else {
    parts.push('The early-bird rate ended on 31 December 2026. The price is €3,000 + VAT.');
  }
  if (urgency) urgency.textContent = parts.join(' ');

  var closedPanel = document.querySelector('[data-jo-closed]');
  var successPanel = document.getElementById('review-success-panel');
  function showSuccess() {
    if (form) form.hidden = true;
    if (successPanel) {
      successPanel.hidden = false;
      successPanel.focus({ preventScroll: true });
      successPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  if (params.get('submitted') === '1') { showSuccess(); return; }
  if (!anyOpen) {
    if (form) form.hidden = true;
    if (closedPanel) closedPanel.hidden = false;
    return;
  }
  if (!form) return;

  // Close a single full cohort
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
  var btn = form.querySelector('[data-review-submit]');
  var wsField = document.getElementById('field-worksheet');
  try { var sent = localStorage.getItem('jo-worksheet-sent'); if (wsField && sent) wsField.value = 'Yes, sent ' + sent.slice(0, 10); } catch (x) { /* ignore */ }
  if (tierField) tierField.value = tier === 'early' ? 'Early-bird EUR 2,700 + VAT (pay by 31 December 2026)' : 'Standard EUR 3,000 + VAT';

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var picked = syncPriorities();
    if (picked.length < 1 || picked.length > 3) {
      if (prioError) prioError.hidden = false;
      var grp = document.getElementById('priorities-group');
      if (grp) grp.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (timeField) timeField.value = new Date().toISOString();
    if (errorEl) errorEl.hidden = true;
    var original = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
    // disabled boxes are left out of FormData; the combined field carries the topics
    fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(form)).toString()
    }).then(function (r) {
      if (!r.ok) throw new Error('Status ' + r.status);
      showSuccess();
    }).catch(function () {
      if (btn) { btn.disabled = false; btn.innerHTML = original; }
      if (errorEl) errorEl.hidden = false;
    });
  });
});
