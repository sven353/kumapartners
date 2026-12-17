#!/usr/bin/env python3
"""Build an unlisted workshop download page at /w/<slug>/.

Usage:
    python3 -I tools/workshop-pages/build.py tools/workshop-pages/workshops/<name>.json \
        --src <folder with the supplied files> --qr-out <folder outside the repo>

The page is static (no script, no forms, no cookies), noindex through its meta
tag and the /w/* rule in _headers, and is not in the sitemap or the navigation.
It is not access-controlled: anyone with the link can open it.
Needs pdfinfo and pdftoppm (poppler), Pillow and segno.
"""
import argparse, html, json, os, shutil, subprocess, sys
from urllib.parse import quote

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SITE = 'https://www.kuma.partners'

LABELS = {
    'es': {'download': 'Descargar', 'pages': 'páginas', 'materials': 'Materiales de la sesión',
           'privacy': 'Privacidad', 'legal': 'Aviso legal', 'home': 'kuma.partners',
           'opens': 'PDF, se abre en una pestaña nueva'},
    'en': {'download': 'Download', 'pages': 'pages', 'materials': 'Session materials',
           'privacy': 'Privacy', 'legal': 'Legal notice', 'home': 'kuma.partners',
           'opens': 'PDF, opens in a new tab'},
}


def esc(s):
    return html.escape(s, quote=True)


def size_label(n, lang):
    mb = n / 1_000_000
    s = f'{mb:.1f} MB' if mb >= 1 else f'{round(n / 1000)} KB'
    return s.replace('.', ',') if lang == 'es' else s


def pages(path):
    out = subprocess.run(['pdfinfo', path], capture_output=True, text=True).stdout
    for line in out.splitlines():
        if line.startswith('Pages:'):
            return int(line.split()[1])
    raise SystemExit(f'no page count for {path}')


def thumb(pdf, dest):
    from PIL import Image
    tmp = dest + '.tmp'
    subprocess.run(['pdftoppm', '-f', '1', '-l', '1', '-r', '72', '-png', '-singlefile', pdf, tmp], check=True)
    im = Image.open(tmp + '.png').convert('RGB')
    im.thumbnail((640, 640))
    im.save(dest, 'WEBP', quality=80)
    os.remove(tmp + '.png')
    return im.size


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('config')
    ap.add_argument('--src', required=True)
    ap.add_argument('--qr-out', required=True)
    a = ap.parse_args()
    c = json.load(open(a.config, encoding='utf-8'))
    L = LABELS[c['lang']]
    slug = c['slug']
    out = os.path.join(REPO, 'w', slug)
    os.makedirs(out, exist_ok=True)
    url = f'{SITE}/w/{slug}/'

    logo_html = ''
    if c.get('client_logo'):
        from PIL import Image
        lg = c['client_logo']
        im = Image.open(os.path.join(a.src, lg['from'])).convert('RGBA')
        im = im.crop(im.split()[-1].getbbox())
        h = lg.get('height', 30)
        im.thumbnail((10000, h * 3))
        im.save(os.path.join(out, lg['name']), optimize=False)
        w = round(im.size[0] * h / im.size[1])
        logo_html = (f'<span class="ws-x" aria-hidden="true">×</span>'
                     f'<img src="/w/{slug}/{esc(lg["name"])}" width="{w}" height="{h}" alt="{esc(lg["alt"])}">')

    cards = []
    for f in c['files']:
        src = os.path.join(a.src, f['from'])
        dst = os.path.join(out, f['name'])
        shutil.copyfile(src, dst)
        n = pages(dst)
        tname = f['name'].rsplit('.', 1)[0] + '-portada.webp'
        tw, th = thumb(dst, os.path.join(out, tname))
        meta = f'PDF · {n} {L["pages"]} · {size_label(os.path.getsize(dst), c["lang"])}'
        href = f'/w/{slug}/{f["name"]}'
        btn = f.get('button', L['download'])
        cards.append(f'''    <li class="ws-card">
      <img class="ws-thumb" src="/w/{slug}/{tname}" width="{tw}" height="{th}" alt="" loading="lazy" decoding="async">
      <div class="ws-body">
        <h3>{esc(f["title"])}</h3>
        <p>{esc(f["desc"])}</p>
        <p class="ws-meta">{meta}</p>
        <a class="btn" href="{href}" download="{esc(f["name"])}" aria-label="{esc(btn + ", " + meta)}">{esc(btn)}<span aria-hidden="true">↓</span></a>
      </div>
    </li>''')

    extra = ''
    rc = c.get('recap')
    if rc:
        rows = '\n'.join(
            f'      <li><span class="ws-n" aria-hidden="true">{i:02d}</span><div><h3>{esc(it["title"])}</h3><p>{esc(it["text"])}</p></div></li>'
            for i, it in enumerate(rc['items'], 1))
        extra += f'''  <section class="ws-sec" aria-labelledby="ws-recap-h">
    <h2 id="ws-recap-h" class="ws-h">{esc(rc["title"])}</h2>
    <p class="ws-intro">{esc(rc["intro"])}</p>
    <ol class="ws-recap">
{rows}
    </ol>
  </section>
'''
    ex = c.get('experiment')
    if ex:
        extra += f'''  <section class="ws-sec ws-exp" aria-labelledby="ws-exp-h">
    <h2 id="ws-exp-h">{esc(ex["title"])}</h2>
    <p>{esc(ex["text"])}</p>
  </section>
'''
    xp = c.get('explore')
    if xp:
        links = '\n'.join(f'      <li><a class="ws-link" href="{esc(l["href"])}">{esc(l["label"])}<span aria-hidden="true"> →</span></a></li>' for l in xp['links'])
        extra += f'''  <section class="ws-sec" aria-labelledby="ws-explore-h">
    <h2 id="ws-explore-h">{esc(xp["title"])}</h2>
    <p>{esc(xp["text"])}</p>
    <ul class="ws-links">
{links}
    </ul>
  </section>
'''
    nx = c.get('next')
    if nx:
        mail = f'mailto:{nx["email"]}?subject={quote(nx["subject"])}'
        sec = nx.get('secondary')
        sec_html = f'\n    <p><a class="ws-link" href="{esc(sec["href"])}">{esc(sec["label"])}<span aria-hidden="true"> →</span></a></p>' if sec else ''
        extra += f'''  <section class="ws-sec ws-next" aria-labelledby="ws-next-h">
    <h2 id="ws-next-h">{esc(nx["title"])}</h2>
    <p>{esc(nx["text"])}</p>
    <a class="btn ghost" href="{esc(mail)}">{esc(nx["button"])}</a>{sec_html}
  </section>
'''
    sq = c.get('share_qr')
    if sq:
        qn = c.get('qr_name', f'qr-{slug}')
        extra += f'''  <section class="ws-sec ws-qr" aria-labelledby="ws-qr-h">
    <img src="/w/{slug}/{qn}.svg" width="160" height="160" alt="{esc(sq["alt"])}" loading="lazy">
    <div>
      <h2 id="ws-qr-h">{esc(sq["title"])}</h2>
      <p>{esc(sq["text"])}</p>
      <ul class="ws-links">
        <li><a class="ws-link" href="/w/{slug}/{qn}.png" download="{qn}.png">{esc(sq["png"])}<span aria-hidden="true">↓</span></a></li>
        <li><a class="ws-link" href="/w/{slug}/{qn}.svg" download="{qn}.svg">{esc(sq["svg"])}<span aria-hidden="true">↓</span></a></li>
      </ul>
    </div>
  </section>
'''
    ho = c.get('host')
    if ho:
        extra += f'''  <section class="ws-sec" aria-labelledby="ws-host-h">
    <h2 id="ws-host-h">{esc(ho["title"])}</h2>
    <p>{esc(ho["text"])}</p>
    <p><a class="ws-link" href="{esc(ho["href"])}" rel="noopener">{esc(ho["label"])}<span aria-hidden="true"> →</span></a></p>
  </section>
'''
    next_html = extra
    thanks_html = f'\n    <p class="ws-thanks">{esc(c["thanks"])}</p>' if c.get('thanks') else ''

    page = f'''<!doctype html>
<html lang="{c["lang"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{esc(c["page_title"])} | Kuma Partners</title>
<meta name="robots" content="noindex,nofollow">
<meta name="referrer" content="strict-origin">
<meta name="description" content="{esc(c["title"] + ". " + c["intro"])}">
<meta property="og:title" content="{esc(c["title"])}">
<meta property="og:description" content="{esc(c["eyebrow"] + ". " + c["intro"])}">
<meta property="og:type" content="website">
<meta name="theme-color" content="#0B1523">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/offsite-v2/fonts/inter-tight-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/w/workshop.css">
</head>
<body>
<header class="ws-hero">
  <div class="ws-in">
    <div class="ws-bar"><a href="/"><img src="/assets/kuma-partners-logo-white.png" width="130" height="20" alt="Kuma Partners"></a>{logo_html}</div>
    <p class="ws-eyebrow">{esc(c["eyebrow"])}</p>
    <h1>{esc(c["title"])}</h1>
    <p class="ws-lede">{esc(c["lede"])}</p>
    <p class="ws-when">{esc(c["meta"])}</p>{thanks_html}
  </div>
</header>
<main class="ws-sheet">
  <h2 class="ws-h">{L["materials"]}</h2>
  <p class="ws-intro">{esc(c["intro"])}</p>
  <ul class="ws-list">
{chr(10).join(cards)}
  </ul>
  <p class="ws-note">{esc(c["note"])}</p>
{next_html}</main>
<footer class="ws-foot">
  <p>{esc(c["rights"])}</p>
  <p><a href="/privacy">{L["privacy"]}</a> · <a href="/legal">{L["legal"]}</a> · <a href="/">{L["home"]}</a></p>
</footer>
</body>
</html>
'''
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(page)

    import segno
    os.makedirs(a.qr_out, exist_ok=True)
    q = segno.make(url, error='m')
    qn = c.get('qr_name', f'qr-{slug}')
    # Black modules on white with the four-module quiet zone; never inverted, no logo inside.
    q.save(os.path.join(out, qn + '.png'), scale=40, border=4)
    q.save(os.path.join(out, qn + '.svg'), scale=10, border=4, dark='#000', light='#fff', title=f'QR: {url}')
    sp = os.path.join(out, qn + '.svg')
    n = q.symbol_size(scale=10, border=4)[0]
    sv = open(sp, encoding='utf-8').read().replace(f'width="{n}" height="{n}"', f'width="{n}" height="{n}" viewBox="0 0 {n} {n}"', 1)
    open(sp, 'w', encoding='utf-8').write(sv)
    shutil.copyfile(os.path.join(out, qn + '.png'), os.path.join(a.qr_out, f'INFO-ONLY__{qn}.png'))
    shutil.copyfile(os.path.join(out, qn + '.svg'), os.path.join(a.qr_out, f'INFO-ONLY__{qn}.svg'))
    sl = c.get('slide')
    if sl:
        svg = q.svg_inline(scale=10, border=4, dark='#000', light='#fff', omitsize=True)
        shown = url.replace('https://', '')
        slide = f'''<!doctype html><html lang="{c["lang"]}"><meta charset="utf-8"><style>
@font-face{{font-family:"Inter Tight";src:url("file://{REPO}/assets/offsite-v2/fonts/inter-tight-latin.woff2") format("woff2");font-weight:100 900}}
@font-face{{font-family:"Inter";src:url("file://{REPO}/assets/offsite-v2/fonts/inter-latin.woff2") format("woff2");font-weight:100 900}}
html,body{{margin:0;width:1920px;height:1080px;background:#000;color:#F8F9FA;overflow:hidden}}
.s{{display:grid;grid-template-columns:1fr 600px;align-items:center;gap:120px;height:100%;padding:0 150px;box-sizing:border-box}}
.e{{font:600 26px/1 "Inter Tight",sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#74BCCD;margin:0 0 36px}}
h1{{font:700 92px/1.02 "Inter Tight",sans-serif;letter-spacing:-.026em;margin:0}}
.sub{{font:500 44px/1.2 "Inter",sans-serif;color:#E2E8F0;margin:40px 0 0}}
.u{{font:500 30px/1.3 "Inter",sans-serif;color:#E2E8F0;margin:64px 0 0;word-break:break-all}}
.q{{background:#fff;border-radius:28px;padding:20px;width:600px;height:600px;box-sizing:border-box}}
.q svg{{width:100%;height:100%;display:block}}
</style><body><div class="s"><div><p class="e">{esc(c["eyebrow"])}</p><h1>{esc(sl["title"])}</h1><p class="sub">{esc(sl["subtitle"])}</p><p class="u">{esc(shown)}</p></div><div class="q">{svg}</div></div></body></html>'''
        sh = os.path.join(a.qr_out, f'INFO-ONLY__{qn}_slide.html')
        open(sh, 'w', encoding='utf-8').write(slide)
        js = ("const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();"
              "const p=await b.newPage({viewport:{width:1920,height:1080}});await p.goto('file://'+process.argv[1]);"
              "await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:process.argv[2]});"
              "await p.pdf({path:process.argv[3],width:'1920px',height:'1080px',printBackground:true});await b.close()})()")
        base = os.path.join(a.qr_out, f'INFO-ONLY__{qn}_slide_16x9')
        r = subprocess.run(['node', '-e', js, sh, base + '.png', base + '.pdf'], capture_output=True, text=True)
        if r.returncode:
            print('slide not rendered (needs node and playwright):', r.stderr[-300:], file=sys.stderr)
        os.remove(sh)
    print(url)


if __name__ == '__main__':
    main()
