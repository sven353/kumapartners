/* Across Legal audience page (Spanish). Same behaviour as poll.js: follows the question the facilitator has opened, sends one answer, shows results when published. */
(function () {
  var app = document.getElementById('app');
  var stepEl = document.getElementById('step');
  var titleEl = document.getElementById('title');
  var ledeEl = document.getElementById('lede');
  var memory = {};
  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { if (v === undefined) return memory[k] || null; memory[k] = v; }
    return null;
  }
  function genId() {
    var a = new Uint8Array(12);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  var voter = store('across_vid');
  if (!voter || !/^[A-Za-z0-9_-]{16,40}$/.test(voter)) { voter = genId(); store('across_vid', voter); }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function api(path, opt) {
    return fetch('/api/across/' + path, Object.assign({ cache: 'no-store' }, opt || {})).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (b) { return { status: r.status, body: b }; });
    });
  }

  var st = null;            // latest public state
  var viewKey = '';         // what is currently drawn, so typing is never wiped by a refresh
  var draft = {};           // answer being built
  var editing = false;      // true when changing an already sent answer
  var resultKey = '';

  function answeredKey() { return 'across_a_' + (st.oid || '') + '_' + st.question.id; }
  function sentAnswer() { var v = store(answeredKey()); try { return v ? JSON.parse(v) : null; } catch (e) { return null; } }

  // head: the dark header (title, optional accent in light petrol, one line under it)
  function setHead(title, accent, lede) {
    titleEl.textContent = title;
    if (accent) {
      titleEl.appendChild(document.createTextNode(' '));
      var a = el('span', 'lav', accent);
      titleEl.appendChild(a);
    }
    ledeEl.textContent = lede || '';
  }
  var DONT = 'No incluyas informaci\u00f3n personal, m\u00e9dica, confidencial o relativa a tus clientes.';
  function noticeItems(ul) {
    ul.appendChild(el('li', '', 'No te pediremos tu nombre, correo electr\u00f3nico ni ning\u00fan registro.'));
    ul.appendChild(el('li', '', DONT));
    ul.appendChild(el('li', '', 'Tus respuestas se utilizar\u00e1n para la conversaci\u00f3n durante esta sesi\u00f3n.'));
    ul.appendChild(el('li', '', 'Para que cada persona responda una sola vez por pregunta, tu navegador genera un identificador aleatorio y lo env\u00eda con tus respuestas. No contiene nada sobre ti y no est\u00e1 vinculado a tu nombre ni a ninguna cuenta. Los resultados se muestran siempre agrupados.'));
    ul.appendChild(el('li', '', 'La aplicaci\u00f3n no guarda tu direcci\u00f3n IP. El servicio de alojamiento web conserva registros t\u00e9cnicos rutinarios, como cualquier sitio web.'));
    ul.appendChild(el('li', '', 'Las respuestas se eliminan autom\u00e1ticamente el 18 de diciembre de 2026.'));
    var li = el('li', '');
    var a = el('a', '', 'Pol\u00edtica de privacidad');
    a.href = '/privacy'; a.target = '_blank'; a.rel = 'noopener';
    li.appendChild(a);
    ul.appendChild(li);
  }
  // complete notice: shown on the welcome screen
  function notice() {
    var c = el('div', 'pl-notice');
    c.appendChild(el('h2', '', 'Antes de participar'));
    var ul = el('ul', '');
    noticeItems(ul);
    c.appendChild(ul);
    return c;
  }
  // short reminder for every other screen, with the complete notice one tap away (native details element, works with a keyboard and screen readers)
  function reminder() {
    var c = el('div', 'ac-remind');
    c.appendChild(el('p', '', 'No incluyas informaci\u00f3n personal, m\u00e9dica, confidencial o relativa a tus clientes. No pedimos nombre ni registro y los resultados se muestran agrupados.'));
    var d = el('details', 'ac-more');
    d.appendChild(el('summary', '', 'Informaci\u00f3n completa sobre privacidad'));
    var ul = el('ul', '');
    noticeItems(ul);
    d.appendChild(ul);
    c.appendChild(d);
    return c;
  }
  var foot = document.getElementById('privacy');
  function setFoot(full) {
    if (!foot) return;
    foot.textContent = '';
    if (!full) foot.appendChild(reminder());
  }
  function wait(title, accent, text) {
    setHead(title, accent, text);
    var w = el('div', 'pl-wait');
    w.appendChild(el('div', 'pl-pulse'));
    w.appendChild(el('p', '', 'Esta p\u00e1gina se actualiza sola.'));
    return w;
  }

  function draw(force) {
    var key;
    if (!st) key = 'loading';
    else if (st.phase === 'open' && isFeed()) key = 'qa|' + st.oid + '|' + st.question.id + '|' + qaMine().length;
    else if (st.phase === 'idle') key = 'idle|' + (st.ended ? 'end' : 'wait');
    else if (st.phase === 'open') key = 'open|' + st.oid + '|' + st.question.id + '|' + (sentAnswer() && !editing ? 'sent' : 'form');
    else if (st.phase === 'shown') key = 'shown|' + st.question.id + '|' + st.phones;
    else key = st.phase + '|' + st.index;
    if (!force && key === viewKey) return;
    viewKey = key;
    app.textContent = '';
    app.appendChild(tbar);
    setFoot(!!st && st.phase === 'idle');
    stepEl.textContent = st && st.index ? 'Pregunta ' + st.index + ' de ' + st.total : '';
    if (!st) { app.appendChild(wait('Conectando', '', '')); return; }
    if (st.phase === 'idle' && st.ended) { drawEnd(); return; }
    if (st.phase === 'idle') { drawWelcome(); return; }
    if (st.phase === 'ready') { drawBetween(); return; }
    if (st.phase === 'open') { if (isFeed()) drawQa(); else if (sentAnswer() && !editing) drawSent(); else drawForm(); return; }
    if (st.phase === 'shown') {
      if (st.phones && isFeed()) drawFeedList();
      else if (st.phones) drawResults();
      else drawClosed();
    }
  }

  function drawWelcome() {
    setHead('Jungle Sessions', '', 'Neurodivergencia, liderazgo y crecimiento');
    var c = el('div', 'ac-welcome');
    c.appendChild(el('p', 'ac-hello', 'Bienvenido/a.'));
    c.appendChild(el('p', '', 'Durante la sesi\u00f3n te invitaremos a participar en algunas preguntas. Tus respuestas nos ayudar\u00e1n a descubrir c\u00f3mo pensamos, trabajamos y gestionamos nuestra energ\u00eda.'));
    c.appendChild(el('p', '', 'No necesitas registrarte.'));
    c.appendChild(el('p', 'ac-strong', 'La primera pregunta aparecer\u00e1 aqu\u00ed autom\u00e1ticamente.'));
    app.appendChild(c);
    app.appendChild(notice());
  }
  function drawBetween() {
    setHead('En breve, la siguiente pregunta.', '', 'Mant\u00e9n esta p\u00e1gina abierta en tu m\u00f3vil.');
    var w = el('div', 'pl-wait');
    w.appendChild(el('div', 'pl-pulse'));
    w.appendChild(el('p', '', 'La pantalla se actualizar\u00e1 autom\u00e1ticamente.'));
    app.appendChild(w);
  }
  function drawClosed() {
    setHead('Esta pregunta ya est\u00e1 cerrada.', '', 'En breve continuaremos con la sesi\u00f3n.');
    var w = el('div', 'pl-wait');
    w.appendChild(el('div', 'pl-pulse'));
    w.appendChild(el('p', '', 'La pantalla se actualizar\u00e1 autom\u00e1ticamente.'));
    app.appendChild(w);
  }
  function drawEnd() {
    setHead('Gracias por compartir este momento con nosotros.', '', '');
    var c = el('div', 'ac-welcome');
    c.appendChild(el('p', '', 'Esperamos que esta sesi\u00f3n te haya ayudado a comprender mejor tu forma de funcionar y a descubrir nuevas maneras de proteger tu energ\u00eda.'));
    c.appendChild(el('p', '', 'Si quieres seguir explorando, puedes descubrir tu perfil cognitivo en My Spiky Profile.'));
    var a = el('a', 'btn go pl-send', 'Descubrir My Spiky Profile');
    a.href = 'https://myspikyprofile.com/'; a.target = '_blank'; a.rel = 'noopener';
    c.appendChild(a);
    app.appendChild(c);
  }

  // Live Q&A: up to three questions per person, sent one by one. Own questions are kept on this phone only.
  function isFeed() { return !!(st && st.question && (st.question.type === 'qa' || st.question.type === 'wall')); }
  function qaKey() { return 'across_qa_' + (st.oid || '') + '_' + st.question.id; }
  function qaMine() {
    if (!st || !st.question) return [];
    try { var v = JSON.parse(store(qaKey()) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function drawQa() {
    var mine = qaMine();
    var wall = st.question.type === 'wall';
    var left = (wall ? 1 : 3) - mine.length;
    if (wall) setHead(left > 0 ? st.question.text : '\u00a1Gracias por participar!', '', left > 0 ? 'Con una frase es suficiente. Las respuestas de todos aparecen aqu\u00ed cuando env\u00edas la tuya.' : 'Tu respuesta se ha registrado. Las de los dem\u00e1s aparecen debajo a medida que llegan.');
    else setHead(st.question.text, '', left > 0 ? (st.question.hint ? st.question.hint + ' ' : '') + 'Puedes enviar hasta tres preguntas. El equipo las revisa antes de mostrarlas.' : 'Has enviado tus tres preguntas. \u00a1Gracias por participar!');
    var card = el('div', 'pl-form');
    if (left > 0) {
      var ta = el('textarea', 'pl-in');
      card.appendChild(el('p', 'pl-note', DONT));
      var MAXL = st.question.maxlen || 280;
      ta.maxLength = MAXL; ta.setAttribute('aria-label', 'Tu pregunta');
      ta.placeholder = wall ? 'Tu respuesta' : 'Tu pregunta';
      var cnt = el('div', 'pl-count');
      var send = el('button', 'btn go pl-send', wall ? 'Enviar respuesta' : 'Enviar pregunta');
      send.type = 'button';
      var msg = el('div', 'pl-msg');
      msg.hidden = true;
      var upd = function () { cnt.textContent = ta.value.length + ' / ' + MAXL + (wall ? '' : '. Preguntas restantes: ' + left); send.disabled = !ta.value.trim(); };
      ta.oninput = upd;
      card.appendChild(ta); card.appendChild(cnt); card.appendChild(send);
      card.appendChild(msg);
      upd();
      send.onclick = function () {
        send.disabled = true; msg.hidden = true;
        var text = ta.value.trim();
        api('vote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ qid: st.question.id, voter: voter, answer: text }) })
          .then(function (r) {
            if (r.status === 200) { var m = qaMine(); m.push(text); store(qaKey(), JSON.stringify(m)); draw(true); return; }
            msg.hidden = false;
            if (r.status === 409 && r.body && r.body.error === 'limit') { store(qaKey(), JSON.stringify(['', '', ''].map(function (x, i) { return mine[i] || '(enviada antes)'; }))); draw(true); return; }
            msg.textContent = r.status === 409 ? 'Esta pregunta se acaba de cerrar. Tu respuesta no ha llegado.' : 'No se ha podido enviar. Revisa tu texto e int\u00e9ntalo de nuevo.';
            send.disabled = false;
            if (r.status === 409) tick();
          })
          .catch(function () { msg.hidden = false; msg.textContent = 'No hay conexi\u00f3n. Int\u00e9ntalo de nuevo en unos segundos.'; send.disabled = false; });
      };
    }
    if (wall && mine.length) {
      var live = el('div', 'qa-list phone');
      live.style.marginTop = '18px';
      card.appendChild(live);
      phoneFeed = PollQA.create({
        get: function (keys) {
          return fetch('/api/across/qa', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ keys: keys }), cache: 'no-store' })
            .then(function (r) { return r.ok ? r.json() : { items: [] }; }).then(function (b) { return b.items || []; });
        },
        onChange: function (items, cur) { PollQA.draw(live, items, cur, { order: 'new', simple: true, empty: 'Las respuestas aparecen aqu\u00ed.' }); }
      });
      refreshFeed();
    } else if (mine.length) {
      card.appendChild(el('h2', 'pl-sub', wall ? 'Tu respuesta' : 'Tus preguntas'));
      var ul = el('ul', 'pl-mine');
      mine.forEach(function (t) { ul.appendChild(el('li', '', t)); });
      card.appendChild(ul);
    }
    app.appendChild(card);
  }

  function drawSent() {
    setHead('\u00a1Gracias por participar!', '', 'Tu respuesta se ha registrado.');
    var c = el('div', 'pl-done');
    var wt = el('div', 'pl-wait');
    wt.appendChild(el('div', 'pl-pulse'));
    wt.appendChild(el('p', 'ac-strong', 'Esperando los resultados del grupo.'));
    wt.appendChild(el('p', '', 'La pantalla se actualizar\u00e1 autom\u00e1ticamente.'));
    c.appendChild(wt);
    var b = el('button', 'btn ghost sm', 'Cambiar mi respuesta');
    b.type = 'button';
    b.onclick = function () { editing = true; draft = sentAnswer(); draw(true); };
    c.appendChild(b);
    app.appendChild(c);
  }

  function drawForm() {
    var q = st.question;
    var card = el('div', 'pl-form');
    setHead(q.text, '', '');
    var send = el('button', 'btn go pl-send', 'Enviar respuesta');
    send.type = 'button';
    var msg = el('div', 'pl-msg');
    msg.hidden = true;
    var prior = editing ? draft : null;

    function ready(ok) { send.disabled = !ok; }
    function body() {
      if (q.type === 'single') {
        var sel = typeof prior === 'string' ? prior : null;
        ledeEl.textContent = q.hint || 'Elige una opci\u00f3n.';
        var list = el('div', 'pl-opts');
        q.options.forEach(function (o) {
          var b = el('button', 'pl-opt');
          b.type = 'button';
          b.setAttribute('aria-pressed', o.id === sel ? 'true' : 'false');
          b.appendChild(el('span', 'dot'));
          b.appendChild(el('span', '', o.label));
          b.onclick = function () {
            sel = o.id;
            Array.prototype.forEach.call(list.children, function (x) { x.setAttribute('aria-pressed', 'false'); });
            b.setAttribute('aria-pressed', 'true');
            draft = sel; ready(true);
          };
          list.appendChild(b);
        });
        card.appendChild(list);
        draft = sel; ready(!!sel);
      } else if (q.type === 'multiple') {
        var chosen = Array.isArray(prior) ? prior.slice() : [];
        var hint = ledeEl;
        var list2 = el('div', 'pl-opts');
        var btns = [];
        var refresh = function () {
          hint.textContent = (q.hint || 'Selecciona hasta ' + q.max + ' opciones.') + ' Seleccionadas: ' + chosen.length + ' de ' + q.max + '.';
          btns.forEach(function (x) {
            var on = chosen.indexOf(x.id) >= 0;
            x.b.setAttribute('aria-pressed', on ? 'true' : 'false');
            x.b.disabled = !on && chosen.length >= q.max;
          });
          draft = chosen.slice(); ready(chosen.length > 0);
        };
        q.options.forEach(function (o) {
          var b = el('button', 'pl-opt multi');
          b.type = 'button';
          b.appendChild(el('span', 'dot'));
          b.appendChild(el('span', '', o.label));
          b.onclick = function () {
            var i = chosen.indexOf(o.id);
            if (i >= 0) chosen.splice(i, 1); else if (chosen.length < q.max) chosen.push(o.id);
            refresh();
          };
          btns.push({ id: o.id, b: b });
          list2.appendChild(b);
        });
        card.appendChild(list2);
        refresh();
      } else if (q.type === 'scale') {
        var val = typeof prior === 'number' ? prior : null;
        ledeEl.textContent = 'Toca un n\u00famero del 1 al 7.';
        var row = el('div', 'pl-scale');
        for (var i = 1; i <= 7; i++) (function (n) {
          var b = el('button', '', String(n));
          b.type = 'button';
          b.setAttribute('aria-pressed', n === val ? 'true' : 'false');
          b.onclick = function () {
            Array.prototype.forEach.call(row.children, function (x) { x.setAttribute('aria-pressed', 'false'); });
            b.setAttribute('aria-pressed', 'true'); draft = n; ready(true);
          };
          row.appendChild(b);
        })(i);
        card.appendChild(row);
        var ends = el('div', 'pl-ends');
        ends.appendChild(el('span', '', q.low ? '1 = ' + q.low : ''));
        ends.appendChild(el('span', '', q.high ? '7 = ' + q.high : ''));
        card.appendChild(ends);
        draft = val; ready(val !== null);
      } else if (q.type === 'cloud') {
        var NW = q.words || 3;
        ledeEl.textContent = q.hint || (NW === 1 ? 'Escribe una palabra o una expresi\u00f3n breve.' : 'Hasta ' + NW + ' respuestas. Mejor si son cortas.');
        var ins = [];
        card.appendChild(el('p', 'pl-note', DONT));
        for (var k = 0; k < NW; k++) {
          var inp = el('input', 'pl-in');
          inp.type = 'text'; inp.maxLength = q.maxlen || 40; inp.autocomplete = 'off';
          inp.placeholder = NW === 1 ? 'Tu respuesta' : 'Respuesta ' + (k + 1);
          inp.setAttribute('aria-label', NW === 1 ? 'Tu respuesta' : 'Respuesta ' + (k + 1));
          if (Array.isArray(prior) && prior[k]) inp.value = prior[k];
          inp.oninput = function () { draft = ins.map(function (x) { return x.value.trim(); }).filter(Boolean); ready(draft.length > 0); };
          ins.push(inp); card.appendChild(inp);
        }
        draft = ins.map(function (x) { return x.value.trim(); }).filter(Boolean); ready(draft.length > 0);
      } else {
        ledeEl.textContent = q.hint || 'Escribe una o dos frases. Sin nombres, por favor.';
        var ta = el('textarea', 'pl-in');
        card.appendChild(el('p', 'pl-note', DONT));
        var ML = q.maxlen || 280; ta.maxLength = ML; ta.setAttribute('aria-label', 'Tu respuesta');
        if (typeof prior === 'string') ta.value = prior;
        var cnt = el('div', 'pl-count');
        var upd = function () { draft = ta.value.trim(); cnt.textContent = ta.value.length + ' / ' + ML; ready(draft.length > 0); };
        ta.oninput = upd;
        card.appendChild(ta); card.appendChild(cnt); upd();
      }
    }
    body();

    send.onclick = function () {
      send.disabled = true; msg.hidden = true;
      var sentDraft = draft;
      api('vote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ qid: q.id, voter: voter, answer: sentDraft }) })
        .then(function (r) {
          if (r.status === 200) { store(answeredKey(), JSON.stringify(sentDraft)); editing = false; draw(true); return; }
          msg.hidden = false;
          msg.textContent = r.status === 409 ? 'Esta pregunta se acaba de cerrar. Tu respuesta no ha llegado.' : 'No se ha podido enviar. Revisa tu respuesta e int\u00e9ntalo de nuevo.';
          send.disabled = false;
          if (r.status === 409) tick();
        })
        .catch(function () { msg.hidden = false; msg.textContent = 'No hay conexi\u00f3n. Int\u00e9ntalo de nuevo en unos segundos.'; send.disabled = false; });
    };
    card.appendChild(send);
    card.appendChild(msg);
    if (editing) {
      var cancel = el('button', 'link', 'Mantener mi primera respuesta');
      cancel.type = 'button';
      cancel.style.cssText = 'display:block;margin:14px auto 0';
      cancel.onclick = function () { editing = false; draw(true); };
      card.appendChild(cancel);
    }
    app.appendChild(card);
  }

  // Q&A and live answers, shown read-only on the phones after the presenter closes them
  var phoneFeed = null;
  function drawFeedList() {
    setHead(st.question.text, '', 'La lista se actualiza sola.');
    var box = el('div', 'qa-list phone');
    app.appendChild(box);
    phoneFeed = PollQA.create({
      get: function (keys) {
        return fetch('/api/across/qa', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ keys: keys }), cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : { items: [] }; }).then(function (b) { return b.items || []; });
      },
      onChange: function (items, cur) { PollQA.draw(box, items, cur, { order: 'new', simple: true, empty: 'Todav\u00eda no hay nada.' }); }
    });
    refreshFeed();
  }
  function refreshFeed() {
    var live = st && st.question && ((st.phase === 'shown' && st.phones) || (st.phase === 'open' && st.question.type === 'wall' && qaMine().length));
    if (!phoneFeed || !live) return;
    fetch('/api/across/screen', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (b) { if (b && b.keys && phoneFeed) phoneFeed.update(b.keys, b.cur || null); }).catch(function () {});
  }

  function drawResults() {
    setHead(st.question.text, '', 'Resultados');
    var card = el('div', 'pl-card');
    app.appendChild(card);
    api('results?scope=phones').then(function (r) {
      if (r.status === 200) PollRender.render(card, r.body.result);
    });
  }

  // countdown: follows the server clock, is the first thing in the sheet and is put back after every redraw
  var tbar = el('div', 'pl-timer'), tfill = el('i'), tlab = el('span'), tTrack = el('span', 'tb'), skew = 0, kicked = '';
  tTrack.appendChild(tfill); tbar.appendChild(tlab); tbar.appendChild(tTrack); tbar.hidden = true;
  setInterval(function () {
    if (!st || st.phase !== 'open' || !st.endsAt) { tbar.hidden = true; return; }
    var total = Math.max(1000, st.endsAt - (st.startAt || st.endsAt - 30000));
    var left = st.endsAt - (Date.now() + skew);
    tbar.hidden = false;
    tbar.className = 'pl-timer' + (left <= 10000 ? ' low' : '');
    tlab.textContent = left > 0 ? 'Quedan ' + Math.floor(Math.ceil(left / 1000) / 60) + ':' + ('0' + (Math.ceil(left / 1000) % 60)).slice(-2) : 'Se acab\u00f3 el tiempo';
    tfill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, left / total)) + ')';
    var k = st.oid + '|' + st.endsAt;
    if (left < -2200 && kicked !== k) { kicked = k; tick(); }
  }, 250);

  var timer = null, fails = 0;
  var offline = el('div', 'ac-offline');
  offline.setAttribute('role', 'status');
  offline.hidden = true;
  offline.appendChild(el('strong', '', 'Estamos intentando recuperar la conexi\u00f3n.'));
  offline.appendChild(el('span', '', 'No necesitas cerrar esta p\u00e1gina.'));
  document.body.insertBefore(offline, document.body.firstChild);
  function tick() {
    clearTimeout(timer);
    var next = function () { timer = setTimeout(tick, Math.min(3000 + fails * 2000, 12000)); };
    if (document.hidden) { next(); return; }
    api('state').then(function (r) {
      if (r.status !== 200) throw new Error('bad');
      fails = 0; offline.hidden = true;
      var prevOid = st && st.oid, prevQ = st && st.question && st.question.id;
      st = r.body;
      if (st.now) skew = st.now - Date.now();
      if (st.endsAt && st.secs) st.startAt = st.endsAt - st.secs * 1000;
      if (st.phase !== 'open' || st.oid !== prevOid || (st.question && st.question.id !== prevQ)) { editing = false; }
      draw(false);
      refreshFeed();
    }).catch(function () { fails++; if (fails >= 2) offline.hidden = false; }).then(next);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
  draw(true);
  tick();
})();
