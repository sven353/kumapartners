// 2027 founder year review (/offsite/norrsken-community/worksheet).
// Answers stay in this browser (localStorage, best effort, one versioned draft per journey).
// Nothing is sent unless the founder opens "Send a copy", ticks the box and submits the Netlify form.
// No analytics, no scoring, no dependencies.
document.addEventListener('DOMContentLoaded', function () {
  'use strict';

  var VERSION = 2;
  var KEY = 'nx-year-review:v2:';
  var UI_KEY = 'nx-year-review:v2:ui';

  var JOURNEYS = {
    'first-time': {
      label: 'First-time founders',
      dates: '9 to 11 February 2027',
      chapters: [
        { t: 'Challenge your assumptions', q: [
          ['Are you solving a real problem?', 'What evidence do you have that customers will pay for your solution? What are you still assuming?'],
          ['What if your idea is wrong?', 'What would convince you to change direction? What evidence might you currently be ignoring?'],
          ['What have you actually learnt in 2026?', 'Which conversations, experiments or setbacks changed your understanding of the opportunity?']
        ] },
        { t: 'Focus your resources', q: [
          ['What is the smallest meaningful next step?', 'If you had only 90 days and half your expected budget, what would you prioritise?'],
          ['How much time can you afford?', 'How long can you sustain the venture financially and personally before it needs to demonstrate meaningful progress?'],
          ['Who is missing from your journey?', 'Which skills, relationships or perspectives do you lack? Where are you trying to do too much alone?']
        ] },
        { t: 'Challenge yourself as a founder', q: [
          ['What are you avoiding?', 'Which difficult conversation, decision or experiment have you been postponing?'],
          ['What is your biggest blind spot?', 'What might an experienced entrepreneur question about your current approach?'],
          ['What must be true by December 2027?', 'Define three outcomes that would make the coming year a success, both professionally and personally.']
        ] }
      ]
    },
    'experienced': {
      label: 'Experienced founders',
      dates: '26 to 28 January 2027',
      chapters: [
        { t: 'Challenge your current reality', q: [
          ['Is your company growing, or just becoming more complicated?', 'Where has growth created additional complexity without creating proportional value?'],
          ['What are your numbers not telling you?', 'Which apparently positive indicators might be hiding underlying problems?'],
          ['What would you do differently if you started again?', 'Which products, markets, structures or investments would you not choose today?']
        ] },
        { t: 'Remove the friction', q: [
          ['Where are you the bottleneck?', 'Which decisions still depend on you that should no longer require your involvement?'],
          ['What is nobody telling you?', 'What might your leadership team, customers or investors see that you are not seeing?'],
          ['Which decision is becoming more expensive every month?', 'What are you postponing, and what is the financial, organisational or personal cost of waiting?']
        ] },
        { t: 'Redefine your next chapter', q: [
          ['Is your current role still the right one?', 'Does the company need the same founder it needed three years ago? Where should your role evolve?'],
          ['What has success cost you?', 'Consider your energy, health, relationships, freedom and financial independence. What are you no longer willing to sacrifice?'],
          ['What must be true by December 2027?', 'Do you want to scale, consolidate, prepare for an exit or fundamentally change your role? What three decisions would move you towards that outcome?']
        ] }
      ]
    }
  };

  var AGENDA = [
    'The assumption I need to challenge',
    'The decision I can no longer postpone',
    'The biggest risk I may be overlooking',
    'What I need to stop doing',
    'My three priorities for 2027'
  ];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var radios = $$('[data-journey]');
  var review = $('#review'), agendaSec = $('#agenda');
  var guided = $('[data-ws-guided]'), allBox = $('[data-ws-all]');
  var status = $('[data-ws-status]');
  var modeBtn = $('[data-ws-mode]');
  var ta = $('[data-ws-ta]');
  var agendaBox = $('[data-ws-agenda]');
  if (!radios.length || !review) return;

  function blank() { return { v: VERSION, a: ['', '', '', '', '', '', '', '', ''], g: ['', '', '', '', ''], t: '' }; }
  var drafts = {};
  var ui = { track: '', step: 1, steps: {}, mode: 'guided' };

  function load(track) {
    var d = blank();
    try {
      var raw = JSON.parse(localStorage.getItem(KEY + track) || 'null');
      if (raw && raw.v === VERSION && Array.isArray(raw.a) && Array.isArray(raw.g)) {
        for (var i = 0; i < 9; i++) if (typeof raw.a[i] === 'string') d.a[i] = raw.a[i];
        for (var j = 0; j < 5; j++) if (typeof raw.g[j] === 'string') d.g[j] = raw.g[j];
      }
    } catch (e) { /* storage unavailable or damaged: start blank */ }
    return d;
  }
  function saveDraft(track) {
    var d = drafts[track]; if (!d) return;
    d.t = new Date().toISOString();
    try { localStorage.setItem(KEY + track, JSON.stringify(d)); } catch (e) { /* ignore */ }
  }
  function saveUi() { try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch (e) { /* ignore */ } }

  try {
    var u = JSON.parse(localStorage.getItem(UI_KEY) || 'null');
    if (u && JOURNEYS[u.track]) {
      ui.track = u.track; ui.mode = u.mode === 'all' ? 'all' : 'guided';
      ['first-time', 'experienced'].forEach(function (k) { ui.steps[k] = Math.min(10, Math.max(1, parseInt(u.steps && u.steps[k], 10) || 1)); });
      ui.step = ui.steps[ui.track];
    }
  } catch (e) { /* ignore */ }

  function flat(track) {
    var out = [];
    JOURNEYS[track].chapters.forEach(function (c, ci) { c.q.forEach(function (q) { out.push({ chapter: c.t, ci: ci, h: q[0], e: q[1] }); }); });
    return out;
  }

  // ---------- guided mode ----------
  function renderGuided(focus) {
    var t = ui.track; if (!t) return;
    var qs = flat(t), n = Math.min(ui.step, 9) - 1, q = qs[n], d = drafts[t];
    $('[data-ws-chapter]').textContent = 'Chapter ' + (q.ci + 1) + ' of 3 · ' + q.chapter;
    $$('.nxw-seg i').forEach(function (s, i) { s.className = i < q.ci ? 'is-done' : (i === q.ci ? 'is-now' : ''); });
    $('[data-ws-count]').textContent = 'Question ' + (n + 1) + ' of 9';
    $('[data-ws-qh]').textContent = (n + 1) + '. ' + q.h;
    $('[data-ws-qe]').textContent = q.e;
    ta.value = d.a[n];
    $('[data-ws-back]').disabled = n === 0;
    $('[data-ws-next] .lbl').textContent = n === 8 ? 'Continue to my agenda' : 'Continue';
    if (focus) { var h = $('[data-ws-qh]'); h.focus({ preventScroll: true }); }
  }

  ta.addEventListener('input', function () {
    var t = ui.track; if (!t) return;
    drafts[t].a[Math.min(ui.step, 9) - 1] = ta.value; saveDraft(t);
  });
  function go(step) {
    ui.step = step; ui.steps[ui.track] = step; saveUi();
    if (step > 9) { showAgenda(true); return; }
    if (ui.mode === 'guided') agendaSec.hidden = true;
    renderGuided(true);
  }
  $('[data-ws-back]').addEventListener('click', function () { if (ui.step > 1) go(Math.min(ui.step, 9) - 1); });
  $('[data-ws-skip]').addEventListener('click', function () { go(ui.step + 1); });
  $('[data-ws-next]').addEventListener('click', function () { go(ui.step + 1); });

  // ---------- view all mode ----------
  function renderAll() {
    var t = ui.track; if (!t) return;
    var d = drafts[t], html = '', n = 0;
    JOURNEYS[t].chapters.forEach(function (c, ci) {
      html += '<section class="nxw-chapter" aria-labelledby="ws-all-c' + ci + '"><h3 class="nxw-chapter-h" id="ws-all-c' + ci + '">Chapter ' + (ci + 1) + ' · ' + esc(c.t) + '</h3>';
      c.q.forEach(function (q) {
        n++;
        html += '<div class="nxw-all-q"><label class="nxw-all-l" for="ws-all-' + n + '">' + n + '. ' + esc(q[0]) + '</label><p class="nxw-q-e" id="ws-all-e' + n + '">' + esc(q[1]) + '</p>' +
          '<textarea class="nxw-ta" id="ws-all-' + n + '" data-n="' + (n - 1) + '" rows="4" maxlength="3000" aria-describedby="ws-all-e' + n + '">' + esc(d.a[n - 1]) + '</textarea></div>';
      });
      html += '</section>';
    });
    allBox.innerHTML = html;
    $$('textarea', allBox).forEach(function (el) {
      el.addEventListener('input', function () { drafts[ui.track].a[+el.getAttribute('data-n')] = el.value; saveDraft(ui.track); });
    });
  }

  function setMode(mode, focus) {
    ui.mode = mode; saveUi();
    var all = mode === 'all';
    guided.hidden = all; allBox.hidden = !all;
    modeBtn.textContent = all ? 'Return to the guided review' : 'View all questions';
    modeBtn.setAttribute('aria-pressed', all ? 'true' : 'false');
    if (all) { renderAll(); showAgenda(false); }
    else { renderGuided(false); if (ui.step <= 9) agendaSec.hidden = true; else showAgenda(false); }
    if (focus) modeBtn.focus();
  }
  modeBtn.addEventListener('click', function () { setMode(ui.mode === 'all' ? 'guided' : 'all', true); });

  // ---------- agenda ----------
  function buildAgenda() {
    var t = ui.track, d = drafts[t], qs = flat(t);
    var opts = '<option value="">Copy from an answer…</option>' + qs.map(function (q, i) { return '<option value="' + i + '">' + (i + 1) + '. ' + esc(q.h) + '</option>'; }).join('');
    agendaBox.innerHTML = AGENDA.map(function (label, i) {
      return '<div class="nxw-ag"><label class="nxw-ag-l" for="ws-g' + i + '">' + esc(label) + '</label>' +
        '<textarea class="nxw-ta nxw-ta-s" id="ws-g' + i + '" data-g="' + i + '" rows="3" maxlength="2000">' + esc(d.g[i]) + '</textarea>' +
        '<div class="nxw-ag-copy"><label class="sr-only" for="ws-gc' + i + '">Copy an answer into: ' + esc(label) + '</label><select id="ws-gc' + i + '" data-gc="' + i + '">' + opts + '</select></div></div>';
    }).join('');
    $$('[data-g]', agendaBox).forEach(function (el) {
      el.addEventListener('input', function () { drafts[ui.track].g[+el.getAttribute('data-g')] = el.value; saveDraft(ui.track); });
    });
    $$('[data-gc]', agendaBox).forEach(function (sel) {
      sel.addEventListener('change', function () {
        if (sel.value === '') return;
        var i = +sel.getAttribute('data-gc'), text = drafts[ui.track].a[+sel.value] || '';
        sel.value = '';
        if (!text.trim()) { setStatus('That answer is empty, so nothing was copied.'); return; }
        var field = document.getElementById('ws-g' + i);
        field.value = field.value.trim() ? field.value.replace(/\s+$/, '') + '\n\n' + text : text;
        drafts[ui.track].g[i] = field.value; saveDraft(ui.track);
        setStatus('Answer copied. You can edit it.');
      });
    });
  }
  function showAgenda(focus) {
    if (!ui.track) return;
    buildAgenda(); agendaSec.hidden = false;
    if (focus) {
      var h = $('#agenda-h'); h.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); h.focus({ preventScroll: true });
    }
  }

  // ---------- journey selection ----------
  function setStatus(msg) { if (status) status.textContent = msg; }
  // Return link: keeps the track the visitor chose here, or the one the offsite page handed over.
  var backLink = document.querySelector('[data-ws-back-offsite]');
  var picked = '';
  function knownTrack() {
    var t = picked, q = '';
    if (!t) { try { q = new URLSearchParams(window.location.search).get('track') || ''; } catch (e) { q = ''; } t = JOURNEYS[q] ? q : ui.track; }
    return JOURNEYS[t] ? t : '';
  }
  function syncBack() {
    if (!backLink) return;
    var t = knownTrack();
    backLink.setAttribute('href', '/offsite/norrsken-community' + (t ? '?track=' + encodeURIComponent(t) : ''));
  }
  syncBack();
  function applyTrack(track, userAction) {
    if (!JOURNEYS[track]) return;
    var changed = ui.track !== track;
    ui.track = track;
    if (userAction) picked = track;
    syncBack();
    if (changed) { ui.step = ui.steps[track] || 1; }
    if (!drafts[track]) drafts[track] = load(track);
    radios.forEach(function (r) { r.checked = r.value === track; });
    review.hidden = false;
    $('[data-ws-journey]').textContent = JOURNEYS[track].label + ' · ' + JOURNEYS[track].dates;
    saveUi();
    setMode(ui.mode, false);
    if (ui.mode === 'guided' && ui.step > 9) showAgenda(false);
    if (userAction) {
      setStatus(JOURNEYS[track].label + ' questions loaded below. Your answers for each journey are kept separately.');
      review.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  }
  radios.forEach(function (r) { r.addEventListener('change', function () { if (r.checked) applyTrack(r.value, true); }); });

  // restore a saved session, otherwise leave nothing selected
  if (ui.track) { drafts[ui.track] = load(ui.track); applyTrack(ui.track, false); }

  // ---------- clear ----------
  var confirmBox = $('[data-ws-confirm]');
  $('[data-ws-clear-open]').addEventListener('click', function () { confirmBox.hidden = false; $('[data-ws-clear-cancel]').focus(); });
  $('[data-ws-clear-cancel]').addEventListener('click', function () { confirmBox.hidden = true; $('[data-ws-clear-open]').focus(); });
  function wipe(tracks) {
    tracks.forEach(function (t) { drafts[t] = blank(); try { localStorage.removeItem(KEY + t); } catch (e) { /* ignore */ } });
    try { localStorage.removeItem('jo-worksheet-v1'); } catch (e) { /* ignore */ }
    ui.step = 1; tracks.forEach(function (t) { ui.steps[t] = 1; }); saveUi();
    if (ui.mode === 'all') renderAll(); else renderGuided(false);
    buildAgenda(); agendaSec.hidden = ui.mode !== 'all';
    confirmBox.hidden = true;
    setStatus('Answers cleared.');
    review.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  $('[data-ws-clear-this]').addEventListener('click', function () { wipe([ui.track]); });
  $('[data-ws-clear-all]').addEventListener('click', function () { wipe(['first-time', 'experienced']); });

  // ---------- print ----------
  function buildPrint() {
    var t = ui.track, area = $('[data-ws-print-area]'); if (!t || !area) return;
    var d = drafts[t], n = 0;
    var h = '<h1>2027 founder year review</h1><p class="nxw-print-j">' + esc(JOURNEYS[t].label) + ' · ' + esc(JOURNEYS[t].dates) + '</p>';
    JOURNEYS[t].chapters.forEach(function (c, ci) {
      h += '<h2>Chapter ' + (ci + 1) + ' · ' + esc(c.t) + '</h2>';
      c.q.forEach(function (q) {
        n++;
        h += '<div class="nxw-print-q"><h3>' + n + '. ' + esc(q[0]) + '</h3><p class="nxw-print-e">' + esc(q[1]) + '</p><p class="nxw-print-a">' + (d.a[n - 1].trim() ? esc(d.a[n - 1]) : '<em>No answer</em>') + '</p></div>';
      });
    });
    h += '<h2 class="nxw-print-brk">My 2027 decision agenda</h2>';
    AGENDA.forEach(function (l, i) {
      h += '<div class="nxw-print-q"><h3>' + esc(l) + '</h3><p class="nxw-print-a">' + (d.g[i].trim() ? esc(d.g[i]) : '<em>Not completed</em>') + '</p></div>';
    });
    h += '<p class="nxw-print-f">Kuma Partners · kuma.partners/offsite/norrsken-community</p>';
    area.innerHTML = h;
  }
  $('[data-ws-print]').addEventListener('click', function () { buildPrint(); window.print(); });
  window.addEventListener('beforeprint', buildPrint);

  // ---------- optional copy to Kuma Partners ----------
  var form = $('#norrsken-community-worksheet-form');
  if (form) {
    var box = $('#ws-copy'), nameEl = $('#ws-name'), mailEl = $('#ws-email');
    var err = $('[data-ws-error]', form), ok = $('[data-ws-sent]', form), btn = $('[data-ws-send]', form);
    var sending = false;
    function fill() {
      var t = ui.track, d = drafts[t] || blank(), qs = t ? flat(t) : [];
      $('#ws-f-journey').value = t ? JOURNEYS[t].label + ' (' + JOURNEYS[t].dates + ')' : '';
      $('#ws-f-ts').value = new Date().toISOString();
      for (var i = 0; i < 9; i++) {
        $('[data-f="q' + (i + 1) + '"]', form).value = qs[i] ? qs[i].h : '';
        $('[data-f="a' + (i + 1) + '"]', form).value = d.a[i];
      }
      for (var j = 0; j < 5; j++) $('[data-f="g' + (j + 1) + '"]', form).value = d.g[j];
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      err.hidden = true; ok.hidden = true;
      var valid = ui.track && box.checked && nameEl.value.trim() !== '' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mailEl.value.trim());
      if (!valid) { err.hidden = false; return; }
      fill();
      sending = true;
      var label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Sending…';
      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString()
      }).then(function (r) {
        if (!r.ok) throw new Error('Status ' + r.status);
        try { localStorage.setItem('jo-worksheet-sent', new Date().toISOString()); } catch (x) { /* ignore */ }
        ok.hidden = false; sending = false; btn.disabled = false; btn.innerHTML = label;
      }).catch(function () {
        sending = false; btn.disabled = false; btn.innerHTML = label; err.hidden = false;
      });
    });
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
});
