#!/usr/bin/env python3
"""Social sharing image (1200 x 630) for the annual review and planning resource."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
A = ROOT / "assets/resources/annual-review-and-planning"
H = f'''<!doctype html><meta charset="utf-8"><style>
@font-face{{font-family:"Inter Tight";font-weight:100 900;src:url(file://{ROOT}/assets/offsite-v2/fonts/inter-tight-latin.woff2) format("woff2")}}
@font-face{{font-family:"Inter";font-weight:100 900;src:url(file://{ROOT}/assets/offsite-v2/fonts/inter-latin.woff2) format("woff2")}}
html,body{{margin:0}}body{{width:1200px;height:630px;overflow:hidden;background:linear-gradient(135deg,#10263B,#136073);font-family:Inter,sans-serif;color:#fff;position:relative}}
.l{{position:absolute;left:64px;top:56px;height:34px}}
.t{{position:absolute;left:64px;top:150px;width:660px}}
.k{{font-size:20px;letter-spacing:.14em;text-transform:uppercase;color:#BFE4E9;font-weight:600;margin:0 0 18px}}
h1{{font:700 66px/1.04 "Inter Tight",sans-serif;letter-spacing:-.02em;margin:0 0 20px}}h1 span{{color:#3FB8C4}}
.s{{font-size:28px;line-height:1.3;color:#E9EEF2;margin:0 0 10px;font-weight:600}}.d{{font-size:22px;line-height:1.35;color:#C8D6DE;margin:0}}
.p{{position:absolute;width:250px;background:#fff;border-radius:6px;box-shadow:0 14px 30px rgba(0,0,0,.35)}}
</style><img class="l" src="file://{ROOT}/assets/kuma-partners-logo-white.png">
<div class="t"><p class="k">Executive resources</p><h1>Look back. Learn. <span>Move forward.</span></h1><p class="s">2026 Review &amp; 2027 Plan</p><p class="d">A free year-end review and planning toolkit for individuals, CEOs and leadership teams.</p></div>
<img class="p" style="left:800px;top:120px;transform:rotate(4deg)" src="file://{A}/annual-review-workbook-page-3-480.webp">
<img class="p" style="left:910px;top:60px;transform:rotate(-3deg)" src="file://{A}/annual-review-workbook-page-1-480.webp">'''
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1200, "height": 630})
    (A / "_og.html").write_text(H)
    pg.goto((A / "_og.html").as_uri())
    pg.wait_for_timeout(800)
    pg.screenshot(path="/tmp/og-ar.png")
    b.close()
(A / "_og.html").unlink()
Image.open("/tmp/og-ar.png").convert("RGB").save(ROOT / "assets/og-annual-review-and-planning.jpg", quality=88, optimize=True)
print("og written")
