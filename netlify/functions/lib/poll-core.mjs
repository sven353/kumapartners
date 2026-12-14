// Live poll for kuma.partners/PPI-engagement. Pure logic: the store (Netlify Blobs, or a fake one in tests)
// is passed in, so everything here can be tested without a network.
//
// Storage layout (one Blobs store, "ppi-poll"):
//   config                         the questions
//   state                          what is live right now (question, phase, whether phones see results)
//   votes/<mode>/<qid>/<voter>     one record per voter and question (a repeat vote overwrites, never doubles)
//   final/<mode>/<qid>             the results frozen when "Show results" is pressed
//   hidden/<mode>/<qid>            answers or words the presenter has hidden
//   qa/<mode>/<qid>/<who>~<slot>   one live Q&A question (at most 3 per person), with flags h (hidden) and d (answered)
//
// <mode> is "rehearsal" or "live", so test votes never mix with the real ones.
//
// Environment variable (set in Netlify, never in the repo): POLL_ADMIN_KEY, the presenter passphrase.

import { createHash, timingSafeEqual, randomBytes } from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';

// Event options. The PPI poll passes none, so nothing below changes for it. Another event (see across.mjs) passes:
//   defaults  the starting questions     stop      stop words for the word cloud
//   moderate  new live Q&A items start hidden until the moderator shows them
//   quietFeed live Q&A and open text are never pushed to the phones automatically
//   file      prefix of the CSV file name   meta  { id, title } shown in the admin header
const als = new AsyncLocalStorage();
const ev = () => als.getStore() || {};

export const MODES = ['rehearsal', 'live'];
export const TYPES = ['single', 'multiple', 'scale', 'cloud', 'text', 'qa', 'wall'];
// qa: live questions, 3 per person, moderated. wall: live answers, 1 per person, shown as they arrive.
const isFeed = (q) => !!q && (q.type === 'qa' || q.type === 'wall');
const perPerson = (q) => (q.type === 'wall' ? 1 : 3);
const MAX_QUESTIONS = 20;
const MAX_OPTIONS = 10;

export const DEFAULT_QUESTIONS = [
  {
    id: 'q8', type: 'single', text: 'Which kind of AI user are you?',
    options: [
      { id: 'o1', label: 'AI rookie' },
      { id: 'o2', label: 'AI beginner' },
      { id: 'o3', label: 'AI advanced' },
      { id: 'o4', label: 'AI expert' },
      { id: 'o5', label: 'Recovering vibe coder' }
    ]
  },
  {
    id: 'q1', type: 'single', text: 'How often do you use AI in your working day?',
    options: [
      { id: 'o1', label: 'Every day' },
      { id: 'o2', label: 'A few times a week' },
      { id: 'o3', label: 'Now and then' },
      { id: 'o4', label: 'Not yet' }
    ]
  },
  {
    id: 'q2', type: 'multiple', max: 2, text: 'Where do you feel the most pressure at work right now?',
    options: [
      { id: 'o1', label: 'Workload' },
      { id: 'o2', label: 'Pace of change' },
      { id: 'o3', label: 'Uncertainty about AI' },
      { id: 'o4', label: 'Client expectations' },
      { id: 'o5', label: 'Staying connected with colleagues' },
      { id: 'o6', label: 'Energy and recovery' }
    ]
  },
  {
    id: 'q3', type: 'scale', min: 1, max: 7, low: 'Not at all', high: 'Completely',
    text: 'How confident are you in judging when to trust an AI answer?'
  },
  { id: 'q4', type: 'cloud', words: 3, text: 'In up to three words: how does AI feel at work today?' },
  {
    id: 'q5', type: 'single', text: 'When AI and human judgement disagree, who should have the final say?',
    options: [
      { id: 'o1', label: 'The person closest to the work' },
      { id: 'o2', label: 'The manager' },
      { id: 'o3', label: 'The team together' },
      { id: 'o4', label: 'It depends on the stakes' }
    ]
  },
  { id: 'q6', type: 'text', text: 'What is one question about AI and wellbeing you would like answered today?' },
  { id: 'q7', type: 'qa', text: 'Your questions for us' },
  { id: 'q9', type: 'wall', text: 'What is your takeaway from today?' },
  { id: 'q10', type: 'wall', text: 'What is the one thing you will try tomorrow?' }
];

function migrate(cfg) {
  if (cfg.v >= 3) return cfg;
  let questions = cfg.questions.slice();
  const ids = new Set(questions.map((q) => q.id));
  const room = () => questions.length < MAX_QUESTIONS;
  if (!(cfg.v >= 2)) {
    if (!questions.some((q) => q.type === 'qa') && room()) questions.push({ id: ids.has('q7') ? rid('q') : 'q7', type: 'qa', text: 'Your questions for us' });
  }
  // v3: the AI user question goes first, the two takeaway questions go last
  const add = (id) => DEFAULT_QUESTIONS.find((q) => q.id === id);
  if (!ids.has('q8') && room()) questions.unshift(add('q8'));
  for (const id of ['q9', 'q10']) if (!ids.has(id) && room()) questions.push(add(id));
  return { ...cfg, questions, v: 3 };
}

const DEFAULT_STATE = { rev: 0, mode: 'rehearsal', qid: null, phase: 'idle', phones: false, oid: null, qaCur: null, autoPhones: true, endsAt: null };

// Timer: seconds to answer per question (0 = no timer). A question without its own value gets the default for its type.
const DEFAULT_SECS = { single: 30, multiple: 30, scale: 30, cloud: 60, text: 90, wall: 90, qa: 0 };
const GRACE_MS = 2000;
export const secsOf = (q) => {
  const n = q && Number.isFinite(q.secs) ? q.secs : (q && DEFAULT_SECS[q.type]) || 0;
  return Math.max(0, Math.min(n, 600));
};
const clr = () => (ev().meta ? { ended: false } : {});
const autoPhonesOn = (state, q) => state.autoPhones !== false && q.type !== 'text' && !q.moderate && !(ev().quietFeed && isFeed(q));
const autoOf = (q) => !q || q.auto !== false;
const deadline = (q) => (secsOf(q) ? Date.now() + secsOf(q) * 1000 : null);

const bad = (message, status = 400) => Object.assign(new Error(message), { status });
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const rid = (prefix = '') => prefix + randomBytes(4).toString('hex');
const idOf = (s, n = 24) => String(s ?? '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, n);
const short = (voter) => createHash('sha1').update(voter).digest('hex').slice(0, 8);
const VOTER_RE = /^[A-Za-z0-9_-]{16,40}$/;

// ---------- questions ----------

export function sanitizeQuestions(list) {
  if (!Array.isArray(list)) throw bad('The questions must be a list.');
  if (list.length > MAX_QUESTIONS) throw bad('At most ' + MAX_QUESTIONS + ' questions.');
  const seen = new Set();
  return list.map((q, i) => {
    const n = 'Question ' + (i + 1) + ': ';
    if (!q || !TYPES.includes(q.type)) throw bad(n + 'unknown type.');
    const text = clean(q.text, 200);
    if (!text) throw bad(n + 'the question text is empty.');
    let id = idOf(q.id);
    if (!id || seen.has(id)) id = rid('q');
    seen.add(id);
    const out = { id, type: q.type, text };
    if (q.type === 'single' || q.type === 'multiple') {
      const oseen = new Set();
      out.options = [];
      for (const op of Array.isArray(q.options) ? q.options : []) {
        const label = clean(op && op.label, 80);
        if (!label) continue;
        let oid = idOf(op.id, 16);
        if (!oid || oseen.has(oid)) oid = rid('o');
        oseen.add(oid);
        out.options.push({ id: oid, label });
      }
      if (out.options.length < 2) throw bad(n + 'add at least two options.');
      if (out.options.length > MAX_OPTIONS) throw bad(n + 'at most ' + MAX_OPTIONS + ' options.');
      if (q.type === 'multiple') {
        const m = parseInt(q.max, 10);
        out.max = Number.isFinite(m) ? Math.min(Math.max(m, 1), out.options.length) : Math.min(2, out.options.length);
      }
    }
    if (q.type === 'scale') {
      out.min = 1;
      out.max = 7;
      out.low = clean(q.low, 30);
      out.high = clean(q.high, 30);
    }
    if (q.type === 'cloud') {
      const w = parseInt(q.words, 10);
      out.words = Number.isFinite(w) ? Math.min(Math.max(w, 1), 3) : 3;
      if (q.phrases === true) out.phrases = true;
    }
    const ml = parseInt(q.maxlen, 10);
    if (Number.isFinite(ml) && q.type !== 'single' && q.type !== 'multiple' && q.type !== 'scale') out.maxlen = Math.min(Math.max(ml, 10), 280);
    if (q.moderate === true && (q.type === 'cloud' || q.type === 'text')) out.moderate = true;
    const hint = clean(q.hint, 200);
    if (hint) out.hint = hint;
    const secs = parseInt(q.secs, 10);
    if (Number.isFinite(secs)) out.secs = Math.min(Math.max(secs, 0), 600);
    if (q.auto === false) out.auto = false;
    return out;
  });
}

// Returns the cleaned answer, or null when it does not fit the question.
export function validateAnswer(q, a) {
  switch (q.type) {
    case 'single':
      return typeof a === 'string' && q.options.some((o) => o.id === a) ? a : null;
    case 'multiple': {
      if (!Array.isArray(a)) return null;
      const u = [...new Set(a)];
      if (u.length < 1 || u.length > q.max) return null;
      return u.every((x) => typeof x === 'string' && q.options.some((o) => o.id === x)) ? u : null;
    }
    case 'scale': {
      const n = Number(a);
      return Number.isInteger(n) && n >= 1 && n <= 7 ? n : null;
    }
    case 'cloud': {
      if (!Array.isArray(a)) return null;
      const words = [];
      for (const w of a.slice(0, 6)) {
        const v = clean(w, q.maxlen || 40).toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
        if (v && !words.includes(v)) words.push(v);
      }
      return words.length ? words.slice(0, q.words || 3) : null;
    }
    case 'text':
    case 'qa':
    case 'wall': {
      const s = clean(a, q.maxlen || 280);
      return s || null;
    }
    default:
      return null;
  }
}

// ---------- storage ----------

const K = {
  config: 'config',
  state: 'state',
  vote: (m, q, v) => `votes/${m}/${q}/${v}`,
  votes: (m, q) => `votes/${m}/${q}/`,
  votesMode: (m) => `votes/${m}/`,
  final: (m, q) => `final/${m}/${q}`,
  finalMode: (m) => `final/${m}/`,
  hidden: (m, q) => `hidden/${m}/${q}`,
  hiddenMode: (m) => `hidden/${m}/`,
  qa: (m, q, t) => `qa/${m}/${q}/${t}`,
  qas: (m, q) => `qa/${m}/${q}/`,
  qaMode: (m) => `qa/${m}/`
};
const who = (voter) => createHash('sha1').update('qa:' + voter).digest('hex').slice(0, 12);
const getJSON = (store, key) => store.get(key, { type: 'json', consistency: 'strong' });

async function loadConfig(store, { seed = false } = {}) {
  let cfg = await getJSON(store, K.config);
  if (!cfg || !Array.isArray(cfg.questions)) {
    const dq = ev().defaults || DEFAULT_QUESTIONS;
    cfg = { questions: dq, seeded: false, v: 3 };
    if (seed) {
      cfg = { questions: dq, seeded: true, v: 3 };
      await store.setJSON(K.config, cfg);
    }
  } else if (!(cfg.v >= 3)) {
    cfg = migrate(cfg);
    if (seed) await store.setJSON(K.config, cfg);
  }
  return cfg;
}
async function loadState(store) {
  const s = await getJSON(store, K.state);
  return { ...DEFAULT_STATE, ...(s || {}) };
}
async function saveState(store, state) {
  state.rev = (state.rev || 0) + 1;
  await store.setJSON(K.state, state);
  return state;
}
async function keysUnder(store, prefix) {
  const res = await store.list({ prefix });
  return (res.blobs || []).map((b) => b.key);
}
async function keysEtags(store, prefix) {
  const res = await store.list({ prefix });
  return (res.blobs || []).map((b) => ({ k: b.key, e: b.etag || '' }));
}
// number of answers or questions for one poll question
async function countFor(store, mode, q) {
  return (await keysUnder(store, isFeed(q) ? K.qas(mode, q.id) : K.votes(mode, q.id))).length;
}
async function loadQa(store, mode, qid, keys) {
  const prefix = K.qas(mode, qid);
  const list = (keys || (await keysUnder(store, prefix))).filter((k) => typeof k === 'string' && k.startsWith(prefix) && k.length < prefix.length + 40);
  const rows = await inChunks(list, 40, async (k) => {
    const v = await getJSON(store, k);
    return v ? { k, a: v.a, t: v.t || 0, h: v.h ? 1 : 0, d: v.d ? 1 : 0 } : null;
  });
  return rows.filter(Boolean);
}
async function inChunks(items, size, fn) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  return out;
}
async function loadVotes(store, mode, qid) {
  const prefix = K.votes(mode, qid);
  const keys = await keysUnder(store, prefix);
  const rows = await inChunks(keys, 40, async (k) => {
    const v = await getJSON(store, k);
    return v ? { voter: k.slice(prefix.length), a: v.a, t: v.t || 0 } : null;
  });
  return rows.filter(Boolean);
}
async function loadHidden(store, mode, qid) {
  const h = await getJSON(store, K.hidden(mode, qid));
  return new Set(Array.isArray(h) ? h : []);
}
async function clearPrefix(store, prefix) {
  const keys = await keysUnder(store, prefix);
  await inChunks(keys, 40, (k) => store.delete(k));
  return keys.length;
}

// ---------- results ----------

export const STOP = new Set(['a', 'an', 'the', 'it', 'its', 'of', 'to', 'and', 'or', 'is', 'are', 'am', 'was', 'be', 'in', 'on', 'at', 'for', 'with', 'as', 'by', 'i', 'me', 'my', 'we', 'you', 'your', 'this', 'that', 'so', 'too', 'very', 'just', 'but']);
// one person counts a word once, however often they type it
function wordsOf(entries, phrases = false) {
  const out = new Set();
  const stop = ev().stop || STOP;
  if (phrases) {
    for (const e of entries) { const w = String(e).toLowerCase().trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''); if (w) out.add(w); }
    return out;
  }
  for (const e of entries) {
    for (const raw of String(e).toLowerCase().split(/\s+/)) {
      const w = raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      if (w.length > 1 && !stop.has(w)) out.add(w);
    }
  }
  if (!out.size) for (const e of entries) { const w = String(e).toLowerCase().trim(); if (w) out.add(w); }
  return out;
}
// A moderated question shows an answer only after the facilitator approved it (token 'ok:' + token). Otherwise an answer shows unless it was hidden.
const hid = (q, hidden, tok) => (q.moderate ? !hidden.has('ok:' + tok) : hidden.has(tok));
function aggregate(q, votes, hidden = new Set(), { admin = false } = {}) {
  const n = votes.length;
  if (q.type === 'single' || q.type === 'multiple') {
    const counts = Object.fromEntries(q.options.map((o) => [o.id, 0]));
    for (const v of votes) for (const id of [].concat(v.a)) if (id in counts) counts[id]++;
    return {
      type: q.type, n,
      options: q.options.map((o) => ({ id: o.id, label: o.label, count: counts[o.id], pct: n ? Math.round((100 * counts[o.id]) / n) : 0 }))
    };
  }
  if (q.type === 'scale') {
    const dist = [0, 0, 0, 0, 0, 0, 0];
    let sum = 0;
    for (const v of votes) { dist[v.a - 1]++; sum += v.a; }
    return { type: 'scale', n, avg: n ? Math.round((sum / n) * 100) / 100 : 0, dist, low: q.low || '', high: q.high || '' };
  }
  if (q.type === 'cloud') {
    // every answer is split into single words, so "it sure" and "not sure" both count for "sure"
    const m = new Map();
    for (const v of votes) for (const w of wordsOf(v.a, q.phrases === true)) m.set(w, (m.get(w) || 0) + 1);
    let words = [...m].map(([w, c]) => ({ w, c, hidden: hid(q, hidden, 'w:' + w) }));
    if (!admin) words = words.filter((x) => !x.hidden);
    words.sort((a, b) => b.c - a.c || a.w.localeCompare(b.w));
    return { type: 'cloud', n, words: words.slice(0, 80).map((x) => (admin ? x : { w: x.w, c: x.c })) };
  }
  let items = [...votes].sort((a, b) => b.t - a.t).map((v) => ({ id: short(v.voter), text: v.a, hidden: hid(q, hidden, 'v:' + short(v.voter)) }));
  if (!admin) items = items.filter((x) => !x.hidden).map((x) => ({ text: x.text }));
  return { type: 'text', n, items: items.slice(0, 200) };
}

async function freezeResults(store, mode, q) {
  const [votes, hidden] = await Promise.all([loadVotes(store, mode, q.id), loadHidden(store, mode, q.id)]);
  const res = { qid: q.id, at: Date.now(), result: aggregate(q, votes, hidden) };
  await store.setJSON(K.final(mode, q.id), res);
  return res;
}

// Closes an open question by itself once its time (plus a short grace period for late taps) has run out.
// It runs lazily on every request, so no clock is needed on the server.
async function tick(store, cfg, state) {
  if (state.phase !== 'open' || !state.endsAt || !state.qid) return state;
  const q = cfg.questions.find((x) => x.id === state.qid);
  if (!q || !autoOf(q) || Date.now() < state.endsAt + GRACE_MS) return state;
  const fresh = await loadState(store);
  if (fresh.phase !== 'open' || fresh.oid !== state.oid || fresh.endsAt !== state.endsAt) return fresh;
  if (!isFeed(q)) await freezeResults(store, fresh.mode, q);
  Object.assign(fresh, { phase: 'shown', phones: autoPhonesOn(fresh, q), endsAt: null });
  await saveState(store, fresh);
  return fresh;
}

async function loadBoth(store) {
  const [cfg, st] = await Promise.all([loadConfig(store), loadState(store)]);
  return [cfg, await tick(store, cfg, st)];
}

// ---------- CSV ----------

const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
async function buildCsv(store, mode, cfg) {
  const rows = [['question_no', 'question', 'type', 'answer', 'count']];
  for (let i = 0; i < cfg.questions.length; i++) {
    const q = cfg.questions[i];
    const head = [i + 1, q.text, q.type];
    if (isFeed(q)) {
      const items = (await loadQa(store, mode, q.id)).sort((a, b) => a.t - b.t);
      rows.push([...head, '(responses)', items.length]);
      items.forEach((t) => rows.push([...head, t.a + (t.h ? ' (hidden)' : '') + (t.d ? ' (answered)' : ''), 1]));
      continue;
    }
    const [votes, hidden] = await Promise.all([loadVotes(store, mode, q.id), loadHidden(store, mode, q.id)]);
    const r = aggregate(q, votes, hidden, { admin: true });
    rows.push([...head, '(responses)', r.n]);
    if (r.options) r.options.forEach((o) => rows.push([...head, o.label, o.count]));
    if (r.dist) r.dist.forEach((c, k) => rows.push([...head, String(k + 1), c]));
    if (r.words) r.words.forEach((w) => rows.push([...head, w.w + (w.hidden ? ' (hidden)' : ''), w.c]));
    if (r.type === 'text') r.items.forEach((t) => rows.push([...head, t.text + (t.hidden ? ' (hidden)' : ''), 1]));
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
}

// ---------- public views ----------

function publicState(cfg, state) {
  const q = state.qid ? cfg.questions.find((x) => x.id === state.qid) : null;
  const out = {
    rev: state.rev, phase: q ? state.phase : 'idle', phones: !!state.phones && state.phase === 'shown',
    oid: state.oid || null, ...(ev().meta ? { ended: !!state.ended && !q } : {}), index: q ? cfg.questions.indexOf(q) + 1 : 0, total: cfg.questions.length,
    now: Date.now(), endsAt: q && state.phase === 'open' && state.endsAt ? state.endsAt : null, secs: q ? secsOf(q) : 0
  };
  if (q && (state.phase === 'open' || state.phase === 'shown')) out.question = q;
  return out;
}

// ---------- admin ----------

function checkAdmin(key, env) {
  const real = env.POLL_ADMIN_KEY;
  if (!real) return { status: 503, body: { error: 'admin_disabled', message: 'POLL_ADMIN_KEY is not set in Netlify yet.' } };
  const a = createHash('sha256').update(String(key || '')).digest();
  const b = createHash('sha256').update(String(real)).digest();
  return timingSafeEqual(a, b) ? null : { status: 401, body: { error: 'wrong_key', message: 'That passphrase is not right.' } };
}

async function overview(store, seed) {
  const cfg = await loadConfig(store, { seed });
  const state = await tick(store, cfg, await loadState(store));
  const counts = {};
  await Promise.all(cfg.questions.map(async (q) => { counts[q.id] = await countFor(store, state.mode, q); }));
  return { config: { questions: cfg.questions }, state, counts, now: Date.now(), event: ev().meta || null };
}

// Live Q&A moderation. Used by the presenter page and by the optional moderator page.
function qaTarget(cfg, state, qid) {
  const qs = cfg.questions.filter(isFeed);
  return qs.find((x) => x.id === qid) || qs.find((x) => x.id === state.qid) || qs.find((x) => x.type === 'qa') || qs[0] || null;
}
async function qaAction(store, cfg, state, b) {
  const q = qaTarget(cfg, state, b.qid);
  if (!q) throw bad('There is no Q&A question yet. Add one in the Questions tab.', 409);
  const mode = state.mode;
  const prefix = K.qas(mode, q.id);
  const okKey = (k) => typeof k === 'string' && k.startsWith(prefix) && k.length < prefix.length + 40;
  switch (b.action) {
    case 'qa_keys':
      return { qid: q.id, type: q.type, mode, phase: state.qid === q.id ? state.phase : 'idle', cur: state.qaCur || null, keys: await keysEtags(store, prefix) };
    case 'qa_get':
      return { items: await loadQa(store, mode, q.id, Array.isArray(b.keys) ? b.keys.slice(0, 120) : []) };
    case 'qa_hide':
    case 'qa_done': {
      if (!okKey(b.k)) throw bad('Unknown question.');
      const v = await getJSON(store, b.k);
      if (!v) throw bad('Unknown question.', 404);
      const flag = b.action === 'qa_hide' ? 'h' : 'd';
      if (b.on === false) delete v[flag]; else v[flag] = 1;
      await store.setJSON(b.k, v);
      if (flag === 'h' && v.h && state.qaCur === b.k) { state.qaCur = null; await saveState(store, state); }
      return { ok: true };
    }
    default: { // qa_current
      if (b.k && !okKey(b.k)) throw bad('Unknown question.');
      const prev = state.qaCur;
      if (prev && prev !== (b.k || null) && okKey(prev)) {
        const pv = await getJSON(store, prev);
        if (pv) { pv.d = 1; await store.setJSON(prev, pv); }
      }
      state.qaCur = b.k || null;
      await saveState(store, state);
      return { ok: true };
    }
  }
}

export async function purgeResponses(store) {
  let removed = 0;
  for (const m of MODES) {
    removed += (await clearPrefix(store, K.votesMode(m))) + (await clearPrefix(store, K.finalMode(m))) + (await clearPrefix(store, K.hiddenMode(m))) + (await clearPrefix(store, K.qaMode(m)));
  }
  const state = await loadState(store);
  Object.assign(state, { phase: state.qid ? 'ready' : 'idle', phones: false, oid: null, qaCur: null, endsAt: null });
  await saveState(store, state);
  return { removed };
}

async function adminAction(store, b) {
  const act = b && b.action;
  const cfg = await loadConfig(store, { seed: true });
  const state = await tick(store, cfg, await loadState(store));
  const mode = state.mode;
  const qOf = (id) => cfg.questions.find((x) => x.id === id);
  const need = () => { const q = state.qid && qOf(state.qid); if (!q) throw bad('Choose a question first.', 409); return q; };

  switch (act) {
    case 'overview': return overview(store, true);
    case 'count': {
      const q = qOf(b.qid || state.qid);
      return { n: q ? await countFor(store, mode, q) : 0, rev: state.rev, phase: state.phase, now: Date.now() };
    }
    case 'save': {
      const questions = sanitizeQuestions(b.questions);
      await store.setJSON(K.config, { questions, seeded: true, v: 3 });
      if (state.qid && !questions.some((x) => x.id === state.qid)) {
        Object.assign(state, { qid: null, phase: 'idle', phones: false, oid: null, qaCur: null });
      }
      await saveState(store, state);
      return overview(store, false);
    }
    case 'restore': {
      await store.setJSON(K.config, { questions: ev().defaults || DEFAULT_QUESTIONS, seeded: true, v: 3 });
      Object.assign(state, { qid: null, phase: 'idle', phones: false, oid: null });
      await saveState(store, state);
      return overview(store, false);
    }
    case 'mode': {
      if (!MODES.includes(b.mode)) throw bad('Unknown mode.');
      Object.assign(state, { mode: b.mode, phase: state.qid ? 'ready' : 'idle', phones: false, oid: null });
      await saveState(store, state);
      return overview(store, false);
    }
    case 'select': {
      const q = qOf(b.qid);
      if (!q) throw bad('Unknown question.');
      Object.assign(state, { qid: q.id, phase: 'ready', phones: false, oid: null , ...clr() });
      await saveState(store, state);
      return overview(store, false);
    }
    case 'next': {
      const i = state.qid ? cfg.questions.findIndex((x) => x.id === state.qid) : -1;
      const q = cfg.questions[i + 1];
      if (!q) throw bad('That was the last question.', 409);
      Object.assign(state, { qid: q.id, phase: 'ready', phones: false, oid: null , ...clr() });
      await saveState(store, state);
      return overview(store, false);
    }
    case 'autophones': {
      state.autoPhones = b.on !== false;
      await saveState(store, state);
      return overview(store, false);
    }
    case 'nextopen': {
      const i = state.qid ? cfg.questions.findIndex((x) => x.id === state.qid) : -1;
      const q = cfg.questions[i + 1];
      if (!q) throw bad('That was the last question.', 409);
      await store.delete(K.final(mode, q.id));
      Object.assign(state, { qid: q.id, phase: 'open', phones: false, oid: rid('p'), endsAt: deadline(q) , ...clr() });
      await saveState(store, state);
      return overview(store, false);
    }
    case 'end': {
      Object.assign(state, { qid: null, phase: 'idle', phones: false, oid: null, qaCur: null, endsAt: null, ended: true });
      await saveState(store, state);
      return overview(store, false);
    }
    case 'idle': {
      Object.assign(state, { qid: null, phase: 'idle', phones: false, oid: null, ...clr() });
      await saveState(store, state);
      return overview(store, false);
    }
    case 'open': {
      const q = need();
      if (state.phase === 'open') return overview(store, false);
      const keep = state.phase === 'shown' && state.oid;
      await store.delete(K.final(mode, q.id));
      Object.assign(state, { phase: 'open', phones: false, oid: keep ? state.oid : rid('p'), endsAt: deadline(q) });
      await saveState(store, state);
      return overview(store, false);
    }
    case 'show': {
      const q = need();
      if (state.phase !== 'open' && state.phase !== 'shown') throw bad('Open the poll first.', 409);
      if (!isFeed(q)) await freezeResults(store, mode, q);
      // results go to the phones at once, except for open text (that stays on the main screen unless published by hand)
      Object.assign(state, { phase: 'shown', phones: autoPhonesOn(state, q), endsAt: null });
      await saveState(store, state);
      return overview(store, false);
    }
    case 'extend': {
      need();
      if (state.phase !== 'open') throw bad('The poll is not open.', 409);
      const add = Math.min(Math.max(parseInt(b.secs, 10) || 15, 5), 300) * 1000;
      const base = state.endsAt && state.endsAt > Date.now() ? state.endsAt : Date.now();
      state.endsAt = base + add;
      await saveState(store, state);
      return overview(store, false);
    }
    case 'publish':
    case 'unpublish': {
      need();
      if (state.phase !== 'shown') throw bad('Show the results first.', 409);
      state.phones = act === 'publish';
      await saveState(store, state);
      return overview(store, false);
    }
    case 'peek': {
      const q = qOf(b.qid || state.qid);
      if (!q) throw bad('Unknown question.');
      if (isFeed(q)) return { qid: q.id, result: { type: q.type, n: await countFor(store, mode, q) } };
      const [votes, hidden] = await Promise.all([loadVotes(store, mode, q.id), loadHidden(store, mode, q.id)]);
      return { qid: q.id, result: aggregate(q, votes, hidden, { admin: true }) };
    }
    case 'hide': {
      const q = qOf(b.qid);
      if (!q || isFeed(q)) throw bad('Unknown question.');
      const tok = (q.type === 'cloud' ? 'w:' : 'v:') + clean(b.token, q.maxlen || 40).toLowerCase().slice(0, q.maxlen || 40);
      const token = q.type === 'cloud' ? tok : 'v:' + idOf(b.token, 8);
      const set = await loadHidden(store, mode, q.id);
      const key = q.moderate ? 'ok:' + token : token;
      if ((b.hidden === false) === !!q.moderate) set.add(key); else set.delete(key);
      await store.setJSON(K.hidden(mode, q.id), [...set]);
      if (state.qid === q.id && state.phase === 'shown') await freezeResults(store, mode, q);
      return { ok: true };
    }
    case 'approve_all': {
      // moderated question: approve every answer received so far (for a facilitator working alone)
      const q = qOf(b.qid || state.qid);
      if (!q || !q.moderate) throw bad('This question is not moderated.', 409);
      const [votes, set] = await Promise.all([loadVotes(store, mode, q.id), loadHidden(store, mode, q.id)]);
      for (const v of votes) {
        if (q.type === 'cloud') for (const w of wordsOf(v.a, q.phrases === true)) set.add('ok:w:' + w);
        else set.add('ok:v:' + short(v.voter));
      }
      await store.setJSON(K.hidden(mode, q.id), [...set]);
      if (state.qid === q.id && state.phase === 'shown') await freezeResults(store, mode, q);
      return { ok: true };
    }
    case 'reset': {
      if (b.scope === 'all') {
        const n = (await clearPrefix(store, K.votesMode(mode))) + (await clearPrefix(store, K.finalMode(mode))) + (await clearPrefix(store, K.hiddenMode(mode))) + (await clearPrefix(store, K.qaMode(mode)));
        if (state.qid) Object.assign(state, { phase: 'ready', phones: false, oid: null });
        state.qaCur = null;
        await saveState(store, state);
        return { ...(await overview(store, false)), removed: n };
      }
      const q = qOf(b.qid);
      if (!q) throw bad('Unknown question.');
      const n = (await clearPrefix(store, K.votes(mode, q.id))) + (await clearPrefix(store, K.final(mode, q.id))) + (await clearPrefix(store, K.hidden(mode, q.id))) + (await clearPrefix(store, K.qas(mode, q.id)));
      if (state.qid === q.id) { Object.assign(state, { phase: 'ready', phones: false, oid: null, qaCur: null }); await saveState(store, state); }
      return { ...(await overview(store, false)), removed: n };
    }
    case 'wipe': {
      // every response of this event in both modes. Questions and settings stay. Needs the typed word DELETE.
      if (b.confirm !== 'DELETE') throw bad('Type DELETE to confirm.', 409);
      return { ...(await purgeResponses(store)), ...(await overview(store, false)) };
    }
    case 'qa_keys':
    case 'qa_get':
    case 'qa_hide':
    case 'qa_done':
    case 'qa_current':
      return qaAction(store, cfg, state, b);
    case 'export': {
      const stamp = new Date().toISOString().slice(0, 10);
      return { csv: await buildCsv(store, mode, cfg), filename: `${ev().file || 'poll'}-${mode}-${stamp}.csv` };
    }
    default:
      throw bad('Unknown action.');
  }
}

// ---------- request handler ----------

export function handle(req, store, env = {}, options = {}) {
  return als.run(options, () => handleInner(req, store, env));
}

async function handleInner(req, store, env) {
  const { method, route, query = {}, body } = req;
  try {
    if (route === 'state' && method === 'GET') {
      const [cfg, state] = await loadBoth(store);
      return { status: 200, body: publicState(cfg, state) };
    }

    if (route === 'screen' && method === 'GET') {
      const [cfg, state] = await loadBoth(store);
      const out = publicState(cfg, state);
      const q = state.qid && cfg.questions.find((x) => x.id === state.qid);
      if (q) out.question = q;
      if (isFeed(q)) {
        if (state.phase === 'open' || state.phase === 'shown') {
          out.cur = state.qaCur || null;
          out.keys = await keysEtags(store, K.qas(state.mode, q.id));
          out.n = out.keys.length;
        }
        return { status: 200, body: out };
      }
      if (q && (state.phase === 'open' || state.phase === 'ready')) out.n = (await keysUnder(store, K.votes(state.mode, q.id))).length;
      if (q && state.phase === 'shown') {
        const f = await getJSON(store, K.final(state.mode, q.id));
        if (f) { out.result = f.result; out.n = f.result.n; }
      }
      return { status: 200, body: out };
    }

    if (route === 'results' && method === 'GET') {
      const [cfg, state] = await loadBoth(store);
      const q = state.qid && cfg.questions.find((x) => x.id === state.qid);
      const allowed = q && state.phase === 'shown' && (query.scope === 'screen' || (query.scope === 'phones' && state.phones));
      if (!allowed) return { status: 404, body: { error: 'not_available' } };
      const f = await getJSON(store, K.final(state.mode, q.id));
      if (!f) return { status: 404, body: { error: 'not_available' } };
      return { status: 200, body: { qid: q.id, question: q, result: f.result } };
    }

    if (route === 'vote' && method === 'POST') {
      const b = body || {};
      if (!VOTER_RE.test(String(b.voter || ''))) throw bad('Invalid voter.');
      const [cfg, state] = await loadBoth(store);
      const q = state.qid && cfg.questions.find((x) => x.id === state.qid);
      if (!q || state.phase !== 'open' || b.qid !== q.id) return { status: 409, body: { error: 'closed' } };
      const a = validateAnswer(q, b.answer);
      if (a === null) throw bad('That answer does not fit the question.');
      if (isFeed(q)) {
        const base = who(b.voter);
        const key = K.qa(state.mode, q.id, base + '~' + Date.now().toString(36) + randomBytes(2).toString('hex'));
        await store.setJSON(key, ev().moderate ? { a, t: Date.now(), h: 1 } : { a, t: Date.now() });
        // limit per person: the first three keys (in sorted order) stay, a later one is taken back
        const mine = (await keysUnder(store, K.qa(state.mode, q.id, base + '~'))).sort();
        const at = mine.indexOf(key);
        if (at >= perPerson(q)) { await store.delete(key); return { status: 409, body: { error: 'limit', left: 0 } }; }
        return { status: 200, body: { ok: true, left: perPerson(q) - Math.min(mine.length, perPerson(q)) } };
      }
      await store.setJSON(K.vote(state.mode, q.id, b.voter), { a, t: Date.now() });
      return { status: 200, body: { ok: true } };
    }

    // public read of the live Q&A list: only the questions that are visible on the main screen
    if (route === 'qa' && method === 'POST') {
      const [cfg, state] = await loadBoth(store);
      const q = state.qid && cfg.questions.find((x) => x.id === state.qid);
      if (!isFeed(q) || (state.phase !== 'open' && state.phase !== 'shown')) return { status: 404, body: { error: 'not_available' } };
      const keys = Array.isArray((body || {}).keys) ? body.keys.slice(0, 120) : [];
      const rows = await loadQa(store, state.mode, q.id, keys);
      return { status: 200, body: { items: rows.map((r) => (r.h ? { k: r.k, h: 1 } : { k: r.k, a: r.a, t: r.t, d: r.d })) } };
    }

    // moderator page (someone from HR): same passphrase as the presenter, or POLL_MOD_KEY when it is set
    if (route === 'mod' && method === 'POST') {
      const b = body || {};
      const modOk = env.POLL_MOD_KEY && !checkAdmin(req.adminKey, { POLL_ADMIN_KEY: env.POLL_MOD_KEY });
      const denied = modOk ? null : checkAdmin(req.adminKey, env);
      if (denied) {
        if (denied.status === 401) await new Promise((r) => setTimeout(r, 400));
        return denied;
      }
      if (b.action === 'verify') return { status: 200, body: { ok: true } };
      if (!['qa_keys', 'qa_get', 'qa_hide', 'qa_done', 'qa_current'].includes(b.action)) throw bad('Unknown action.');
      const [cfg, state] = await loadBoth(store);
      return { status: 200, body: await qaAction(store, cfg, state, b) };
    }

    if (route === 'admin' && method === 'POST') {
      const denied = checkAdmin(req.adminKey, env);
      if (denied) {
        if (denied.status === 401) await new Promise((r) => setTimeout(r, 400));
        return denied;
      }
      if (body && body.action === 'verify') return { status: 200, body: { ok: true } };
      return { status: 200, body: await adminAction(store, body) };
    }

    return { status: 404, body: { error: 'not_found' } };
  } catch (e) {
    if (e && e.status) return { status: e.status, body: { error: 'bad_request', message: e.message } };
    console.error('poll error', e);
    return { status: 500, body: { error: 'server', message: 'Something went wrong on the server.' } };
  }
}
