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
async function result(p, a) {
  await p.reload(); await fill(p, a); await p.click('#fd-form button[type=submit]');
  return p.evaluate(() => ({ hidden: document.querySelector('#fd-result').hidden, level: document.querySelector('[data-r-level]').textContent, ai: document.querySelector('[data-r-ai]').textContent }));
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
  await p.evaluate(() => document.querySelector('#calculator').scrollIntoView()); await p.waitForTimeout(500);
  t('subnav marks current section', await p.evaluate(() => !!document.querySelector('.fd-subnav a[aria-current]')));
  // ---------- decision tool
  await p.reload(); await p.click('#fd-form button[type=submit]');
  t('missing answers: error shown, no result', await p.evaluate(() => !document.querySelector('[data-fd-err]').hidden && document.querySelector('#fd-result').hidden));
  const unsafe = [];
  const scen = [
    ['strong all low risk', answers({ competence: 'strong', experience: 'substantial', risk: 'low', reversibility: 'easy', ai: 'high' }), (r) => /Level 5/.test(r.level)],
    ['people decision', answers({ constraints: 'individuals', ai: 'high', competence: 'strong', experience: 'substantial' }), (r) => /rung [12]|rung 3|No AI/.test(r.ai) && !/rung [45]/.test(r.ai)],
    ['low competence', answers({ competence: 'low', experience: 'none' }), (r) => /Level [12]/.test(r.level)],
    ['severe risk', answers({ risk: 'severe', competence: 'strong', experience: 'substantial', ai: 'high' }), (r) => /Level [123]/.test(r.level) && !/rung 5/.test(r.ai)],
    ['no AI', answers({ ai: 'none' }), (r) => /No AI use/.test(r.ai)],
    ['hard to reverse high AI', answers({ reversibility: 'hard', ai: 'high', competence: 'strong', experience: 'substantial', clarity: 'clear', risk: 'low' }), (r) => !/rung 5/.test(r.ai)],
  ];
  for (const [n, a, ok] of scen) { const r = await result(p, a); t(`scenario ${n}`, !r.hidden && ok(r), r); }
  // copy, print, download, stale
  await p.reload(); await fill(p, answers({})); await p.fill('#fd-resp', 'The quarterly marketing budget'); await p.click('#fd-form button[type=submit]');
  await p.click('[data-fd-copy]'); await p.waitForTimeout(400);
  const clip = await p.evaluate(() => navigator.clipboard.readText()); t('copy puts result on clipboard', /Level/.test(clip) && /marketing budget/i.test(clip), clip.slice(0, 80));
  t('copy confirms', await p.evaluate(() => /copied/i.test(document.querySelector('[data-fd-status]').textContent)));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-fd-download]')]);
  const dtxt = fs.readFileSync(await dl.path(), 'utf8'); t('agreement download has content', dtxt.length > 400 && /Level/.test(dtxt) && !/\u2014/.test(dtxt), dl.suggestedFilename());
  await p.evaluate(() => { window.__pr = 0; window.print = () => { window.__pr++; window.__cls = document.body.classList.contains('print-result'); }; });
  await p.click('[data-fd-print]'); await p.waitForTimeout(200); t('print sets print-result class and calls print', await p.evaluate(() => window.__pr === 1 && window.__cls === true));
  await p.check('input[name="risk"][value="high"]', { force: true }); t('changing an answer hides stale result', await p.evaluate(() => document.querySelector('#fd-result').hidden));
  await p.click('#fd-form button[type=submit]'); await p.click('.fd-reset'); await p.waitForTimeout(100);
  t('reset clears answers and result', await p.evaluate(() => document.querySelectorAll('#fd-form input:checked').length === 0 && document.querySelector('#fd-result').hidden));
  // clipboard failure
  await p.reload();
  await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) }, configurable: true }); });
  await fill(p, answers({})); await p.click('#fd-form button[type=submit]'); await p.click('[data-fd-copy]'); await p.waitForTimeout(400);
  t('copy failure does not claim success', await p.evaluate(() => !/^copied/i.test(document.querySelector('[data-fd-status]').textContent.trim())), await p.evaluate(() => document.querySelector('[data-fd-status]').textContent));
  // ---------- calculator
  await p.reload(); await p.waitForTimeout(300);
  const cv = () => p.evaluate(() => ['hours', 'days', 'gross', 'transfer', 'net'].map(k => document.querySelector(`[data-c-${k}]`).textContent));
  let c = await cv(); t('calculator defaults', /276/.test(c[0]) && /34[.,]5/.test(c[1]) && /41[,.\u202f ]?400/.test(c[2]) && /16[,.\u202f ]?560/.test(c[3]) && /17[,.\u202f ]?840/.test(c[4]), c);
  await p.fill('#c-w', '60'); await p.waitForTimeout(100); t('weeks above 52 rejected', await p.evaluate(() => !document.querySelector('[data-c-err]').hidden));
  await p.fill('#c-w', '46'); await p.fill('#c-r', '-5'); await p.waitForTimeout(100); t('negative rejected', await p.evaluate(() => !document.querySelector('[data-c-err]').hidden));
  await p.fill('#c-r', '150'); await p.fill('#c-s', '0'); await p.waitForTimeout(100); c = await cv(); t('zero share gives zero hours', /^0/.test(c[0]), c);
  // ---------- copy link
  await p.reload(); await p.click('[data-fd-copylink]'); await p.waitForTimeout(300);
  t('copy link copies canonical url', (await p.evaluate(() => navigator.clipboard.readText())) === 'https://www.kuma.partners/resources/five-levels-of-delegation/');
  // ---------- downloads
  const links = await p.evaluate(() => [...document.querySelectorAll('a[download]')].map(a => ({ href: a.getAttribute('href'), name: a.getAttribute('download') })));
  t('download links found (11)', links.length === 11, links.length);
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
  t('zip lists 11 files', zl.length === 11, zl);
  try { require('child_process').execSync(`unzip -tq ${A}/five-levels-of-delegation-resource-pack.zip`); t('zip integrity', true); } catch (e) { t('zip integrity', false); }
  // ---------- QR
  try { const o = require('child_process').execSync(`python3 -c "import cv2;i=cv2.imread('${A}/five-levels-of-delegation-qr-code.png');print(cv2.QRCodeDetector().detectAndDecode(i)[0])"`).toString().trim(); t('QR decodes to canonical URL', o === 'https://www.kuma.partners/resources/five-levels-of-delegation/', o); } catch (e) { t('QR decodes', false, String(e).slice(0, 80)); }
  // ---------- infographic SEO and GEO
  await p.reload(); await p.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach(i => { i.loading = 'eager'; })); await p.waitForTimeout(1200);
  const figs = await p.evaluate(() => [...document.querySelectorAll('figure.fd-fig')].map(f => ({ alt: f.querySelector('img').alt, src: f.querySelector('img').getAttribute('src'), nat: f.querySelector('img').naturalWidth, w: Math.round(f.querySelector('img').getBoundingClientRect().width), cap: f.querySelector('figcaption').textContent, dl: [...f.querySelectorAll('a[download]')].map(a => a.getAttribute('href').split('.').pop()), link: f.querySelector('a').getAttribute('href') })));
  t('two infographic figures on the page', figs.length === 2, figs.length);
  figs.forEach((f, n) => {
    t(`figure ${n + 1}: descriptive alt (80+ chars, keywords)`, f.alt.length >= 80 && /delegation/i.test(f.alt) && /Kuma Partners/.test(f.alt), f.alt.length);
    t(`figure ${n + 1}: caption with source credit`, /Source:/.test(f.cap) && f.cap.length > 150);
    t(`figure ${n + 1}: loads and is readable size`, f.nat === 1188 && f.w >= 300, [f.nat, f.w]);
    t(`figure ${n + 1}: visible PDF, PNG and SVG buttons`, ['pdf', 'png', 'svg'].every(x => f.dl.includes(x)), f.dl);
    t(`figure ${n + 1}: image links to full PNG`, /\.png$/.test(f.link));
  });
  for (const f of figs) { const r = await ctx.request.get(BASE + f.src); t(`image URL 200 image/webp ${f.src}`, r.status() === 200 && /image\/webp/.test(r.headers()['content-type'] || ''), r.status()); }
  const ldAll = await p.evaluate(() => JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@graph']);
  const imo = ldAll.filter(n => n['@type'] === 'ImageObject');
  t('ImageObject JSON-LD for both infographics', imo.length === 2 && imo.every(n => n.contentUrl && n.caption && n.creditText && n.thumbnailUrl && n.creator), imo.length);
  const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  t('image sitemap entries for both infographics', ['five-levels-of-delegation-infographic.png', 'ai-delegation-ladder.png'].every(x => sm.includes('<image:loc>https://www.kuma.partners/assets/resources/five-levels-of-delegation/' + x)) && sm.includes('xmlns:image='));
  const rb = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
  t('robots.txt does not block assets or the resource', !/Disallow:\s*\/(assets|resources)/.test(rb));
  t('llms.txt lists the resource', fs.readFileSync(path.join(ROOT, 'llms.txt'), 'utf8').includes('/resources/five-levels-of-delegation/'));
  const kw = meta.text.toLowerCase(); t('on-page keywords present (definition, levels, AI delegation)', ['five levels of delegation', 'decision authority', 'human oversight', 'ai delegation ladder'].every(k => kw.includes(k)));
  // ---------- storage and writes
  const st = await p.evaluate(() => Object.keys(localStorage).concat(Object.keys(sessionStorage)));
  t('no storage keys beyond cookie notice', st.every(k => k === 'kuma_cookie_consent'), st);
  t('no cookies set', (await ctx.cookies()).length === 0);
  await ctx.close();
  // ---------- no-JS
  const nj = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } }); const np = await nj.newPage(); await np.goto(URLP);
  const njm = await np.evaluate(() => ({ panels: [...document.querySelectorAll('.fd-panel')].filter(x => x.offsetParent).length, vis: [...document.querySelectorAll('.fd-panel')].map(x => !x.hidden), copy: getComputedStyle(document.querySelector('[data-fd-copylink]')).display, text: document.body.innerText.length }));
  t('no-JS: level content present', njm.text > 8000 && njm.vis.every(Boolean), njm); t('no-JS: copy link button hidden', njm.copy === 'none', njm.copy); await nj.close();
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
