/* Five Levels of Delegation in the Age of AI: level explorer, decision tool, calculator, copy link.
 * Everything runs in the browser. No network requests, no storage, no cookies, no analytics.
 * Needs delegation-logic.js (FiveLevels) loaded first. */
(function () {
  'use strict';
  var FL = window.FiveLevels;
  document.body.classList.add('fd-js');

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function reduced() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* ---------------------------------------------------------- level explorer (tabs) */
  var tabs = $$('.fd-tab');
  var panels = $$('.fd-panel');
  function select(n, focus) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-level') === String(n);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (on && focus) { t.focus(); }
    });
    panels.forEach(function (p) { p.hidden = p.getAttribute('data-level') !== String(n); });
  }
  if (tabs.length) {
    select(1, false);
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t.getAttribute('data-level'), false); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, to = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') { to = (i + 1) % tabs.length; }
        else if (k === 'ArrowLeft' || k === 'ArrowUp') { to = (i - 1 + tabs.length) % tabs.length; }
        else if (k === 'Home') { to = 0; }
        else if (k === 'End') { to = tabs.length - 1; }
        if (to !== null) { e.preventDefault(); select(tabs[to].getAttribute('data-level'), true); }
      });
    });
  }

  /* ---------------------------------------------------------- sticky nav highlight */
  var links = $$('.fd-subnav a');
  if (links.length && 'IntersectionObserver' in window) {
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          links.forEach(function (a) { a.removeAttribute('aria-current'); });
          var a = map[en.target.id];
          if (a) { a.setAttribute('aria-current', 'true'); }
        }
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) { io.observe(el); } });
  }

  /* ---------------------------------------------------------- helpers */
  function say(el, text, ms) {
    if (!el) { return; }
    el.textContent = text;
    setTimeout(function () { if (el.textContent === text) { el.textContent = ''; } }, ms || 5000);
  }
  function fillList(ul, items) {
    ul.textContent = '';
    items.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
  }
  function copyText(text, onDone) {
    function legacy() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      onDone(ok);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { onDone(true); }, legacy);
    } else { legacy(); }
  }

  /* ---------------------------------------------------------- decision tool */
  var form = $('#fd-form');
  var out = $('#fd-result');
  var current = null;
  var QUESTIONS = { competence: 'Competence', experience: 'Previous experience', clarity: 'Clarity of the expected outcome', risk: 'Consequence of a wrong decision', reversibility: 'Reversibility', ai: 'Potential for AI assistance', constraints: 'Confidentiality or regulatory constraints' };

  function readInputs() {
    var v = {};
    Object.keys(QUESTIONS).forEach(function (k) {
      var c = form.querySelector('input[name="' + k + '"]:checked');
      v[k] = c ? c.value : '';
    });
    return v;
  }
  function responsibility() { var r = $('#fd-resp'); return r ? r.value.trim() : ''; }
  function agreementFields() {
    return {
      responsibility: responsibility(),
      leader: ($('[data-a="leader"]') || {}).value,
      owner: ($('[data-a="owner"]') || {}).value,
      outcome: ($('[data-a="outcome"]') || {}).value
    };
  }
  function resultText() {
    var r = current; if (!r) { return ''; }
    var L = [];
    L.push('Delegation suggestion · Kuma Partners · www.kuma.partners/resources/five-levels-of-delegation/');
    if (responsibility()) { L.push('Responsibility: ' + responsibility()); }
    L.push('Suggested human delegation level: ' + r.level + ' ' + r.levelInfo.name + ' (' + r.levelInfo.line + ')');
    L.push('Suggested AI involvement: ' + (r.ai === 0 ? 'No AI' : 'Level ' + r.ai + ' ' + r.aiInfo.name + ' at most (' + r.aiInfo.line + ')'));
    [['Why this level', r.reasons.concat(r.warnings)], ['Required human oversight', r.oversight], ['Recommended boundaries', r.boundaries], ['Escalate when', r.escalation], ['Suggested review', r.review], ['What would allow a higher level', r.lifts]].forEach(function (s) {
      L.push(''); L.push(s[0]); s[1].forEach(function (t) { L.push('- ' + t); });
    });
    L.push(''); L.push('A practical decision aid by Kuma Partners. Not a validated psychological or organisational assessment and not legal advice. Ultimate accountability stays with the leader.');
    return L.join('\n');
  }

  function render(r) {
    $('[data-r-level]', out).textContent = 'Level ' + r.level + ': ' + r.levelInfo.name;
    var line = r.levelInfo.line + (responsibility() ? ' · ' + responsibility() : '');
    $('[data-r-line]', out).textContent = line;
    fillList($('[data-r-reasons]', out), r.reasons);
    fillList($('[data-r-warnings]', out), r.warnings);
    $('[data-r-ai]', out).textContent = r.ai === 0 ? 'No AI use' : 'Up to rung ' + r.ai + ': ' + r.aiInfo.name;
    $('[data-r-ai-line]', out).textContent = r.aiInfo.line;
    fillList($('[data-r-oversight]', out), r.oversight);
    fillList($('[data-r-boundaries]', out), r.boundaries);
    fillList($('[data-r-escalation]', out), r.escalation);
    fillList($('[data-r-review]', out), r.review);
    fillList($('[data-r-lifts]', out), r.lifts);
  }

  if (form && out && FL) {
    var err = $('[data-fd-err]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var res = FL.evaluate(readInputs());
      if (!res.ok) {
        var names = res.missing.map(function (k) { return QUESTIONS[k]; });
        err.textContent = 'Please answer every question so the suggestion is based on all of them. Missing: ' + names.join('; ') + '.';
        err.hidden = false; out.hidden = true; current = null;
        return;
      }
      err.hidden = true; err.textContent = '';
      current = res; render(res);
      out.hidden = false;
      out.focus({ preventScroll: true });
      out.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    });
    form.addEventListener('reset', function () { out.hidden = true; err.hidden = true; err.textContent = ''; current = null; });
    // Changing an answer invalidates the shown suggestion rather than leaving a stale one on screen.
    form.addEventListener('change', function () { if (!out.hidden) { out.hidden = true; current = null; var st = $('[data-fd-status]'); if (st) { st.textContent = ''; } } });

    var status = $('[data-fd-status]');
    $('[data-fd-copy]').addEventListener('click', function () {
      if (!current) { return; }
      copyText(resultText(), function (ok) { say(status, ok ? 'Result copied.' : 'Copy failed. Use Print result instead.'); });
    });
    $('[data-fd-print]').addEventListener('click', function () {
      if (!current) { return; }
      $('[data-fd-printable]').textContent = FL.agreementText(current, agreementFields());
      document.body.classList.add('print-result');
      var off = function () { document.body.classList.remove('print-result'); window.removeEventListener('afterprint', off); };
      window.addEventListener('afterprint', off);
      window.print();
    });
    $('[data-fd-download]').addEventListener('click', function () {
      if (!current) { return; }
      var blob = new Blob([FL.agreementText(current, agreementFields())], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = 'executive-delegation-agreement.txt';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      say(status, 'Agreement downloaded as a text file.');
    });
  }

  /* ---------------------------------------------------------- calculator */
  var calc = $('#fd-calc');
  if (calc && FL) {
    var nf = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
    var nf1 = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
    var cerr = $('[data-c-err]');
    function val(id) { var el = document.getElementById(id); return el ? el.value : ''; }
    function setAll(t) { ['hours', 'days', 'gross', 'transfer', 'net'].forEach(function (k) { $('[data-c-' + k + ']').textContent = t; }); }
    function run() {
      var raw = { executives: val('c-n'), hours: val('c-h'), weeks: val('c-w'), rate: val('c-r'), share: val('c-s'), receiverRate: val('c-v'), implementation: val('c-i'), oversight: val('c-o') };
      ['receiverRate', 'implementation', 'oversight'].forEach(function (k) { if (raw[k] === '') { raw[k] = 0; } });
      var r = FL.capacity(raw);
      if (!r.ok) {
        cerr.hidden = false;
        cerr.textContent = r.range ? 'Check the ranges: up to 80 hours a week, 52 weeks and 100 per cent.' : 'Enter zero or positive numbers in the first five fields.';
        setAll('n/a'); return;
      }
      cerr.hidden = true; cerr.textContent = '';
      $('[data-c-hours]').textContent = nf.format(r.hours);
      $('[data-c-days]').textContent = nf1.format(r.days);
      $('[data-c-gross]').textContent = nf.format(r.gross);
      $('[data-c-transfer]').textContent = nf.format(r.transfer);
      $('[data-c-net]').textContent = (r.net < 0 ? '-' : '') + nf.format(Math.abs(r.net));
    }
    calc.addEventListener('input', run);
    calc.addEventListener('submit', function (e) { e.preventDefault(); });
    run();
  }

  /* ---------------------------------------------------------- copy link */
  var cl = $('[data-fd-copylink]');
  var cm = $('[data-fd-copied]');
  var urlEl = document.getElementById('fd-url');
  if (cl && urlEl) {
    cl.hidden = false;
    cl.addEventListener('click', function () {
      var u = urlEl.textContent.trim();
      copyText(u, function (ok) {
        if (!ok) {
          try { var rg = document.createRange(); rg.selectNodeContents(urlEl); var s = window.getSelection(); s.removeAllRanges(); s.addRange(rg); } catch (x) { /* ignore */ }
        }
        say(cm, ok ? 'Link copied.' : 'Copy failed. The address is selected, copy it manually.', 4000);
      });
    });
  }
}());
