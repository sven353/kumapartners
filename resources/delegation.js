/* Five Levels of Delegation in the Age of AI: level explorer, decision tool, copy link.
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
  var QUESTIONS = {
    competence: 'How capable is the person of taking this on?',
    experience: 'How much experience do they have?',
    clarity: 'How clear is the outcome you want?',
    risk: 'What happens if the decision is wrong?',
    reversibility: 'How easily could the decision be reversed?',
    ai: 'How useful could AI be here?',
    constraints: 'Does this involve sensitive information or regulated decisions?',
    approved: 'AI check: approved system',
    tested: 'AI check: tested for this task',
    permissions: 'AI check: permissions defined',
    monitor: 'AI check: monitoring and stopping'
  };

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
    function v(n) { return (($('[data-a="' + n + '"]') || {}).value || ''); }
    return { responsibility: responsibility(), leader: v('leader'), owner: v('owner'), outcome: v('outcome'), why: v('why'), indicators: v('indicators') };
  }
  function resultText() {
    var r = current; if (!r) { return ''; }
    var L = [];
    L.push('Delegation recommendation · Kuma Partners · www.kuma.partners/resources/five-levels-of-delegation/');
    if (responsibility()) { L.push('Responsibility: ' + responsibility()); }
    L.push('Human delegation: Level ' + r.level + ' ' + r.levelInfo.name + '. ' + r.humanLine);
    L.push('AI delegation: ' + (r.ai === 0 ? 'No AI. ' : 'Level ' + r.ai + ' ' + r.aiInfo.name + '. ') + r.aiLine);
    L.push('');
    L.push('Why this combination?');
    r.reasons.concat(r.aiReasons, r.warnings).forEach(function (t) { L.push('- ' + t); });
    L.push(''); L.push('Your next conversation'); L.push(r.conversation);
    L.push(''); L.push('Agree before you start'); r.agree.forEach(function (t) { L.push('- ' + t); });
    L.push(''); L.push('A practical starting point, not a validated assessment or compliance determination. Not legal advice. Ultimate accountability stays with the leader.');
    return L.join('\n');
  }

  function render(r) {
    $('[data-r-level]', out).textContent = 'Level ' + r.level + ' · ' + r.levelInfo.name;
    $('[data-r-line]', out).textContent = r.humanLine;
    $('[data-r-ai]', out).textContent = r.ai === 0 ? 'No AI' : 'Level ' + r.ai + ' · ' + r.aiInfo.name;
    $('[data-r-ai-line]', out).textContent = r.aiLine;
    var rs = $('[data-r-resp]', out);
    if (rs) { rs.textContent = responsibility(); rs.hidden = !responsibility(); }
    fillList($('[data-r-reasons]', out), r.reasons.concat(r.aiReasons, r.warnings));
    $('[data-r-conversation]', out).textContent = r.conversation;
    fillList($('[data-r-agree]', out), r.agree);
    fillList($('[data-r-oversight]', out), r.oversight);
    fillList($('[data-r-boundaries]', out), r.boundaries);
    fillList($('[data-r-escalation]', out), r.escalation);
    fillList($('[data-r-review]', out), r.review);
    fillList($('[data-r-lifts]', out), r.lifts);
  }

  if (form && out && FL) {
    var err = $('[data-fd-err]');
    var checks = $('#fd-checks');
    var status = $('[data-fd-status]');
    function hideResult() { if (!out.hidden) { out.hidden = true; } current = null; if (status) { status.textContent = ''; } }
    function syncChecks() {
      if (!checks) { return; }
      var p = FL.preliminary(readInputs());
      var show = !!(p.ok && p.needsChecks);
      checks.hidden = !show;
      $$('input', checks).forEach(function (i) { i.disabled = !show; });
    }
    syncChecks();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      syncChecks();
      var res = FL.evaluate(readInputs());
      if (!res.ok) {
        var names = res.missing.map(function (k) { return QUESTIONS[k]; });
        err.textContent = 'Please answer every question so the recommendation is based on all of them. Missing: ' + names.join('; ') + '.';
        err.hidden = false; out.hidden = true; current = null;
        return;
      }
      err.hidden = true; err.textContent = '';
      current = res; render(res);
      out.hidden = false;
      out.focus({ preventScroll: true });
      out.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    });
    function resetAll() {
      form.reset(); hideResult(); err.hidden = true; err.textContent = ''; syncChecks();
      $$('[data-a]').forEach(function (i) { i.value = ''; });
    }
    form.addEventListener('reset', function () { setTimeout(function () { hideResult(); err.hidden = true; err.textContent = ''; syncChecks(); }, 0); });
    // Changing an answer removes the shown recommendation rather than leaving a stale one on screen.
    form.addEventListener('change', function () { syncChecks(); hideResult(); });

    $('[data-fd-copy]').addEventListener('click', function () {
      if (!current) { return; }
      copyText(resultText(), function (ok) { say(status, ok ? 'Recommendation copied.' : 'Copy failed. Use Print instead.'); });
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
      a.href = url; a.download = 'my-delegation-agreement-kuma-partners.txt';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      say(status, 'Your personalised agreement was downloaded as a text file.');
    });
    var again = $('[data-fd-again]');
    if (again) {
      again.addEventListener('click', function () {
        resetAll();
        var first = $('#fd-resp'); var top = $('#decision-tool');
        if (top) { top.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); }
        if (first) { first.focus({ preventScroll: true }); }
      });
    }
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
