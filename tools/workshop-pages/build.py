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
        cards.append(f'''    <li class="ws-card">
      <img class="ws-thumb" src="/w/{slug}/{tname}" width="{tw}" height="{th}" alt="" loading="lazy" decoding="async">
      <div class="ws-body">
        <h3>{esc(f["title"])}</h3>
        <p>{esc(f["desc"])}</p>
        <p class="ws-meta">{meta}</p>
        <a class="btn" href="{href}" download="{esc(f["name"])}" aria-label="{esc(L["download"] + ": " + f["title"] + " (" + meta + ")")}">{L["download"]}<span aria-hidden="true">↓</span></a>
      </div>
    </li>''')

    nx = c.get('next')
    next_html = ''
    if nx:
        mail = f'mailto:{nx["email"]}?subject={quote(nx["subject"])}'
        next_html = f'''  <section class="ws-next" aria-labelledby="ws-next-h">
    <h2 id="ws-next-h">{esc(nx["title"])}</h2>
    <p>{esc(nx["text"])}</p>
    <a class="btn ghost" href="{esc(mail)}">{esc(nx["button"])}</a>
  </section>
'''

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
    <p class="ws-when">{esc(c["meta"])}</p>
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
    base = os.path.join(a.qr_out, f'INFO-ONLY__qr-{slug}')
    q.save(base + '.png', scale=40, border=4)
    q.save(base + '.svg', scale=10, border=4)
    print(url)


if __name__ == '__main__':
    main()
