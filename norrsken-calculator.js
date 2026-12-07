/* Decision cost calculator (Your investment). Values stay in memory only: nothing is stored,
   sent, logged or passed to analytics. It illustrates exposure, not a predicted return. */
(function () {
  'use strict';
  var root = document.querySelector('[data-calc]');
  if (!root) return;

  var cfg = window.JO || {};
  var FEE = parseFloat(root.getAttribute('data-fee')) || 3000;
  var FEE_EARLY = parseFloat(root.getAttribute('data-fee-early')) || 2700;
  var earlyOk = false;
  try { earlyOk = new Date(cfg.earlyUntil || '2026-12-31T23:59:59+01:00').getTime() > Date.now(); } catch (e) { earlyOk = false; }

  var eur = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  var int = new Intl.NumberFormat('en-IE', { maximumFractionDigits: 0 });
  var one = new Intl.NumberFormat('en-IE', { maximumFractionDigits: 1 });

  var rateBox = root.querySelector('[data-calc-rate]');
  var rateChk = root.querySelector('[data-calc-early]');
  var live = root.querySelector('[data-calc-live]');
  var timeNote = root.querySelector('[data-calc-time-note]');
  if (rateBox && earlyOk) rateBox.hidden = false;

  function fee() { return (earlyOk && rateChk && rateChk.checked) ? FEE_EARLY : FEE; }
  function plural(n, w) { return one.format(n) + ' ' + w + (Math.abs(n - 1) < 1e-9 ? '' : 's'); }

  // Reads a number input: returns {state:'blank'|'bad'|'ok', v}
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
    if (e) e.textContent = msg || '';
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  }

  var timer, interacted = false;
  function announce(panel, text) {
    if (!interacted) return; // never speak on page load or when the panel opens
    clearTimeout(timer);
    timer = setTimeout(function () { if (live && !panel.hidden) live.textContent = text; }, 700);
  }

  function panelOf(name) { return root.querySelector('[data-calc-panel="' + name + '"]'); }
  function out(panel, k) { return panel.querySelector('[data-out="' + k + '"]'); }

  // ---------- First-time founders: time at risk ----------
  var ft = panelOf('first-time');
  var ftTouched = false;
  function calcFirst() {
    if (!ft) return;
    var hEl = ft.querySelector('#ct-hours'), mEl = ft.querySelector('#ct-months'), rEl = ft.querySelector('#ct-rate');
    var h = read(hEl, 0, 168), m = read(mEl, 1, 12), r = read(rEl, 0, 10000);
    setErr(hEl, h.state === 'ok' ? '' : 'Enter hours per week between 0 and 168.');
    setErr(mEl, m.state === 'ok' ? '' : 'Enter months between 1 and 12.');
    setErr(rEl, r.state === 'bad' ? 'Enter 0 or more (up to €10,000), or leave blank.' : '');
    var A = out(ft, 'a'), B = out(ft, 'b'), C = out(ft, 'cmp'), N = out(ft, 'note');
    if (h.state !== 'ok' || m.state !== 'ok' || r.state === 'bad') {
      A.textContent = '–'; B.textContent = '–'; C.textContent = '';
      announce(ft, 'Please correct the highlighted fields to see the result.');
      return;
    }
    var hours = h.v * m.v * 52 / 12;
    A.textContent = int.format(hours) + ' hours';
    var msg = 'Potential time at risk: ' + int.format(hours) + ' hours.';
    var hasRate = r.state === 'ok';
    B.textContent = hasRate ? eur.format(hours * r.v) : 'Add an hourly value to see this';
    if (hasRate) msg += ' Illustrative value of time: ' + eur.format(hours * r.v) + '.';
    var f = fee();
    if (hasRate && r.v > 0) {
      var be = Math.ceil(f / r.v - 1e-9);
      C.textContent = 'At your assumed hourly value, avoiding ' + int.format(be) + ' hours of wasted work would equal the ' + eur.format(f) + ' participation fee. This is an economic time-value comparison, not cash savings.';
      msg += ' ' + C.textContent;
    } else {
      C.textContent = 'Even when you are not paying yourself a salary, your time is a finite resource.';
      msg += ' ' + C.textContent;
    }
    N.textContent = ftTouched ? 'Based on your numbers · Illustrative, not a forecast or guaranteed return' : 'Example only · Not a forecast or guaranteed return';
    announce(ft, msg);
  }

  // ---------- Experienced founders: capital exposure ----------
  var ex = panelOf('experienced');
  var exTouched = false;
  function calcExp() {
    if (!ex) return;
    var bEl = ex.querySelector('#ce-basis'), aEl = ex.querySelector('#ce-amount'), mEl = ex.querySelector('#ce-months'), sEl = ex.querySelector('#ce-share');
    var basis = bEl.value === 'opex' ? 'opex' : 'burn';
    var word = basis === 'burn' ? 'net burn' : 'operating expenditure';
    var lbl = ex.querySelector('[data-lbl="amount"]');
    if (lbl) lbl.textContent = basis === 'burn' ? 'Monthly net cash burn' : 'Monthly operating expenditure';
    var a = read(aEl, 0, 1e9), m = read(mEl, 1, 12), s = read(sEl, 0, 100);
    var negative = a.state === 'bad' && isFinite(a.v) && a.v < 0;
    setErr(aEl, a.state === 'ok' ? '' : (negative ? 'Enter a positive amount. Net burn means cash out less cash in; if your business is cash-generative, choose operating expenditure.' : 'Enter an amount of 0 or more.'));
    setErr(mEl, m.state === 'ok' ? '' : 'Enter months between 1 and 12.');
    setErr(sEl, s.state === 'ok' ? '' : 'Enter a share between 0 and 100%.');
    var A = out(ex, 'a'), B = out(ex, 'b'), C = out(ex, 'cmp'), N = out(ex, 'note'), H = out(ex, 'basisnote');
    H.textContent = basis === 'burn'
      ? 'Net cash burn is cash outflows less cash inflows. Never use revenue or net profit here. This is a scenario based on a multiple of net burn, not a measured cost of a specific initiative.'
      : 'Operating expenditure is a separate measure from burn and suits profitable or cash-generative companies. It is not revenue or net profit.';
    if (a.state !== 'ok' || m.state !== 'ok' || s.state !== 'ok') {
      A.textContent = '–'; B.textContent = '–'; C.textContent = '';
      announce(ex, 'Please correct the highlighted fields to see the result.');
      return;
    }
    var months = m.v * s.v / 100;
    var exposure = a.v * months;
    A.textContent = eur.format(exposure);
    B.textContent = plural(months, 'month');
    var msg = 'Illustrative cash exposure: ' + eur.format(exposure) + '. Equivalent monthly amount: ' + B.textContent + ' of ' + word + '.';
    var f = fee();
    if (a.v === 0 && basis === 'burn') {
      C.textContent = 'With zero net burn there is no exposure to compare. Choose monthly operating expenditure if your business is cash-generative.';
    } else if (exposure <= 0) {
      C.textContent = '';
    } else if (exposure < f) {
      C.textContent = 'This scenario does not cover the ' + eur.format(f) + ' participation fee, even if the whole exposure were avoided.';
    } else {
      var pct = f / exposure * 100;
      C.textContent = 'Avoiding ' + one.format(Math.ceil(pct * 10 - 1e-9) / 10) + '% of this illustrative exposure would equal the ' + eur.format(f) + ' participation fee.';
    }
    if (C.textContent) msg += ' ' + C.textContent;
    N.textContent = exTouched ? 'Based on your numbers · Illustrative, not a forecast or guaranteed return' : 'Example only · Not a forecast or guaranteed return';
    announce(ex, msg);
  }

  function wire(panel, fn, touch) {
    if (!panel) return;
    Array.prototype.forEach.call(panel.querySelectorAll('input,select'), function (el) {
      el.addEventListener('input', function () { interacted = true; touch(); fn(); });
      el.addEventListener('change', function () { interacted = true; touch(); fn(); });
    });
  }
  wire(ft, calcFirst, function () { ftTouched = true; });
  wire(ex, calcExp, function () { exTouched = true; });
  if (rateChk) rateChk.addEventListener('change', function () { interacted = true; calcFirst(); calcExp(); });

  // Time note only applies to the first-time panel
  function syncNote() { if (timeNote && ft) timeNote.hidden = ft.hidden; }
  syncNote();
  var mo = new MutationObserver(syncNote);
  if (ft) mo.observe(ft, { attributes: true, attributeFilter: ['hidden'] });

  calcFirst(); calcExp();
})();
