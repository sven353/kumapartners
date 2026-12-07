/* Decision cost calculator (Your investment). Values stay in memory only: nothing is stored,
   sent, logged or passed to analytics. It illustrates exposure, not a predicted return. */
(function () {
  'use strict';
  var root = document.querySelector('[data-calc]');
  if (!root) return;

  var FEE = parseFloat(root.getAttribute('data-fee')) || 3000;
  var eur = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  var int = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
  var one = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
  var live = root.querySelector('[data-calc-live]');
  var timer, interacted = false;

  function read(el, min, max) {
    if (!el) return { state: 'bad' };
    if (el.validity && el.validity.badInput) return { state: 'bad' };
    var raw = (el.value || '').trim();
    if (raw === '') return { state: 'blank' };
    var v = Number(raw);
    if (!isFinite(v) || v < min || v > max) return { state: 'bad', v: v };
    return { state: 'ok', v: v };
  }
  function setErr(el, msg) {
    var e = document.getElementById(el.id + '-e');
    if (e) { e.textContent = msg || ''; if (msg) e.setAttribute('role', 'alert'); else e.removeAttribute('role'); }
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  }
  function announce(panel, text) {
    if (!interacted) return;
    clearTimeout(timer);
    timer = setTimeout(function () { if (live && !panel.hidden) live.textContent = text; }, 700);
  }
  function panelOf(n) { return root.querySelector('[data-calc-panel="' + n + '"]'); }
  function out(p, k) { return p.querySelector('[data-out="' + k + '"]'); }
  function pctText(x) {
    if (x < 0.1) return 'less than 0.1%';
    return one.format(Math.ceil(x * 10 - 1e-9) / 10) + '%';
  }
  // Shared comparison wording for any positive amount against the fee.
  function compare(amount, what) {
    if (!(amount > 0)) return 'No exposure is estimated.';
    if (Math.abs(amount - FEE) < 0.005) return '100% of this illustrative ' + what + ' would need to be avoided to cover the participation fee.';
    if (amount < FEE) return 'This illustrative ' + what + ' is below the participation fee.';
    return 'Avoiding just ' + pctText(FEE / amount * 100) + ' of this illustrative ' + what + ' would cover the participation fee.';
  }
  // Sliders: show value, keep aria-valuetext current.
  function syncSliders(panel) {
    Array.prototype.forEach.call(panel.querySelectorAll('input[type=range]'), function (r) {
      var u = r.getAttribute('data-unit'), t = r.value + (u === '%' ? '%' : ' ' + u);
      if (r.value === '1' && r.getAttribute('data-unit') === 'months') t = '1 month';
      r.setAttribute('aria-valuetext', t);
      var o = panel.querySelector('[data-val="' + r.id + '"]');
      if (o) o.textContent = t;
      var pct = (r.value - r.min) / (r.max - r.min) * 100;
      r.style.setProperty('--fill', pct + '%');
    });
  }

  // First-time founders: time at risk
  var ft = panelOf('first-time');
  function calcFirst() {
    if (!ft) return;
    syncSliders(ft);
    var hEl = ft.querySelector('#ct-hours'), mEl = ft.querySelector('#ct-months'), rEl = ft.querySelector('#ct-rate');
    var h = read(hEl, 0, 168), m = read(mEl, 1, 12), r = read(rEl, 0, 10000);
    setErr(hEl, h.state === 'ok' ? '' : 'Enter hours per week between 0 and 168.');
    setErr(rEl, r.state === 'bad' ? 'Enter 0 or more (up to €10,000), or leave blank.' : '');
    var A = out(ft, 'a'), B = out(ft, 'b'), C = out(ft, 'c'), D = out(ft, 'd'), M = out(ft, 'cmp');
    var rateCells = ft.querySelectorAll('[data-out-rate]');
    function showRate(v) { Array.prototype.forEach.call(rateCells, function (c) { c.hidden = !v; }); }
    if (h.state !== 'ok' || m.state !== 'ok' || r.state === 'bad') {
      A.textContent = '–'; B.textContent = '–'; showRate(false); M.textContent = '';
      announce(ft, 'Please correct the highlighted fields to see the result.');
      return;
    }
    var hours = h.v * m.v * 52 / 12, weeks = hours / 40;
    A.textContent = int.format(hours) + ' hours';
    B.textContent = one.format(weeks) + (Math.abs(weeks - 1) < 0.05 ? ' week' : ' weeks');
    var msg = 'Time potentially at risk: ' + A.textContent + ', equivalent to ' + B.textContent + '.';
    if (r.state === 'ok' && r.v > 0 && hours > 0) {
      var val = hours * r.v, feeHours = FEE / r.v;
      showRate(true);
      C.textContent = eur.format(val); D.textContent = eur.format(FEE);
      M.textContent = 'At ' + eur.format(r.v) + ' an hour, the ' + eur.format(FEE) + ' participation fee equals ' + one.format(Math.ceil(feeHours * 10 - 1e-9) / 10) + ' hours of your time' + (feeHours < hours ? ', ' + pctText(feeHours / hours * 100) + ' of the time at risk' : '') + '. This is an opportunity-cost illustration, not cash saved.';
      msg += ' Illustrative value of that time: ' + C.textContent + '. ' + M.textContent;
    } else {
      showRate(false);
      M.textContent = 'How much time could you save by challenging assumptions earlier?';
    }
    announce(ft, msg);
  }

  // Experienced founders: capital exposure
  var ex = panelOf('experienced');
  function calcExp() {
    if (!ex) return;
    syncSliders(ex);
    var bEl = ex.querySelector('#ce-basis'), aEl = ex.querySelector('#ce-amount'), mEl = ex.querySelector('#ce-months'), sEl = ex.querySelector('#ce-share');
    var basis = bEl.value === 'opex' ? 'opex' : 'burn';
    var lbl = ex.querySelector('[data-lbl="amount"]');
    if (lbl) lbl.textContent = (basis === 'burn' ? 'Monthly net cash burn' : 'Monthly operating expenditure') + ' (€)';
    var a = read(aEl, 0, 1e9), m = read(mEl, 1, 12), s = read(sEl, 0, 100);
    var negative = a.state === 'bad' && isFinite(a.v) && a.v < 0;
    setErr(aEl, a.state === 'ok' ? '' : (negative ? 'Enter an amount of 0 or more. If your business is cash-generative, choose operating expenditure.' : 'Enter an amount of 0 or more.'));
    var A = out(ex, 'a'), B = out(ex, 'b'), M = out(ex, 'cmp');
    var bars = ex.querySelectorAll('[data-bar]');
    function setBars(x, f) {
      var max = Math.max(x, f, 1);
      Array.prototype.forEach.call(bars, function (i) {
        var v = i.getAttribute('data-bar') === 'a' ? x : f;
        i.style.width = (v > 0 ? Math.max(v / max * 100, 1.5) : 0) + '%';
      });
    }
    B.textContent = eur.format(FEE);
    if (a.state !== 'ok' || m.state !== 'ok' || s.state !== 'ok') {
      A.textContent = '–'; M.textContent = ''; setBars(0, FEE);
      announce(ex, 'Please correct the highlighted fields to see the result.');
      return;
    }
    var exposure = a.v * m.v * s.v / 100;
    A.textContent = eur.format(exposure);
    setBars(exposure, FEE);
    M.textContent = compare(exposure, 'exposure');
    announce(ex, 'Potential financial exposure: ' + A.textContent + '. Offsite participation fee: ' + B.textContent + '. ' + M.textContent);
  }

  function wire(panel, fn) {
    if (!panel) return;
    Array.prototype.forEach.call(panel.querySelectorAll('input,select'), function (el) {
      var h = function () { interacted = true; fn(); };
      el.addEventListener('input', h); el.addEventListener('change', h);
    });
  }
  wire(ft, calcFirst); wire(ex, calcExp);

  // Accessible info disclosure
  var ib = root.querySelector('.nx-calc-i');
  if (ib) ib.addEventListener('click', function () {
    var box = document.getElementById(ib.getAttribute('aria-controls'));
    var open = ib.getAttribute('aria-expanded') === 'true';
    ib.setAttribute('aria-expanded', open ? 'false' : 'true');
    if (box) box.hidden = open;
  });

  // Cohort selector: independent of the page cohort after the first opening.
  // It never changes the global cohort, the URL, the programme or the application form.
  var sels = Array.prototype.slice.call(root.querySelectorAll('input[data-calc-sel]'));
  var current = null;
  function pageTrack() {
    var r = document.querySelector('input[data-hero-track]:checked');
    return r && r.getAttribute('data-hero-track') === 'experienced' ? 'experienced' : 'first-time';
  }
  function showModel(t, speak) {
    current = t;
    sels.forEach(function (r) { r.checked = r.value === t; });
    if (ft) ft.hidden = t !== 'first-time';
    if (ex) ex.hidden = t !== 'experienced';
    if (speak) { interacted = true; if (t === 'experienced') calcExp(); else calcFirst(); }
  }
  sels.forEach(function (r) { r.addEventListener('change', function () { if (r.checked && r.value !== current) showModel(r.value, true); }); });
  showModel(pageTrack(), false);
  var seeded = false;
  root.addEventListener('toggle', function () {
    if (root.open && !seeded) { seeded = true; showModel(pageTrack(), false); }
  });

  calcFirst(); calcExp();
})();
