// Renders the social share cards in tools/og-images/cards.json at 2400 x 1260 (1200 x 630 at 2x).
// Run from the repo root: node tools/og-images/render.cjs (needs Playwright). It writes PNGs to /tmp/og-out;
// convert each to the JPG named in cards.json at quality 90 with 4:4:4 chroma (see README, Social sharing images).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const root = process.cwd(), T = path.join(root, 'tools/og-images');
const cards = JSON.parse(fs.readFileSync(path.join(T, 'cards.json'), 'utf8'));
const kuma = fs.readFileSync(path.join(root, 'index-v2.html'), 'utf8').match(/<symbol id="logo-kuma" viewBox="0 0 8388 822">([\s\S]*?)<\/symbol>/)[1];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const page = c => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:"Serif";font-style:normal;font-weight:200 900;src:url(file://${T}/source-serif-4-latin-opsz-normal.woff2) format("woff2")}
@font-face{font-family:"Serif";font-style:italic;font-weight:200 900;src:url(file://${T}/source-serif-4-latin-opsz-italic.woff2) format("woff2")}
@font-face{font-family:"Inter";font-weight:100 900;src:url(file://${root}/assets/offsite-v2/fonts/inter-latin.woff2) format("woff2")}
*{margin:0;box-sizing:border-box}
html,body{width:1200px;height:630px;overflow:hidden;background:#0B1523}
.c{position:relative;width:1200px;height:630px;background:radial-gradient(120% 90% at 15% 0%,#12203A 0%,#0B1523 55%,#081019 100%);color:#F8F9FA}
.w{position:absolute;inset:0}
.t{position:absolute;left:80px;top:64px;right:80px}
.logo{display:block;width:330px;height:auto;color:#F8F9FA}
.rlogo{display:block;height:118px;width:auto;margin:-22px 0 -22px -8px}
.k{display:flex;align-items:center;gap:18px;margin-top:54px;font-family:"Inter";font-weight:600;font-size:23px;letter-spacing:.12em;text-transform:uppercase;color:#E39A6E}
.k:before{content:"";width:56px;height:3px;background:#E39A6E;flex:none}
h1{margin-top:30px;font-family:"Serif";font-weight:600;font-size:var(--fs,84px);line-height:1.04;letter-spacing:-.012em;font-optical-sizing:auto}
h1 span,h1 em{display:block;width:max-content;white-space:nowrap}
h1 em{font-style:italic;font-weight:500;color:#8ACFD8}
</style></head><body><div class="c">
<svg class="w" viewBox="0 0 1200 630" preserveAspectRatio="none" aria-hidden="true"><defs>
<linearGradient id="a" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#4C8792"/><stop offset=".45" stop-color="#24525C"/><stop offset="1" stop-color="#0C1E25"/></linearGradient>
<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F6470"/><stop offset="1" stop-color="#0C1C22"/></linearGradient>
<linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A3D46"/><stop offset="1" stop-color="#08141A"/></linearGradient>
<linearGradient id="e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#11262E"/><stop offset="1" stop-color="#070F14"/></linearGradient>
<linearGradient id="cl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E39A6E" stop-opacity="0"/><stop offset=".3" stop-color="#E39A6E" stop-opacity=".85"/><stop offset=".7" stop-color="#E39A6E" stop-opacity=".85"/><stop offset="1" stop-color="#E39A6E" stop-opacity=".2"/></linearGradient></defs>
<path d="M0 630 L0 612 C120 590 260 540 400 512 C470 499 530 506 600 526 C680 550 760 560 840 548 L1200 520 L1200 630Z" fill="url(#d)"/>
<path d="M0 612 C120 590 260 540 400 512 C470 499 530 506 600 526 C660 544 720 552 780 552" fill="none" stroke="url(#cl)" stroke-width="1.6"/>
<path d="M420 630 C520 600 620 560 720 505 C780 472 830 448 880 440 C930 434 980 444 1040 456 C1100 466 1160 470 1200 470 L1200 630Z" fill="url(#b)" opacity=".85"/>
<path d="M640 548 C680 526 700 516 720 505 C780 472 830 448 880 440 C920 435 950 440 980 446" fill="none" stroke="url(#cl)" stroke-width="1.4" opacity=".8"/>
<path d="M560 630 C680 610 800 560 880 490 C940 438 1020 360 1110 350 C1150 346 1180 356 1200 364 L1200 630Z" fill="url(#a)"/>
<path d="M820 540 C840 524 860 508 880 490 C940 438 1020 360 1110 350 C1150 346 1180 356 1200 364" fill="none" stroke="url(#cl)" stroke-width="2"/>
<path d="M760 630 C880 590 1000 556 1100 548 C1150 544 1180 548 1200 552 L1200 630Z" fill="url(#e)" opacity=".95"/>
</svg>
<div class="t">${c.brand === 'round'
  ? `<img class="rlogo" src="file://${T}/the-round-logo-light.png" alt="">`
  : `<svg class="logo" viewBox="0 0 8388 822">${kuma}</svg>`}
<p class="k">${esc(c.kicker)}</p>
<h1>${esc(c.h).split('\n').map(l=>`<span>${l}</span>`).join('')}<em>${esc(c.em)}</em></h1></div></div></body></html>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  for (const c of cards) {
    fs.writeFileSync('/tmp/og-card.html', page(c));
    await p.goto('file:///tmp/og-card.html'); await p.evaluate(() => document.fonts.ready);
    // shrink the headline until it fits above the waves
    await p.evaluate(() => { const h = document.querySelector('h1'); let fs = 84;
      while (fs > 52 && (h.getBoundingClientRect().bottom > 560 || [...h.children].some(x => x.getBoundingClientRect().right > 1110))) { fs -= 2; h.style.setProperty('--fs', fs + 'px'); } });
    const png = c.out.replace(/\.jpg$/, '.png');
    await p.screenshot({ path: path.join('/tmp/og-out', path.basename(png)) });
    console.log('rendered', c.out);
  }
  await b.close();
})();
