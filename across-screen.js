/* Across Legal big screen (Spanish): shows the live counter while a question is open and the results after "Show results". */
(function () {
  var URL_JOIN = 'https://www.kuma.partners/across-legal-engagement/';
  var URL_SHORT = 'www.kuma.partners/across-legal-engagement/';
  var main = document.getElementById('main');
  var stepEl = document.getElementById('step');
  var qrSmall = document.getElementById('qrsmall');
  var urlPill = document.querySelector('.ps-bottom .ps-url');
  var st = null, key = '', countEl = null, panel = null, scroller = null;
  var qaBox = null, qaCount = null, qaView = null;
  var qa = PollQA.create({
    get: function (keys) {
      return fetch('/api/across/qa', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ keys: keys }), cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : { items: [] }; }).then(function (b) { return b.items || []; });
    },
    onChange: function () { paintQa(); }
  });
  function paintQa() {
    if (!qaBox) return;
    var items = qa.items();
    PollQA.draw(qaBox, items, qa.current(), { order: 'new', simple: true, empty: 'Las preguntas de la sala aparecer\u00e1n aqu\u00ed.' });
    if (qaCount) qaCount.textContent = items.length;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function qrBox(small) {
    var d = el('div', 'ps-qr' + (small ? ' small' : ''));
    d.innerHTML = PollQR.svg(URL_JOIN); // our own generated SVG, no user content
    return d;
  }
  function question(text) {
    var q = el('h1', 'ps-q', text);
    return q;
  }
  // long result lists (ten options) shrink a little until they fit the panel, so nothing is cut off on the projector
  function fit(p) {
    p.style.fontSize = '';
    if (p.classList.contains('scroll')) return;
    var f = 1;
    while (p.scrollHeight > p.clientHeight + 2 && f > 0.55) { f -= 0.05; p.style.fontSize = f.toFixed(2) + 'em'; }
  }
  function stopScroll() { if (scroller) { clearInterval(scroller); scroller = null; } }
  // slow automatic scroll for long lists of answers, so a full room stays readable without touching the mouse
  function autoScroll(box) {
    stopScroll();
    var wait = 0;
    scroller = setInterval(function () {
      if (box.scrollHeight <= box.clientHeight + 4) return;
      if (wait > 0) { wait--; return; }
      if (box.scrollTop + box.clientHeight >= box.scrollHeight - 1) { wait = 60; box.scrollTop = 0; return; }
      box.scrollTop += 1;
    }, 40);
  }

  function draw() {
    var isQa = !!(st && st.question && (st.question.type === 'qa' || st.question.type === 'wall') && (st.phase === 'open' || st.phase === 'shown'));
    var k = st ? (isQa ? 'qa' : st.phase) + '|' + (st.question ? st.question.id : '') + '|' + (st.oid || '') + (st.ended ? '|end' : '') : 'loading';
    stepEl.textContent = st && st.index ? 'Pregunta ' + st.index + ' de ' + st.total : '';
    urlPill.hidden = !st || st.phase === 'idle';
    urlPill.textContent = URL_SHORT;
    qrSmall.textContent = '';
    if (st && st.phase === 'open') qrSmall.appendChild(qrBox(true));
    if (!isQa) { qaBox = qaCount = null; }

    if (k !== key) {
      key = k;
      stopScroll();
      main.textContent = '';
      main.className = 'ps-main';
      countEl = panel = null;
      if (st && st.phase === 'idle' && st.ended) {
        main.classList.add('solo');
        var e = el('div', 'ps-left');
        e.appendChild(el('span', 'ac-eyebrow', 'JUNGLE SESSIONS \u00b7 ACROSS LEGAL'));
        e.appendChild(el('h1', 'ps-q', 'Gracias por compartir este momento con nosotros.'));
        e.appendChild(el('p', 'ps-sub', 'Esperamos que esta sesi\u00f3n te haya ayudado a comprender mejor tu forma de funcionar y a descubrir nuevas maneras de proteger tu energ\u00eda.'));
        main.appendChild(e);
        return;
      }
      if (!st || st.phase === 'idle') {
        main.classList.add('solo');
        var j = el('div', 'ps-join');
        j.appendChild(qrBox(false));
        var t = el('div', 'ps-left');
        t.appendChild(el('span', 'ac-eyebrow', 'JUNGLE SESSIONS \u00b7 ACROSS LEGAL'));
        var h = el('h1', 'ps-q');
        h.appendChild(document.createTextNode('Participa en '));
        h.appendChild(el('span', 'lav', 'la conversaci\u00f3n.'));
        t.appendChild(h);
        t.appendChild(el('p', 'ps-sub', 'Escanea el c\u00f3digo QR con tu m\u00f3vil.'));
        t.appendChild(el('p', 'ps-sub', 'Solo necesitas hacerlo una vez.'));
        t.appendChild(el('span', 'ps-url', URL_SHORT));
        t.appendChild(el('p', 'ac-meta', 'Neurodivergencia, liderazgo y crecimiento'));
        t.appendChild(el('p', 'ac-meta', '17 de diciembre de 2026 \u00b7 Barcelona'));
        j.appendChild(t);
        main.appendChild(j);
        return;
      }
      if (isQa) {
        var ql = el('div', 'ps-left');
        var wall = st.question.type === 'wall';
        ql.appendChild(el('span', 'ps-status ' + st.phase, st.phase === 'open' ? (wall ? 'Respuestas en directo' : 'Preguntas abiertas') : 'Cerrado'));
        ql.appendChild(question(st.question.text));
        ql.appendChild(el('p', 'ps-sub', st.phase === 'open' ? (wall ? 'Escribe tu respuesta en el m\u00f3vil. Aparecer\u00e1 aqu\u00ed al instante.' : (st.question.hint ? st.question.hint + ' ' : '') + 'Env\u00eda tus preguntas desde el m\u00f3vil. Hasta tres por persona.') : (wall ? 'Gracias por vuestras respuestas.' : 'Las preguntas est\u00e1n cerradas. Gracias.')));
        var qc = el('div', 'ps-count small');
        qaCount = el('b', '', '0');
        qc.appendChild(qaCount);
        qc.appendChild(el('span', '', wall ? 'respuestas' : 'preguntas'));
        ql.appendChild(qc);
        var qr = el('div', 'ps-right');
        qaBox = el('div', 'ps-panel qa-list');
        qr.appendChild(qaBox);
        main.appendChild(ql);
        main.appendChild(qr);
        paintQa();
        return;
      }
      var left = el('div', 'ps-left');
      var lbl = { ready: 'Pr\u00f3xima pregunta', open: 'Participa ahora', shown: 'Resultados' }[st.phase];
      left.appendChild(el('span', 'ps-status ' + st.phase, lbl));
      left.appendChild(question(st.question.text));
      var right = el('div', 'ps-right' + (st.phase === 'open' ? ' center' : ''));
      if (st.phase === 'ready') {
        main.classList.add('solo');
        left.appendChild(el('p', 'ps-sub', 'En breve, la siguiente pregunta. Mant\u00e9n la p\u00e1gina abierta en tu m\u00f3vil.'));
      } else if (st.phase === 'open') {
        left.appendChild(el('p', 'ps-sub', (st.question.hint ? st.question.hint + ' ' : '') + 'Responde desde tu m\u00f3vil.'));
        var c = el('div', 'ps-count');
        countEl = el('b', '', '0');
        c.appendChild(countEl);
        c.appendChild(el('span', '', 'respuestas'));
        right.appendChild(c);
      } else {
        panel = el('div', 'ps-panel' + (st.question.type === 'text' || st.question.type === 'cloud' ? ' scroll' : ''));
        right.appendChild(panel);
      }
      main.appendChild(left);
      if (right.childNodes.length) main.appendChild(right);
    }
    if (countEl && st.n != null && countEl.textContent !== String(st.n)) countEl.textContent = st.n;
    if (panel && st.result) {
      var rk = JSON.stringify(st.result);
      if (panel.dataset.k !== rk) {
        panel.dataset.k = rk;
        PollRender.render(panel, st.result);
        fit(panel);
        if (panel.classList.contains('scroll')) { panel.scrollTop = 0; autoScroll(panel); }
      }
    }
  }

  // countdown above the question, on the server clock
  var tbar = el('div', 'ps-timer'), tlab = el('span'), tTrack = el('span', 'tb'), tfill = el('i'), skew = 0, kicked = '', pt = null;
  tTrack.appendChild(tfill); tbar.appendChild(tlab); tbar.appendChild(tTrack); tbar.hidden = true;
  main.parentNode.insertBefore(tbar, main);
  setInterval(function () {
    if (!st || st.phase !== 'open' || !st.endsAt) { tbar.hidden = true; return; }
    var total = Math.max(1000, (st.secs || 30) * 1000);
    var left = st.endsAt - (Date.now() + skew);
    tbar.hidden = false;
    tbar.className = 'ps-timer' + (left <= 10000 ? ' low' : '');
    var t = Math.ceil(left / 1000);
    tlab.textContent = left > 0 ? Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2) : 'Se acab\u00f3 el tiempo';
    tfill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, left / total)) + ')';
    var k = st.oid + '|' + st.endsAt;
    if (left < -2200 && kicked !== k) { kicked = k; tick(); }
  }, 250);

  function tick() {
    clearTimeout(pt);
    fetch('/api/across/screen', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (b) {
        st = b; if (b.now) skew = b.now - Date.now(); draw();
        if (b.question && (b.question.type === 'qa' || b.question.type === 'wall') && b.keys) qa.update(b.keys, b.cur || null);
      })
      .catch(function () {})
      .then(function () { pt = setTimeout(tick, st && st.question && (st.question.type === 'qa' || st.question.type === 'wall') && st.phase !== 'ready' ? 1000 : 2000); });
  }
  draw();
  tick();
})();
