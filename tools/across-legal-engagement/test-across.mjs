// Targeted tests for the Across Legal event and for event isolation. Run: node tools/across-legal-engagement/test-across.mjs
// Uses a fake in-memory store, so it needs no network and touches no real data.
import { handle, purgeResponses } from '../../netlify/functions/lib/poll-core.mjs';
import { OPTIONS, QUESTIONS, PURGE_AFTER } from '../../netlify/functions/lib/across-event.mjs';

function fakeStore() {
  const m = new Map();
  return {
    m,
    async get(k) { return m.has(k) ? JSON.parse(m.get(k)) : null; },
    async setJSON(k, v) { m.set(k, JSON.stringify(v)); },
    async delete(k) { m.delete(k); },
    async list({ prefix }) { return { blobs: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key, etag: 'e' + m.get(key).length })) }; }
  };
}
let pass = 0, fail = 0;
const t = (name, ok, extra) => { if (ok) pass++; else { fail++; console.log('FAIL', name, extra || ''); } };
// the two events share one passphrase on purpose (POLL_ADMIN_KEY); their data must stay separate anyway
const ENV = { POLL_ADMIN_KEY: 'shared-pass', POLL_MOD_KEY: 'mod-pass' };
const AENV = ENV;
const ppi = fakeStore(), across = fakeStore();
const P = (route, body, key, method) => handle({ method: method || (body ? 'POST' : 'GET'), route, query: {}, body, adminKey: key || '' }, ppi, ENV);
const A = (route, body, key, method) => handle({ method: method || (body ? 'POST' : 'GET'), route, query: {}, body, adminKey: key || '' }, across, AENV, OPTIONS);
const AA = (b) => A('admin', b, 'shared-pass');
const PA = (b) => P('admin', b, 'shared-pass');
const V = (n) => 'voter' + String(n).padStart(14, '0');

// seed
const ov = await AA({ action: 'overview' });
t('admin works with its own key', ov.status === 200);
t('seven questions seeded', ov.body.config.questions.length === 7);
t('seeded questions are Spanish', ov.body.config.questions[0].text.startsWith('Si tu energ'));
t('event header data', ov.body.event && ov.body.event.title === 'Across Legal · Jungle Sessions · 17 Dec 2026');
t('starts in rehearsal', ov.body.state.mode === 'rehearsal');
t('timers as briefed', ov.body.config.questions.map((q) => q.secs).join() === '25,40,45,40,40,120,45');
const pov = await PA({ action: 'overview' });
t('ppi keeps its own questions', pov.body.config.questions.length === 10 && pov.body.config.questions[0].text === 'Which kind of AI user are you?');
t('ppi seeds in English with no hints', !pov.body.config.questions.some((q) => q.hint));
t('ppi has no event meta', pov.body.event === null);

// auth
t('wrong passphrase refused', (await A('admin', { action: 'overview' }, 'nope')).status === 401);
t('one passphrase opens both events', (await A('admin', { action: 'overview' }, 'shared-pass')).status === 200 && (await P('admin', { action: 'overview' }, 'shared-pass')).status === 200);
t('no key refused', (await A('admin', { action: 'export' })).status === 401);
t('moderator key only moderates', (await A('mod', { action: 'verify' }, 'mod-pass')).status === 200 && (await A('admin', { action: 'overview' }, 'mod-pass')).status === 401);
for (const act of ['wipe', 'reset', 'export', 'save', 'mode', 'open', 'select', 'show', 'approve_all', 'end', 'hide'])
  t('moderator cannot run ' + act, (await A('admin', { action: act, confirm: 'DELETE', scope: 'all', questions: [] }, 'mod-pass')).status === 401);
t('moderator can only moderate the live list', (await A('mod', { action: 'wipe', confirm: 'DELETE' }, 'mod-pass')).status === 400 && (await A('mod', { action: 'export' }, 'mod-pass')).status === 400);
t('public cannot export or wipe', (await A('admin', { action: 'wipe', confirm: 'DELETE' })).status === 401);
t('unset key disables admin', (await handle({ method: 'POST', route: 'admin', body: { action: 'overview' }, adminKey: 'x' }, fakeStore(), {}, OPTIONS)).status === 503);
t('moderator page never accepts the admin route key when a separate moderator key is set', (await A('mod', { action: 'verify' }, 'nope')).status === 401);

// open Q1 in rehearsal, vote, results
await AA({ action: 'select', qid: 'q1' });
let r = await AA({ action: 'open' });
t('open q1 has deadline', r.body.state.phase === 'open' && r.body.state.endsAt > Date.now());
let st = (await A('state')).body;
t('phone state shows the question', st.phase === 'open' && st.question.id === 'q1' && st.question.options.length === 5);
t('vote accepted', (await A('vote', { qid: 'q1', voter: V(1), answer: 'o2' })).status === 200);
t('repeat vote overwrites, not doubles', (await A('vote', { qid: 'q1', voter: V(1), answer: 'o3' })).status === 200 && (await AA({ action: 'peek' })).body.result.n === 1);
t('invalid option refused', (await A('vote', { qid: 'q1', voter: V(2), answer: 'zzz' })).status === 400);
t('bad voter id refused', (await A('vote', { qid: 'q1', voter: 'x', answer: 'o1' })).status === 400);
t('wrong question refused while open', (await A('vote', { qid: 'q2', voter: V(2), answer: ['x'] })).status === 409);
t('late joiner sees current state', (await A('state')).body.question.id === 'q1');
t('results hidden until shown', (await A('results?x', null, '', 'GET')).status === 404);
await AA({ action: 'vote' }).catch(() => {});
await A('vote', { qid: 'q1', voter: V(3), answer: 'o2' });
r = await AA({ action: 'show' });
t('show freezes and shows on phones', r.body.state.phase === 'shown' && r.body.state.phones === true);
const res = await handle({ method: 'GET', route: 'results', query: { scope: 'phones' }, adminKey: '' }, across, AENV, OPTIONS);
t('phones get aggregated results', res.status === 200 && res.body.result.n === 2);
t('vote refused after show', (await A('vote', { qid: 'q1', voter: V(9), answer: 'o1' })).status === 409);
await AA({ action: 'unpublish' });
t('unpublish hides from phones', (await handle({ method: 'GET', route: 'results', query: { scope: 'phones' }, adminKey: '' }, across, AENV, OPTIONS)).status === 404);

// isolation from ppi
t('ppi untouched: no votes', [...ppi.m.keys()].every((k) => !k.startsWith('votes/')));
t('ppi state not changed by across', (await P('state')).body.phase === 'idle');
const ppiKeysBefore = JSON.stringify([...ppi.m.entries()]);
// cloud Q2
await AA({ action: 'select', qid: 'q2' });
await AA({ action: 'open' });
t('cloud takes one entry', (await A('vote', { qid: 'q2', voter: V(1), answer: ['Energía', 'dos', 'tres'] })).status === 200);
await A('vote', { qid: 'q2', voter: V(2), answer: ['  Energía! '] });
await A('vote', { qid: 'q2', voter: V(3), answer: ['Trabajo en equipo'] });
await A('vote', { qid: 'q2', voter: V(4), answer: ['<img src=x onerror=alert(1)>'] });
const pk = (await AA({ action: 'peek' })).body.result;
t('cloud keeps one entry per person', pk.words.find((w) => w.w === 'energía').c === 2 && !pk.words.some((w) => w.w === 'dos'));
t('cloud keeps whole expressions', pk.words.some((w) => w.w === 'trabajo en equipo'));
t('cloud answers kept as text for the renderer to escape', pk.words.some((w) => w.w.includes('onerror')));
t('cloud caps length at 40', (await A('vote', { qid: 'q2', voter: V(5), answer: ['x'.repeat(100)] })).status === 200 && (await AA({ action: 'peek' })).body.result.words.every((w) => w.w.length <= 40));
// multiple Q4 max 3
await AA({ action: 'select', qid: 'q4' });
await AA({ action: 'open' });
t('multiple accepts three', (await A('vote', { qid: 'q4', voter: V(1), answer: ['o1', 'o2', 'o3'] })).status === 200);
t('multiple refuses four', (await A('vote', { qid: 'q4', voter: V(2), answer: ['o1', 'o2', 'o3', 'o4'] })).status === 400);
await A('vote', { qid: 'q4', voter: V(3), answer: ['o1'] });
const q4 = (await AA({ action: 'peek' })).body.result;
t('multiple counts per option', q4.options[0].count === 2 && q4.n === 2 && q4.options[0].pct === 100);
// Q6 moderated
await AA({ action: 'select', qid: 'q6' });
r = await AA({ action: 'open' });
t('q6 open with 120 s timer', r.body.state.phase === 'open' && Math.round((r.body.state.endsAt - Date.now()) / 1000) >= 118);
t('question accepted', (await A('vote', { qid: 'q6', voter: V(1), answer: '¿Cómo protejo mi energía?' })).status === 200);
t('250 character cap', (await A('vote', { qid: 'q6', voter: V(2), answer: 'a'.repeat(400) })).status === 200);
const longItem = (await AA({ action: 'qa_keys' })).body.keys;
const items = (await AA({ action: 'qa_get', keys: longItem.map((k) => k.k) })).body.items;
t('long answer cut to 250', items.every((i) => i.a.length <= 250) && items.some((i) => i.a.length === 250));
t('new questions start hidden', items.every((i) => i.h === 1));
const pub = await A('qa', { keys: longItem.map((k) => k.k) });
t('public list hides unreviewed questions', pub.body.items.every((i) => i.h === 1 && i.a === undefined));
await AA({ action: 'qa_hide', k: items[0].k, on: false });
const pub2 = await A('qa', { keys: longItem.map((k) => k.k) });
t('approved question becomes visible', pub2.body.items.some((i) => i.a));
const sl = () => new Promise((r) => setTimeout(r, 5));
await sl();
const l2 = (await A('vote', { qid: 'q6', voter: V(1), answer: 'dos' })).status, l3 = (await sl(), await A('vote', { qid: 'q6', voter: V(1), answer: 'tres' })).status, l4 = (await sl(), await A('vote', { qid: 'q6', voter: V(1), answer: 'cuatro' })).status;
t('limit of three per person', l2 === 200 && l3 === 200 && l4 === 409, [l2, l3, l4].join());
r = await AA({ action: 'show' });
t('closing the q&a never pushes it to phones', r.body.state.phase === 'shown' && r.body.state.phones === false);
t('reopen after close', (await AA({ action: 'open' })).body.state.phase === 'open');
t('extend timer', (await AA({ action: 'extend', secs: 30 })).status === 200);
// ppi untouched through all of that
t('ppi store byte-identical after across activity', JSON.stringify([...ppi.m.entries()]) === ppiKeysBefore);

// modes
await AA({ action: 'mode', mode: 'live' });
t('live starts empty', (await AA({ action: 'peek', qid: 'q1' })).body.result.n === 0);
await AA({ action: 'select', qid: 'q1' });
await AA({ action: 'open' });
await A('vote', { qid: 'q1', voter: V(1), answer: 'o5' });
await AA({ action: 'mode', mode: 'rehearsal' });
t('rehearsal answers still there after mode switch', (await AA({ action: 'peek', qid: 'q1' })).body.result.n === 2);
await AA({ action: 'mode', mode: 'live' });
t('live answers kept after switching back', (await AA({ action: 'peek', qid: 'q1' })).body.result.n === 1);

// reset one question affects only across, only the mode
await AA({ action: 'reset', qid: 'q1' });
t('reset one question, live only', (await AA({ action: 'peek', qid: 'q1' })).body.result.n === 0);
await AA({ action: 'mode', mode: 'rehearsal' });
t('rehearsal data survived live reset', (await AA({ action: 'peek', qid: 'q1' })).body.result.n === 2);

// edit questions: reorder, edit, skip
const cfg = (await AA({ action: 'overview' })).body.config.questions;
const edited = [cfg[5], ...cfg.slice(0, 5)].map((q) => (q.id === 'q1' ? { ...q, text: 'Nuevo texto', secs: 33 } : q));
const sv = await AA({ action: 'save', questions: edited });
t('reorder and edit saved', sv.body.config.questions[0].id === 'q6' && sv.body.config.questions.find((q) => q.id === 'q1').secs === 33);
t('hint, limits and phrase mode survive saving', sv.body.config.questions.find((q) => q.id === 'q2').hint.startsWith('Escribe') && sv.body.config.questions.find((q) => q.id === 'q2').phrases === true && sv.body.config.questions.find((q) => q.id === 'q6').maxlen === 250);
t('any question can be selected out of order', (await AA({ action: 'select', qid: 'q5' })).body.state.qid === 'q5');
t('csv export', (await AA({ action: 'export' })).body.filename.startsWith('across-legal-rehearsal-'));
await AA({ action: 'restore' });

// end of session screen
await AA({ action: 'end' });
t('end session shows the thank-you state', (await A('state')).body.ended === true && (await A('state')).body.phase === 'idle');
t('ppi state has no ended flag', !('ended' in (await P('state')).body));
await AA({ action: 'select', qid: 'q1' });
t('selecting a question leaves the end state', (await A('state')).body.ended === false);
// wipe
t('wipe needs the typed word', (await AA({ action: 'wipe', confirm: 'yes' })).status === 409);
const w = await AA({ action: 'wipe', confirm: 'DELETE' });
t('wipe removes responses', w.status === 200 && w.body.removed > 0 && [...across.m.keys()].every((k) => !/^(votes|final|hidden|qa)\//.test(k)));
// moderated cloud and text (optional per question)
await across.setJSON('config', { questions: QUESTIONS.map((q) => (q.id === 'q3' ? { ...q, moderate: true } : q)), seeded: true, v: 3 });
await AA({ action: 'select', qid: 'q3' });
await AA({ action: 'open' });
await A('vote', { qid: 'q3', voter: V(1), answer: ['Reuniones con clientes'] });
await A('vote', { qid: 'q3', voter: V(2), answer: ['Cosa privada'] });
r = await AA({ action: 'show' });
t('moderated cloud never auto-pushed to phones', r.body.state.phones === false);
let pubCloud = await handle({ method: 'GET', route: 'results', query: { scope: 'screen' }, adminKey: '' }, across, AENV, OPTIONS);
t('moderated cloud shows nothing until approved', pubCloud.status === 200 && pubCloud.body.result.words.length === 0);
let adminPeek = await AA({ action: 'peek', qid: 'q3' });
t('facilitator still sees every word', adminPeek.body.result.words.length === 2 && adminPeek.body.result.words.every((w) => w.hidden));
await AA({ action: 'hide', qid: 'q3', token: 'reuniones con clientes', hidden: false });
pubCloud = await handle({ method: 'GET', route: 'results', query: { scope: 'screen' }, adminKey: '' }, across, AENV, OPTIONS);
t('approving one word shows only that word, even after the results are shown', pubCloud.body.result.words.length === 1 && pubCloud.body.result.words[0].w === 'reuniones con clientes');
await AA({ action: 'hide', qid: 'q3', token: 'reuniones con clientes', hidden: true });
t('un-approving removes it again', (await handle({ method: 'GET', route: 'results', query: { scope: 'screen' }, adminKey: '' }, across, AENV, OPTIONS)).body.result.words.length === 0);
await AA({ action: 'approve_all', qid: 'q3' });
t('approve all shows every word', (await handle({ method: 'GET', route: 'results', query: { scope: 'screen' }, adminKey: '' }, across, AENV, OPTIONS)).body.result.words.length === 2);
t('approve all refused on unmoderated question', (await AA({ action: 'approve_all', qid: 'q2' })).status === 409);
await AA({ action: 'select', qid: 'q3' }); await AA({ action: 'open' }); await A('vote', { qid: 'q3', voter: V(8), answer: ['x'.repeat(55)] }); await AA({ action: 'show' }); await AA({ action: 'hide', qid: 'q3', token: 'x'.repeat(55), hidden: false });
t('moderated phrase over 40 characters can be approved', (await handle({ method: 'GET', route: 'results', query: { scope: 'screen' }, adminKey: '' }, across, AENV, OPTIONS)).body.result.words.some((w) => w.w.length === 55));
// question 7: open text, 150 characters, 45 s, moderated, never on phones
await across.setJSON('config', { questions: QUESTIONS, seeded: true, v: 3 });
await AA({ action: 'select', qid: 'q7' });
r = await AA({ action: 'open' });
t('q7 timer 45 s', Math.round((r.body.state.endsAt - Date.now()) / 1000) >= 43 && Math.round((r.body.state.endsAt - Date.now()) / 1000) <= 45);
t('q7 accepts text', (await A('vote', { qid: 'q7', voter: V(1), answer: 'a'.repeat(400) })).status === 200);
t('q7 cut to 150 characters', (await AA({ action: 'peek', qid: 'q7' })).body.result.items[0].text.length === 150);
await A('vote', { qid: 'q7', voter: V(2), answer: 'Dormir mejor' });
r = await AA({ action: 'show' });
t('q7 never auto-pushed to phones', r.body.state.phones === false);
t('q7 shows nothing publicly until approved', (await handle({ method: 'GET', route: 'results', query: { scope: 'screen' }, adminKey: '' }, across, AENV, OPTIONS)).body.result.items.length === 0);
const peekT = (await AA({ action: 'peek', qid: 'q7' })).body.result;
const itemId = peekT.items.find((i) => i.text === 'Dormir mejor').id;
await AA({ action: 'hide', qid: 'q7', token: itemId, hidden: false });
const pubT = (await handle({ method: 'GET', route: 'results', query: { scope: 'screen' }, adminKey: '' }, across, AENV, OPTIONS)).body.result.items;
t('q7 approved answer shows alone', pubT.length === 1 && pubT[0].text === 'Dormir mejor');
t('q7 can be skipped or opened in any order', (await AA({ action: 'select', qid: 'q1' })).status === 200 && (await AA({ action: 'select', qid: 'q7' })).status === 200);
t('csv marks unapproved answers', (await AA({ action: 'export' })).body.csv.includes('(hidden)'));
// wipe
t('wipe keeps the questions', [...across.m.keys()].includes('config'));
t('ppi store still untouched after across wipe', JSON.stringify([...ppi.m.entries()]) === ppiKeysBefore);
// ppi wipe does not reach across
await across.setJSON('votes/live/q1/' + V(7), { a: 'o1', t: 1 });
await handle({ method: 'POST', route: 'admin', body: { action: 'reset', scope: 'all' }, adminKey: 'shared-pass' }, ppi, ENV);
t('ppi reset does not touch across', across.m.has('votes/live/q1/' + V(7)));
// scheduled purge
const n = await purgeResponses(across);
t('purge helper removes both modes', n.removed >= 1 && !across.m.has('votes/live/q1/' + V(7)));
t('purge date is 18 Dec 2026 morning', new Date(PURGE_AFTER).toISOString() === '2026-12-18T09:00:00.000Z');
// concurrent events do not leak options
const [x, y] = await Promise.all([A('admin', { action: 'overview' }, 'shared-pass'), P('admin', { action: 'overview' }, 'shared-pass')]);
t('concurrent calls keep their own options', x.body.event && !y.body.event && x.body.config.questions.length === 7 && y.body.config.questions.length === 10);

// ppi behaviour unchanged: same results as the original core
const orig = await import('/tmp/t/poll-core.orig.mjs').catch(() => null);
if (orig) {
  const s1 = fakeStore(), s2 = fakeStore();
  const run = async (h, s) => {
    const o = [];
    const c = (route, body, key) => h({ method: body ? 'POST' : 'GET', route, query: {}, body, adminKey: key || '' }, s, ENV);
    o.push((await c('admin', { action: 'select', qid: 'q4' }, 'shared-pass')).body.state.qid);
    await c('admin', { action: 'open' }, 'shared-pass');
    o.push((await c('vote', { qid: 'q4', voter: V(1), answer: ['Hola mundo', 'It sure', 'x', 'y'] })).status);
    o.push(JSON.stringify((await c('admin', { action: 'peek' }, 'shared-pass')).body.result));
    o.push((await c('vote', { qid: 'q4', voter: V(2), answer: ['a'.repeat(60)] })).status);
    await c('admin', { action: 'select', qid: 'q6' }, 'shared-pass'); await c('admin', { action: 'open' }, 'shared-pass');
    o.push((await c('vote', { qid: 'q6', voter: V(1), answer: 'z'.repeat(400) })).status);
    await c('vote', { qid: 'q6', voter: V(2), answer: 'otra' });
    const pk6 = (await c('admin', { action: 'peek' }, 'shared-pass')).body.result;
    o.push(JSON.stringify(pk6.items.map((i) => i.text.length)));
    await c('admin', { action: 'hide', qid: 'q6', token: pk6.items[0].id, hidden: true }, 'shared-pass');
    await c('admin', { action: 'show' }, 'shared-pass');
    o.push(JSON.stringify((await c('results?scope=screen')).body));
    await c('admin', { action: 'select', qid: 'q4' }, 'shared-pass'); await c('admin', { action: 'open' }, 'shared-pass');
    await c('vote', { qid: 'q4', voter: V(5), answer: ['Hola', 'mundo'] });
    await c('admin', { action: 'hide', qid: 'q4', token: 'hola', hidden: true }, 'shared-pass');
    await c('admin', { action: 'show' }, 'shared-pass');
    o.push(JSON.stringify((await c('results?scope=screen')).body.result));
    await c('admin', { action: 'select', qid: 'q6' }, 'shared-pass'); await c('admin', { action: 'open' }, 'shared-pass');
    await c('admin', { action: 'select', qid: 'q7' }, 'shared-pass'); await c('admin', { action: 'open' }, 'shared-pass');
    await c('vote', { qid: 'q7', voter: V(1), answer: 'pregunta' });
    const sh = await c('admin', { action: 'show' }, 'shared-pass');
    o.push(sh.body.state.phones);
    const k = (await c('admin', { action: 'qa_keys' }, 'shared-pass')).body.keys;
    o.push(JSON.stringify((await c('qa', { keys: k.map((z) => z.k) })).body.items.map((i) => i.a)));
    return o;
  };
  const a = await run(handle, s1), b = await run(orig.handle, s2);
  t('ppi behaviour identical to the original core', JSON.stringify(a) === JSON.stringify(b), JSON.stringify([a, b]));
}
console.log(`pass ${pass} fail ${fail}`);
process.exit(fail ? 1 : 0);
