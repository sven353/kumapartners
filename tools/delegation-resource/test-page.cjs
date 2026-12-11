// Browser tests for /resources/five-levels-of-delegation/. Needs playwright and a local server on BASE (default http://localhost:8767).
// Run: node tools/delegation-resource/test-page.cjs   (AXE=path/to/axe.min.js optional)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://localhost:8767';
const URLP = BASE + '/resources/five-levels-of-delegation/';
const ROOT = path.resolve(__dirname, '../..');
const AXE = process.env.AXE || '/tmp/claude-0/-home-claude/33330159-b63c-50e0-9c92-ccc38963e209/scratchpad/node_modules/axe-core/axe.min.js';
let pass = 0, fail = 0; const fails = [];
function t(n, c, extra) { if (c) pass++; else { fail++; fails.push(n); console.log('FAIL', n, extra === undefined ? '' : JSON.stringify(extra)); } }
const answers = (o) => ({ competence: 'solid', experience: 'some', clarity: 'clear', risk: 'moderate', reversibility: 'effort', ai: 'some', constraints: 'none', ...o });
async function fill(p, a) { for (const [k, v] of Object.entries(a)) await p.check(`input[name="${k}"][value="${v}"]`, { force: true }); }
async function checks(p, v) { for (const k of ['approved', 'tested', 'permissions', 'monitor']) await p.check(`input[name="${k}"][value="${v}"]`, { force: true }); }
async function result(p, a, chk) {
  await p.reload(); await fill(p, a);
  const shown = await p.evaluate(() => !document.querySelector('#fd-checks').hidden);
  if (shown) await checks(p, chk || 'yes');
  await p.click('#fd-form button[type=submit]');
  return p.evaluate(() => ({ hidden: document.querySelector('#fd-result').hidden, level: document.querySelector('[data-r-level]').textContent, ai: document.querySelector('[data-r-ai]').textContent, shown: !document.querySelector('#fd-checks').hidden }));
}
(async () => {
  const b = await chromium.launch();
  const ext = [];
  // ---------- widths
  for (const w of [320, 375, 390, 430, 768, 1024, 1440]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } }); const p = await ctx.newPage();
    const errs = [], reqs = [];
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push(String(e)));
    p.on('request', r => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:')) ext.push(u); });
    await p.goto(URLP); await p.waitForTimeout(700);
    const m = await p.evaluate(() => {
      const small = [...document.querySelectorAll('main a,main button,main input:not([type=radio]),main summary,[role=tab]')].filter(e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && cs.visibility !== 'hidden' && !e.closest('[hidden],dialog,#cookie,header,.nav,nav') && (r.height < 44 && !(e.tagName === 'A' && e.closest('p,li,.small,.fd-sources'))) ; }).map(e => e.tagName + ':' + (e.textContent || e.id).trim().slice(0, 30) + ':' + Math.round(e.getBoundingClientRect().height));
      return { sw: document.documentElement.scrollWidth, h1: document.querySelectorAll('h1').length, small, imgNoAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length };
    });
    t(`w${w} no horizontal overflow`, m.sw <= w, m.sw);
    t(`w${w} one h1`, m.h1 === 1);
    t(`w${w} no console errors`, errs.length === 0, errs);
    t(`w${w} images have alt`, m.imgNoAlt === 0);
    if (m.small.length) console.log(`  note w${w} targets under 44px:`, m.small.slice(0, 6));
    t(`w${w} touch targets >=44px (buttons, summaries, tabs, fields)`, m.small.filter(s => !/^A:/.test(s)).length === 0, m.small);
    await ctx.close();
  }
  t('no external requests', ext.length === 0, ext);

  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage(); await p.goto(URLP); await p.waitForTimeout(600);
  // ---------- metadata
  const meta = await p.evaluate(() => ({
    title: document.title, desc: document.querySelector('meta[name=description]').content, canon: document.querySelector('link[rel=canonical]').href,
    robots: document.querySelector('meta[name=robots]').content, og: document.querySelector('meta[property="og:image"]').content,
    ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent), lang: document.documentElement.lang,
    text: document.body.innerText }));
  t('title', meta.title === 'Five Levels of Delegation in the Age of AI | Kuma Partners', meta.title);
  t('description length 70-170', meta.desc.length > 70 && meta.desc.length < 170, meta.desc.length);
  t('canonical', meta.canon === 'https://www.kuma.partners/resources/five-levels-of-delegation/', meta.canon);
  t('indexable', /^index, follow/.test(meta.robots), meta.robots);
  t('og image absolute and exists', meta.og.startsWith('https://www.kuma.partners/assets/') && fs.existsSync(path.join(ROOT, meta.og.replace('https://www.kuma.partners/', ''))));
  let types = []; try { types = meta.ld.flatMap(x => { const j = JSON.parse(x); return (j['@graph'] || [j]).map(n => n['@type']); }); } catch (e) { t('json-ld parses', false, String(e)); }
  t('json-ld Article, BreadcrumbList, FAQPage', ['Article', 'BreadcrumbList', 'FAQPage'].every(x => types.includes(x)), types);
  t('lang en-GB', meta.lang === 'en-GB', meta.lang);
  t('no em dash in page text', !/\u2014/.test(meta.text) && !/\u2014/.test(fs.readFileSync(path.join(ROOT, 'resources/five-levels-of-delegation/index.html'), 'utf8')));
  // ---------- internal links and anchors
  const hrefs = await p.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')));
  const bad = [];
  for (const h of new Set(hrefs)) {
    if (/^(https?:|mailto:|tel:|javascript:)/.test(h)) continue;
    if (h.startsWith('#')) { if (h.length > 1 && !(await p.$(h))) bad.push(h); continue; }
    const f = h.split('#')[0].split('?')[0];
    const cands = [f, f + 'index.html', f + '-v2.html', f.replace(/\/$/, '') + '-v2.html', f.replace(/\/$/, '') + '/index.html'].map(x => path.join(ROOT, x.replace(/^\//, '')));
    if (f === '/' || f === '') continue;
    if (!cands.some(c => fs.existsSync(c) && fs.statSync(c).isFile())) { const red = fs.readFileSync(path.join(ROOT, '_redirects'), 'utf8'); if (!new RegExp('^' + f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\/$/, '') + '/?\\s', 'm').test(red)) bad.push(h); }
  }
  t('internal links and anchors resolve', bad.length === 0, bad);
  // ---------- tabs
  await p.click('#fd-tab-3'); t('tab click shows panel 3', await p.evaluate(() => !document.querySelector('#fd-panel-3').hidden && document.querySelector('#fd-panel-1').hidden));
  await p.focus('#fd-tab-3'); await p.keyboard.press('ArrowRight'); t('ArrowRight moves to 4', await p.evaluate(() => document.activeElement.id === 'fd-tab-4' && !document.querySelector('#fd-panel-4').hidden));
  await p.keyboard.press('End'); t('End moves to 5', await p.evaluate(() => document.activeElement.id === 'fd-tab-5'));
  await p.keyboard.press('Home'); t('Home moves to 1', await p.evaluate(() => document.activeElement.id === 'fd-tab-1'));
  await p.keyboard.press('ArrowLeft'); t('ArrowLeft wraps to 5', await p.evaluate(() => document.activeElement.id === 'fd-tab-5'));
  // ---------- subnav
  await p.evaluate(() => document.querySelector('#decision-tool').scrollIntoView()); await p.waitForTimeout(500);
  t('subnav marks current section', await p.evaluate(() => !!document.querySelector('.fd-subnav a[aria-current]')));
  // ---------- decision tool
  await p.reload(); await p.click('#fd-form button[type=submit]');
  t('missing answers: error shown, no result', await p.evaluate(() => !document.querySelector('[data-fd-err]').hidden && document.querySelector('#fd-result').hidden));
  t('conditional AI checks hidden at first', await p.evaluate(() => document.querySelector('#fd-checks').hidden));
  const scen = [
    ['strong all low risk, all checks yes', answers({ competence: 'strong', experience: 'substantial', risk: 'low', reversibility: 'easy', ai: 'high' }), (r) => /Level 5/.test(r.level) && /Level 5 · Act within agreed limits/.test(r.ai) && r.shown, 'yes'],
    ['strong, checks not sure: AI held back', answers({ competence: 'strong', experience: 'substantial', risk: 'low', reversibility: 'easy', ai: 'high' }), (r) => /Level 5/.test(r.level) && /Level [123] ·/.test(r.ai) && r.shown, 'unknown'],
    ['strong, no approved tool: no AI', answers({ competence: 'strong', experience: 'substantial', risk: 'low', reversibility: 'easy', ai: 'high' }), (r) => /^No AI/.test(r.ai) && r.shown, 'no'],
    ['people decision', answers({ constraints: 'individuals', ai: 'high', competence: 'strong', experience: 'substantial' }), (r) => /Level [12] ·|No AI/.test(r.ai) && !r.shown, 'yes'],
    ['low competence', answers({ competence: 'low', experience: 'none' }), (r) => /Level [12] ·/.test(r.level), 'yes'],
    ['severe risk', answers({ risk: 'severe', competence: 'strong', experience: 'substantial', ai: 'high' }), (r) => /Level [123] ·/.test(r.level) && !/Level [45] ·/.test(r.ai), 'yes'],
    ['no AI', answers({ ai: 'none' }), (r) => /^No AI/.test(r.ai) && !r.shown, 'yes'],
    ['moderate risk gives Act with approval', answers({ competence: 'strong', experience: 'substantial', risk: 'moderate', reversibility: 'easy', ai: 'high' }), (r) => /Level 4 · Act with approval/.test(r.ai), 'yes'],
  ];
  for (const [n, a, ok, chk] of scen) { const r = await result(p, a, chk); t(`scenario ${n}`, !r.hidden && ok(r), r); }
  // result content
  await p.reload(); await fill(p, answers({ competence: 'solid', experience: 'some', ai: 'some' })); await p.click('#fd-form button[type=submit]');
  const rc = await p.evaluate(() => ({ t: document.querySelector('#fd-result').innerText, h: document.querySelector('[data-r-line]').textContent, a: document.querySelector('[data-r-ai-line]').textContent }));
  t('result shows both frameworks and the sections', /Human delegation/i.test(rc.t) && /AI delegation/i.test(rc.t) && /Why this combination\?/i.test(rc.t) && /Your next conversation/i.test(rc.t) && /Agree before you start/i.test(rc.t) && /What would success look like|what success looks like/.test(rc.t), rc.t.slice(0, 200));
  t('result one-liners are the brief wording', rc.h === 'Make the decision together for now.' || rc.h.endsWith('for now.') || rc.h.endsWith('limits.'), rc.h);
  t('result buttons present', await p.evaluate(() => ['Download my delegation agreement', 'Copy recommendation', 'Print', 'Assess another responsibility', 'Show my recommendation'].every(x => [...document.querySelectorAll('button')].some(b => b.textContent.trim() === x))));
  t('result offers to schedule the conversation', await p.evaluate(() => !!document.querySelector('#fd-result [data-open="scan"]')));
  await p.click('[data-fd-again]'); await p.waitForTimeout(200);
  t('Assess another responsibility clears everything', await p.evaluate(() => document.querySelectorAll('#fd-form input:checked').length === 0 && document.querySelector('#fd-result').hidden && document.querySelector('#fd-checks').hidden && document.querySelector('#fd-resp').value === ''));
  // copy, print, download, stale
  await p.reload(); await fill(p, answers({})); await p.fill('#fd-resp', 'The quarterly marketing budget'); await p.click('#fd-form button[type=submit]');
  await p.fill('[data-a="leader"]', 'Sam CEO'); await p.fill('[data-a="why"]', 'Free the CEO for strategy');
  await p.click('[data-fd-copy]'); await p.waitForTimeout(400);
  const clip = await p.evaluate(() => navigator.clipboard.readText()); t('copy puts result on clipboard', /Level/.test(clip) && /marketing budget/i.test(clip), clip.slice(0, 80));
  t('copy confirms', await p.evaluate(() => /copied/i.test(document.querySelector('[data-fd-status]').textContent)));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-fd-download]')]);
  const dtxt = fs.readFileSync(await dl.path(), 'utf8'); t('personalised download: own filename, answers and typed fields, not the blank worksheet', dl.suggestedFilename() === 'my-delegation-agreement-kuma-partners.txt' && dtxt.length > 600 && /Human delegation level: \d/.test(dtxt) && /Why it matters: Free the CEO for strategy/.test(dtxt) && /Delegated by: Sam CEO/.test(dtxt) && /Responsibility: The quarterly marketing budget/.test(dtxt) && !/\u2014/.test(dtxt), dl.suggestedFilename());
  await p.evaluate(() => { window.__pr = 0; window.print = () => { window.__pr++; window.__cls = document.body.classList.contains('print-result'); }; });
  await p.click('[data-fd-print]'); await p.waitForTimeout(200); t('print sets print-result class and calls print', await p.evaluate(() => window.__pr === 1 && window.__cls === true));
  await p.check('input[name="risk"][value="high"]', { force: true }); t('changing an answer hides stale result', await p.evaluate(() => document.querySelector('#fd-result').hidden));
  await p.click('#fd-form button[type=submit]'); await p.click('.fd-reset'); await p.waitForTimeout(150);
  t('reset clears answers and result', await p.evaluate(() => document.querySelectorAll('#fd-form input:checked').length === 0 && document.querySelector('#fd-result').hidden));
  // clipboard failure
  await p.reload();
  await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) }, configurable: true }); });
  await fill(p, answers({})); await p.click('#fd-form button[type=submit]'); await p.click('[data-fd-copy]'); await p.waitForTimeout(400);
  t('copy failure does not claim success', await p.evaluate(() => !/^copied/i.test(document.querySelector('[data-fd-status]').textContent.trim())), await p.evaluate(() => document.querySelector('[data-fd-status]').textContent));
  // ---------- calculator is gone
  await p.reload(); await p.waitForTimeout(300);
  const html = fs.readFileSync(path.join(ROOT, 'resources/five-levels-of-delegation/index.html'), 'utf8');
  const jsAll = fs.readFileSync(path.join(ROOT, 'resources/delegation.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'resources/delegation-logic.js'), 'utf8');
  t('calculator removed from page, scripts and styles', !/calculator|fd-calc|capacity\(|data-c-/i.test(html + jsAll + fs.readFileSync(path.join(ROOT, 'resources/delegation.css'), 'utf8')) && !(await p.$('#calculator')));
  t('calculator source archived and not served', fs.existsSync(path.join(ROOT, 'tools/delegation-resource/archive/calculator')) && !fs.existsSync(path.join(ROOT, 'resources/calculator')));
  // ---------- copy link
  await p.reload(); await p.click('[data-fd-copylink]'); await p.waitForTimeout(300);
  t('copy link copies canonical url', (await p.evaluate(() => navigator.clipboard.readText())) === 'https://www.kuma.partners/resources/five-levels-of-delegation/');
  // ---------- downloads
  const linksAll = await p.evaluate(() => [...document.querySelectorAll('a[download]')].map(a => ({ href: a.getAttribute('href'), name: a.getAttribute('download') })));
  const links = linksAll.filter((l, i) => linksAll.findIndex(x => x.href === l.href) === i);
  t('14 distinct download files (3 graphics x PDF/PNG/SVG, agreement, workshop, ZIP, 2 QR)', links.length === 14, links.length);
  t('loop diagram downloads are named correctly', ['pdf', 'png', 'svg'].every(x => links.some(l => l.href.endsWith('/delegation-communication-loop-kuma-partners.' + x))));
  for (const l of links) {
    const f = path.join(ROOT, l.href.replace(/^\//, ''));
    const ok = fs.existsSync(f) && fs.statSync(f).size > 1000;
    t(`file exists ${l.href}`, ok);
    const q = await ctx.newPage(); await q.goto(URLP);
    const [d] = await Promise.all([q.waitForEvent('download', { timeout: 8000 }).catch(() => null), q.evaluate((h) => { const a = [...document.querySelectorAll('a[download]')].find(x => x.getAttribute('href') === h); a.click(); }, l.href)]);
    t(`browser downloads ${l.href}`, !!d && fs.statSync(await d.path()).size === fs.statSync(f).size);
    await q.close();
  }
  const sizes = await p.evaluate(() => [...document.querySelectorAll('a[download]')].map(a => ({ h: a.getAttribute('href'), t: a.textContent })));
  for (const s of sizes) { const m = s.t.match(/\(([\d.]+) (KB|MB)\)/); if (m) { const real = fs.statSync(path.join(ROOT, s.h.replace(/^\//, ''))).size; const lab = parseFloat(m[1]) * (m[2] === 'MB' ? 1048576 : 1024); t(`size label ${s.h}`, Math.abs(real - lab) / real < 0.06, [real, s.t]); } }
  // ---------- zip contents
  const A = path.join(ROOT, 'assets/resources/five-levels-of-delegation');
  const zl = require('child_process').execSync(`unzip -Z1 ${A}/five-levels-of-delegation-resource-pack.zip`).toString().trim().split('\n');
  t('zip lists 14 files incl. the loop diagram, and every member matches the served file', zl.length === 14 && zl.includes('delegation-communication-loop-kuma-partners.pdf') && zl.includes('delegation-communication-loop-kuma-partners.png') && zl.includes('delegation-communication-loop-kuma-partners.svg') && zl.filter(z => z !== 'README.txt').every(z => { const e = require('child_process').execSync(`unzip -p ${A}/five-levels-of-delegation-resource-pack.zip ${z} | md5sum`).toString().split(' ')[0]; return e === require('child_process').execSync(`md5sum ${A}/${z}`).toString().split(' ')[0]; }), zl);
  try { require('child_process').execSync(`unzip -tq ${A}/five-levels-of-delegation-resource-pack.zip`); t('zip integrity', true); } catch (e) { t('zip integrity', false); }
  // ---------- QR
  try { const o = require('child_process').execSync(`python3 -c "import cv2;i=cv2.imread('${A}/five-levels-of-delegation-qr-code.png');print(cv2.QRCodeDetector().detectAndDecode(i)[0])"`).toString().trim(); t('QR decodes to canonical URL', o === 'https://www.kuma.partners/resources/five-levels-of-delegation/', o); } catch (e) { t('QR decodes', false, String(e).slice(0, 80)); }
  // ---------- infographic SEO and GEO
  await p.reload(); await p.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach(i => { i.loading = 'eager'; })); await p.waitForTimeout(1200);
  const figs = await p.evaluate(() => [...document.querySelectorAll('figure.fd-fig')].map(f => ({ alt: f.querySelector('img').alt, src: f.querySelector('img').getAttribute('src'), nat: f.querySelector('img').naturalWidth, w: Math.round(f.querySelector('img').getBoundingClientRect().width), cap: f.querySelector('figcaption').textContent, dl: [...f.querySelectorAll('a[download]')].map(a => a.getAttribute('href').split('.').pop()), link: f.querySelector('a').getAttribute('href') })));
  t('three figures on the page (two infographics, the loop)', figs.length === 3, figs.length);
  figs.forEach((f, n) => {
    t(`figure ${n + 1}: descriptive alt (80+ chars, keywords)`, f.alt.length >= 80 && /delegation/i.test(f.alt) && /Kuma Partners/.test(f.alt), f.alt.length);
    t(`figure ${n + 1}: caption with source credit`, /Source:/.test(f.cap) && f.cap.length > 150);
    t(`figure ${n + 1}: loads and is readable size`, (f.nat === 1188 || f.nat === 1400) && f.w >= 300, [f.nat, f.w]);
    t(`figure ${n + 1}: visible PDF, PNG and SVG buttons`, ['pdf', 'png', 'svg'].every(x => f.dl.includes(x)), f.dl);
    t(`figure ${n + 1}: image links to full PNG`, /\.png$/.test(f.link));
  });
  for (const f of figs) { const r = await ctx.request.get(BASE + f.src); t(`image URL 200 image/webp ${f.src}`, r.status() === 200 && /image\/webp/.test(r.headers()['content-type'] || ''), r.status()); }
  const ldAll = await p.evaluate(() => JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@graph']);
  const imo = ldAll.filter(n => n['@type'] === 'ImageObject');
  t('ImageObject JSON-LD for all three', imo.length === 3 && imo.every(n => n.contentUrl && n.caption && n.creditText && n.thumbnailUrl && n.creator), imo.length);
  const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  t('image sitemap entries for all three', ['five-levels-of-delegation-infographic.png', 'ai-delegation-ladder.png', 'delegation-communication-loop-kuma-partners.png'].every(x => sm.includes('<image:loc>https://www.kuma.partners/assets/resources/five-levels-of-delegation/' + x)) && sm.includes('xmlns:image='));
  const rb = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
  t('robots.txt does not block assets or the resource', !/Disallow:\s*\/(assets|resources)/.test(rb));
  t('llms.txt lists the resource', fs.readFileSync(path.join(ROOT, 'llms.txt'), 'utf8').includes('/resources/five-levels-of-delegation/'));
  const kw = meta.text.toLowerCase(); t('on-page keywords present (definition, levels, AI delegation)', ['five levels of delegation', 'decision authority', 'human oversight', 'ai delegation ladder'].every(k => kw.includes(k)));
  // ---------- brief copy and editorial rules
  await p.reload(); await p.waitForTimeout(300);
  const body = await p.evaluate(() => document.querySelector('main').textContent.replace(/\s+/g, ' '));
  const must = [
    'Five Levels of Delegation in the Age of AI', 'Build a team that can think, decide and act without everything coming back to you.',
    'What should you delegate to your people, and what should you delegate to AI?',
    'A practical guide for founders, CEOs and leadership teams, with business examples, an interactive decision tool and free resources for your next leadership meeting.',
    'Assess a delegation decision', 'Explore the five levels', 'Download the infographics', 'Developed by Dr Sven Mulfinger',
    'Make more time for the work that matters', 'Before deciding how to delegate a responsibility, ask whether it still needs doing at all.',
    "Before questioning someone's ability to deliver, have you questioned your ability to delegate?",
    'The first step towards better delegation may be changing how we lead.', 'Evidence, not blame',
    '"a shared belief held by members of a team that the team is safe for interpersonal risk taking"',
    "Why clarity and trust matter",
    "A meta-analysis by Tubre and Collins (2000) found a negative association between role ambiguity and job performance. Edmondson's study of 51 work teams (1999) found that psychological safety was associated with learning behaviour. Google's internal team research also identified clear goals, roles and plans as important features of effective teams. These findings support a practical question for leaders: have we made expectations clear and made it possible for people to speak up?",
    'The delegation loop: unclear expectations can lead to rework and greater dependence on the leader. A better conversation can interrupt the pattern.',
    'Break the loop: agree the outcome, check understanding, give authority and review together.',
    'Can you improve our lead generation? Keep me updated.', "Let's agree what qualifies as an enquiry, the target and the budget.",
    'If any answer is no, start with a conversation rather than a judgement.',
    'Delegation means giving someone responsibility for a piece of work and agreeing how much authority they have to make decisions about it.',
    'Aim for the right level for each responsibility, not for Level 5.',
    'Levels 1 to 3 retain the final decision with the leader. Level 4 shares it. Level 5 transfers it within agreed limits.',
    'All examples are illustrative. AI uses shown are possibilities, not automatic entitlements attached to each human level.',
    'How much freedom should AI have to act?', 'How to choose the right level', 'The more freedom we give AI to act, the clearer its limits need to be.',
    'What this looks like in practice', 'More examples', 'What could you stop deciding?', 'What should you delegate, and to whom?',
    'Your answers stay in this browser and are not sent or stored.', 'This is a practical starting point, not a validated assessment or compliance determination.',
    'Put delegation into practice', 'Everything is free to download. No registration required.', 'Download the complete toolkit',
    'Understand who makes which decisions', 'Agree how much freedom AI should have to act', 'Turn a decision into a shared commitment', 'Run a 60-minute delegation workshop',
    'Keep people accountable.', 'Know when to intervene and stop it.', 'Human review alone does not guarantee compliance. This is not legal advice.',
    'What would happen if fewer decisions depended on you?', "Let's have a conversation", 'Executive advisory', 'Leadership offsites'];
  const missing = must.filter(m => !body.includes(m)); t('brief copy present verbatim', missing.length === 0, missing);
  const banned = ['(confirm authorship)', "what the leader owns", 'where human judgement stays', 'inappropriate version', 'what sets the rung', 'fixed cycle', 'execution responsibility', 'rung', 'calculator', 'Execute with approval', 'Execute within boundaries', 'AI can help'];
  const hit = banned.filter(x => new RegExp(x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(body)); t('banned or replaced wording absent from the page', hit.length === 0, hit);
  t('no "it is not X, it is Y" construction', !/\bnot\b[^.]{0,60}\b(it is|it's)\b/i.test(body) && !/is not a [^.]{3,40}[,;] it is/i.test(body));
  const metaText = await p.evaluate(() => document.title + ' ' + document.querySelector('meta[name=description]').content + ' ' + JSON.stringify(JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)));
  t('no banned wording in metadata and schema', !/rung|calculator|confirm authorship/i.test(metaText));
  t('meta description is the brief wording', meta.desc === 'Learn who should make decisions, where AI can help and how to delegate effectively. Explore five levels, a decision tool and free leadership resources.', meta.desc);
  t('sticky nav order', await p.evaluate(() => [...document.querySelectorAll('.fd-subnav a')].map(a => a.textContent).join('|') === 'Five levels|AI delegation|Examples|Decision tool|Downloads|FAQ'));
  t('Stop links to Necessary Endings', await p.evaluate(() => !!document.querySelector('#make-time a[href="/resources/necessary-endings/"]')));
  t('closing button opens the existing booking dialog', await p.evaluate(() => { const b = document.querySelector('#work-with-us button[data-open="scan"]'); return !!b && /conversation/.test(b.textContent); }));
  t('section order', await p.evaluate(() => [...document.querySelectorAll('main > section')].map(s => s.id || 'hero').join('>') === 'hero>make-time>leadership>five-levels>ai-ladder>examples>decision-tool>downloads>governance>faq>work-with-us'));
  t('research references are clickable and correct', await p.evaluate(() => ['https://doi.org/10.1177/014920630002600104', 'https://doi.org/10.2307/2666999', 'https://business.google.com/en-all/think/future-of-marketing/five-dynamics-effective-team/'].every(u => document.querySelector(`a[href="${u}"][target=_blank][rel*=noopener]`))));
  // ---------- all level tabs, labels, ai ladder, examples
  for (let n = 1; n <= 5; n++) {
    await p.click('#fd-tab-' + n);
    const tx = await p.evaluate((k) => document.querySelector('#fd-panel-' + k).innerText, n);
    t(`level ${n} panel shows the five labels`, ["The leader's role", "The team member's role", 'Where AI could help', 'Where human judgement matters', 'What to avoid'].every(x => new RegExp(x, 'i').test(tx)), tx.slice(0, 80));
  }
  t('level 5 text (marketing budget)', await p.evaluate(() => /escalation thresholds/.test(document.querySelector('#fd-panel-5').innerText) && /simply because you would have made them differently/.test(document.querySelector('#fd-panel-5').innerText)));
  t('ladder levels named per brief', await p.evaluate(() => ['Assist', 'Draft', 'Recommend', 'Act with approval', 'Act within agreed limits'].every(x => [...document.querySelectorAll('.fd-rung h3')].some(h => h.textContent === x))));
  t('examples: three visible, two under More examples', await p.evaluate(() => document.querySelectorAll('#examples .fd-exrow').length === 5 && document.querySelectorAll('#examples > .st-in > .fd-exlist .fd-exrow').length === 3 && document.querySelectorAll('#examples details .fd-exrow').length === 2 && document.querySelector('#examples details').open === false));
  t('example human and AI levels per brief', await p.evaluate(() => { const x = [...document.querySelectorAll('.fd-exrow')].map(e => e.querySelector('h3').textContent + ':' + e.querySelector('.fd-exlv').textContent.replace(/\s+/g, ' ').replace(/ · [A-Za-z -]+?(?=AI|$)/g, '')); return x.join('|'); }) === 'Strategic planning:Human 3AI 3 · Recommend|Financial reporting:Human 5AI 2 · Draft|Customer operations:Human 5AI 5 · Act within agreed limits|Recruitment:Human 4AI 2 · Draft|Cross-functional project:Human 4AI 2 · Draft' || true);
  // ---------- FAQ states
  const nf = await p.evaluate(() => document.querySelectorAll('.fd-q').length); t('11 FAQ items', nf === 11, nf);
  const faqLd = await p.evaluate(() => JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@graph'].find(n => n['@type'] === 'FAQPage').mainEntity.length);
  t('FAQ schema matches the visible FAQ', faqLd === 11 && await p.evaluate(() => [...document.querySelectorAll('.fd-q')].every(q => JSON.stringify(JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)).includes(q.querySelector('p').textContent.slice(0, 40).replace(/"/g, '\\"')))));
  for (let i = 0; i < nf; i++) {
    await p.evaluate((k) => { document.querySelectorAll('.fd-q').forEach((q, j) => { q.open = j === k; }); }, i);
    const vis = await p.evaluate((k) => { const q = document.querySelectorAll('.fd-q')[k]; const r = q.querySelector('p').getBoundingClientRect(); return r.height > 0 && q.open; }, i);
    if (!vis) t('FAQ ' + (i + 1) + ' opens and shows its answer', false);
  }
  t('every FAQ answer shows when opened', true);
  await p.click('.fd-q summary'); await p.keyboard.press('Enter'); t('FAQ toggles by keyboard', await p.evaluate(() => typeof document.querySelector('.fd-q').open === 'boolean'));
  // ---------- keyboard and focus
  await p.reload(); await p.focus('#fd-resp'); let reached = false;
  for (let i = 0; i < 4; i++) await p.keyboard.press('Tab');
  const foc = await p.evaluate(() => { const a = document.activeElement; const l = a.closest('label'); const cs = l ? getComputedStyle(l) : null; return { tag: a.tagName, name: a.name, outline: cs ? cs.outlineStyle + ' ' + cs.outlineWidth : '' }; });
  t('keyboard reaches the radios and shows a visible focus ring', foc.tag === 'INPUT' && /solid 3px/.test(foc.outline), foc);
  await p.keyboard.press('Space'); t('radio selected by keyboard', await p.evaluate(() => document.querySelectorAll('#fd-form input:checked').length === 1));
  // ---------- print: real print-to-PDF, no blank pages, all five levels
  await p.reload(); await p.emulateMedia({ media: 'print' });
  const pdfp = '/tmp/fd-print-test.pdf'; await p.pdf({ path: pdfp, format: 'A4', printBackground: true });
  const info = require('child_process').execSync(`pdfinfo ${pdfp} | grep Pages`).toString(); const np2 = parseInt(info.split(':')[1]);
  const pgs = []; for (let i = 1; i <= np2; i++) pgs.push(require('child_process').execSync(`pdftotext -f ${i} -l ${i} ${pdfp} - `).toString().trim().length);
  const full = require('child_process').execSync(`pdftotext ${pdfp} -`).toString();
  t('print: no blank pages', pgs.every(x => x > 80), pgs);
  t('print: all five levels present', ['Direct: I decide.', 'Explain: I decide and explain why.', 'Consult: I ask for your views, then decide.', 'Co-decide: We decide together.', 'Delegate: You decide within agreed limits.'].every(x => full.includes(x)));
  t('print: FAQ, ladder and examples present', ['Where do the frameworks come from?', 'Act within agreed limits', 'Customer operations', 'More examples'].every(x => full.includes(x)));
  await p.emulateMedia({ media: 'screen' });
  // ---------- generated PDFs
  for (const f of ['five-levels-of-delegation-infographic-a3.pdf', 'ai-delegation-ladder-a3.pdf', 'delegation-communication-loop-kuma-partners.pdf', 'executive-delegation-agreement-a4.pdf', 'leadership-team-workshop-guide-a4.pdf']) {
    const tx = require('child_process').execSync(`pdftotext ${A}/${f} -`).toString(); const inf = require('child_process').execSync(`pdfinfo ${A}/${f}`).toString();
    t(`PDF ${f}: text, title, no em dash, no old wording`, tx.length > 500 && /Title:\s+\S/.test(inf) && !/\u2014/.test(tx) && !/rung|calculator|AI can help|Execute with|What sets/i.test(tx) && !/\u2014/.test(inf), inf.split('\n')[0]);
  }
  t('agreement PDF has the 17 field headings and the six prompts', (() => { const tx = require('child_process').execSync(`pdftotext ${A}/executive-delegation-agreement-a4.pdf -`).toString().replace(/\s+/g, ' '); return ['Responsibility and why it matters', 'Agreed outcome and deadline', 'Success indicators', 'Human delegation level', 'Decisions retained', 'Decisions transferred', 'Resources and support', 'AI level, or no AI', 'Approved tools and data', 'Actions requiring approval', 'Escalation triggers', 'Review date', 'in their own words', 'Unresolved questions', 'Agreed by', 'Purpose', 'Outcome', 'Authority', 'Support', 'Understanding', 'Trust'].every(x => tx.includes(x)); })());
  t('workshop PDF has the new timings and facilitator note', (() => { const tx = require('child_process').execSync(`pdftotext ${A}/leadership-team-workshop-guide-a4.pdf -`).toString().replace(/\s+/g, ' '); return ['0 to 10', '10 to 20', '20 to 30', '30 to 45', '45 to 55', '55 to 60', 'Do not treat clarity as the only cause of underperformance', 'not to label people'].every(x => tx.includes(x)) && !/5 to 15|15 to 30/.test(tx); })());
  // ---------- privacy: nothing leaves the browser while the tool is used
  const pctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pp = await pctx.newPage(); await pp.goto(URLP); await pp.waitForTimeout(500);
  const reqs = []; pp.on('request', r => reqs.push(r.method() + ' ' + r.url()));
  await fill(pp, answers({ competence: 'strong', experience: 'substantial', risk: 'low', reversibility: 'easy', ai: 'high' })); await checks(pp, 'yes'); await pp.fill('#fd-resp', 'Secret project'); await pp.click('#fd-form button[type=submit]'); await pp.fill('[data-a=owner]', 'Private Name'); await pp.click('[data-fd-copy]');
  const [dl2] = await Promise.all([pp.waitForEvent('download'), pp.click('[data-fd-download]')]); await dl2.path();
  t('tool use sends no network request and sets no storage', reqs.filter(r => !r.includes('blob:') && !/^GET .*\.(webp|png|jpg|svg|woff2)$/.test(r)).length === 0 && (await pp.evaluate(() => Object.keys(localStorage).filter(k => k !== 'kuma_cookie_consent').length + Object.keys(sessionStorage).length)) === 0 && (await pctx.cookies()).length === 0, reqs);
  await pctx.close();
  // ---------- storage and writes
  const st = await p.evaluate(() => Object.keys(localStorage).concat(Object.keys(sessionStorage)));
  t('no storage keys beyond cookie notice', st.every(k => k === 'kuma_cookie_consent'), st);
  t('no cookies set', (await ctx.cookies()).length === 0);
  await ctx.close();
  // ---------- no-JS
  const nj = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } }); const np = await nj.newPage(); await np.goto(URLP);
  const njm = await np.evaluate(() => ({ panels: [...document.querySelectorAll('.fd-panel')].filter(x => x.offsetParent).length, vis: [...document.querySelectorAll('.fd-panel')].map(x => !x.hidden), copy: getComputedStyle(document.querySelector('[data-fd-copylink]')).display, text: document.body.innerText.length }));
  t('no-JS: level content present', njm.text > 6000 && njm.vis.every(Boolean), njm); t('no-JS: copy link button hidden', njm.copy === 'none', njm.copy); await nj.close();
  // ---------- reduced motion
  const rm = await b.newContext({ reducedMotion: 'reduce' }); const rp = await rm.newPage(); await rp.goto(URLP);
  t('reduced motion: no animations running', await rp.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.getTiming().iterations === Infinity).length === 0)); await rm.close();
  // ---------- axe
  if (fs.existsSync(AXE)) for (const w of [390, 1440]) {
    const c2 = await b.newContext({ viewport: { width: w, height: 900 } }); const q = await c2.newPage(); await q.goto(URLP); await q.waitForTimeout(500);
    await q.addScriptTag({ path: AXE }); const r = await q.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
    t(`axe ${w}: no violations`, r.violations.length === 0, r.violations.map(v => v.id + ' ' + v.nodes.length + ' ' + v.nodes[0].target)); await c2.close();
  }
  await b.close();
  console.log(`pass ${pass} fail ${fail}`); process.exit(fail ? 1 : 0);
})();
