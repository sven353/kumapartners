"""SVG artwork for the Five Levels of Delegation resource.

Everything is vector. Text is measured with the real Inter metrics so lines wrap cleanly.
Run through build_assets.py. No external services.
"""
import base64
import html
import re
from pathlib import Path

import segno
from fontTools.ttLib import TTFont

from content import (LEVELS, LADDER, LADDER_FACTORS, LADDER_RULE, PRINCIPLES, URL, URL_SHORT, EDITION, TITLE,
                     LOOP_STEPS, LOOP_BREAK, LOOP_CAPTION, LOOP_NOTE)

ROOT = Path(__file__).resolve().parents[2]
FONT_PATH = ROOT / "assets/offsite-v2/fonts/inter-latin.woff2"
TIGHT_PATH = ROOT / "assets/offsite-v2/fonts/inter-tight-latin.woff2"

NAVY = "#10263B"
TEAL = "#136073"
TURQ = "#3FB8C4"
MINT = "#E4EFED"
CREAM = "#F6F1E7"
INK = "#2B3642"
MUTED = "#4C5A66"

_font = TTFont(str(FONT_PATH))
_cmap = _font.getBestCmap()
_hmtx = _font["hmtx"]
_upm = _font["head"].unitsPerEm


def width(text, size, bold=False):
    w = 0
    for ch in text:
        g = _cmap.get(ord(ch))
        w += _hmtx[g][0] if g else _upm * 0.55
    w = w / _upm * size
    return w * (1.07 if bold else 1.0)


def wrap(text, size, maxw, bold=False):
    words, lines, cur = text.split(), [], ""
    for wd in words:
        t = (cur + " " + wd).strip()
        if width(t, size, bold) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = wd
    if cur:
        lines.append(cur)
    return lines


class Svg:
    def __init__(self, w, h):
        self.w, self.h, self.parts = w, h, []

    def add(self, s):
        self.parts.append(s)

    def rect(self, x, y, w, h, fill, rx=0, stroke=None, sw=1, extra=""):
        st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
        self.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}"{st}{extra}/>')

    def text(self, x, y, s, size, fill=INK, weight=400, anchor="start", family="Inter", ls=None, up=False):
        l = f' letter-spacing="{ls}"' if ls is not None else ""
        if up:
            s = s.upper()
        self.add(f'<text x="{x:.1f}" y="{y:.1f}" font-family="{family}, Helvetica, Arial, sans-serif" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}"{l}>{html.escape(s)}</text>')

    def para(self, x, y, s, size, maxw, fill=INK, weight=400, lh=1.32, family="Inter"):
        lines = wrap(s, size, maxw, bold=weight >= 600)
        for i, ln in enumerate(lines):
            self.text(x, y + i * size * lh, ln, size, fill, weight, family=family)
        return y + len(lines) * size * lh

    def render(self, mm=None, font_embed=True, title="", desc=""):
        fonts = ""
        if font_embed:
            b = base64.b64encode(FONT_PATH.read_bytes()).decode()
            t = base64.b64encode(TIGHT_PATH.read_bytes()).decode()
            fonts = (
                "<style>@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,%s) format('woff2')}"
                "@font-face{font-family:'Inter Tight';font-weight:100 900;src:url(data:font/woff2;base64,%s) format('woff2')}</style>" % (b, t)
            )
        size = f' width="{mm[0]}mm" height="{mm[1]}mm"' if mm else ""
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {self.w} {self.h}"{size} role="img" aria-labelledby="t d">'
            f'<title id="t">{html.escape(title)}</title><desc id="d">{html.escape(desc)}</desc>{fonts}'
            + "".join(self.parts) + "</svg>"
        )


def kuma_logo_group(x, y, w, fill):
    """Vector Kuma Partners wordmark, lifted from the symbol already used on the site."""
    src = (ROOT / "resources/necessary-endings/index.html").read_text(encoding="utf-8")
    m = re.search(r'<symbol id="logo-kuma" viewBox="0 0 8388 822">(.*?)</symbol>', src, re.S)
    inner = m.group(1).replace("currentColor", fill)
    s = w / 8388
    return f'<g transform="translate({x},{y}) scale({s:.5f})">{inner}</g>'


def qr_matrix_path(x, y, size, dark=NAVY, border=4):
    q = segno.make(URL, error="m", micro=False)
    rows = [list(r) for r in q.matrix]
    n = len(rows) + 2 * border
    cell = size / n
    d = []
    for j, row in enumerate(rows):
        for i, v in enumerate(row):
            if v:
                d.append(f"M{x + (i + border) * cell:.2f} {y + (j + border) * cell:.2f}h{cell:.2f}v{cell:.2f}h-{cell:.2f}z")
    return f'<rect x="{x}" y="{y}" width="{size}" height="{size}" fill="#fff"/><path d="{"".join(d)}" fill="{dark}"/>'


def write_qr(outdir):
    q = segno.make(URL, error="m", micro=False)
    q.save(str(outdir / "five-levels-of-delegation-qr-code.svg"), scale=12, border=4, dark=NAVY, light="#FFFFFF", xmldecl=False, svgns=True, title="QR code linking to " + URL)
    q.save(str(outdir / "five-levels-of-delegation-qr-code.png"), scale=30, border=4, dark=NAVY, light="#FFFFFF")


# ---------------------------------------------------------------- staircase art (shared)
TOP = ["#B5D3D6", "#A2D3D3", "#8FD4D2", "#72CCC9", "#52C2C0"]
LEFT = ["#4A7A80", "#3F8A8E", "#2F9A9C", "#1F9496", "#128A8D"]
RIGHT = ["#6F9BA0", "#5FA7A9", "#4DB1B2", "#3AAEAF", "#2AA6A7"]


def person(s, x, y, body, hair=NAVY, face="#F2CBB0", scale=1.0, flip=False):
    k = scale
    s.add(f'<g transform="translate({x},{y}) scale({k})">'
          f'<rect x="-7" y="-26" width="6" height="26" rx="2" fill="{NAVY}"/><rect x="1" y="-26" width="6" height="26" rx="2" fill="{NAVY}"/>'
          f'<rect x="-11" y="-62" width="22" height="40" rx="8" fill="{body}"/>'
          f'<circle cx="0" cy="-72" r="9" fill="{face}"/><path d="M-9 -74 a9 9 0 0 1 18 0 a12 8 0 0 0 -18 0z" fill="{hair}"/></g>')


def block(s, k, cx, ty, h=96):
    i = k - 1
    L, B, R, T = (cx - 130, ty + 56), (cx, ty + 112), (cx + 130, ty + 56), (cx, ty)
    s.add(f'<polygon points="{L[0]},{L[1]} {B[0]},{B[1]} {B[0]},{B[1] + h} {L[0]},{L[1] + h}" fill="{LEFT[i]}"/>')
    s.add(f'<polygon points="{B[0]},{B[1]} {R[0]},{R[1]} {R[0]},{R[1] + h} {B[0]},{B[1] + h}" fill="{RIGHT[i]}"/>')
    s.add(f'<polygon points="{T[0]},{T[1]} {R[0]},{R[1]} {B[0]},{B[1]} {L[0]},{L[1]}" fill="{TOP[i]}"/>')
    s.text(cx - 64, ty + 112 + 46, str(k), 46, "#FFFFFF", 700, "middle", family="Inter Tight")


def stair(s, x0, y0, step=200, show_numbers=True):
    """Five isometric blocks, level 5 at the top. (x0, y0) is the top-centre of block 5."""
    shifts = [0, -18, 12, -10, 0]
    cxs = {k: x0 + shifts[k - 1] for k in range(1, 6)}
    tys = {k: y0 + (5 - k) * step for k in range(1, 6)}
    for k in (5, 4, 3, 2, 1):
        block(s, k, cxs[k], tys[k])
        cx, ty = cxs[k], tys[k]
        fy = ty + 66
        if k == 1:
            person(s, cx - 40, fy + 6, TEAL); person(s, cx + 44, fy + 14, "#6B8FA6")
            s.add(f'<ellipse cx="{cx - 8}" cy="{fy - 92}" rx="26" ry="16" fill="#fff"/><circle cx="{cx - 18}" cy="{fy - 92}" r="3" fill="{TEAL}"/><circle cx="{cx - 8}" cy="{fy - 92}" r="3" fill="{TEAL}"/><circle cx="{cx + 2}" cy="{fy - 92}" r="3" fill="{TEAL}"/>')
        if k == 2:
            person(s, cx - 56, fy + 8, "#6B8FA6"); person(s, cx + 52, fy + 10, "#4C86A0")
            s.add(f'<rect x="{cx - 26}" y="{fy - 98}" width="58" height="42" rx="4" fill="#fff"/><polyline points="{cx - 16},{fy - 66} {cx - 4},{fy - 76} {cx + 6},{fy - 70} {cx + 22},{fy - 90}" fill="none" stroke="{TEAL}" stroke-width="3.5"/>')
        if k == 3:
            s.add(f'<rect x="{cx - 38}" y="{fy - 14}" width="76" height="12" rx="3" fill="{NAVY}" opacity=".85"/>')
            person(s, cx - 64, fy + 6, TEAL, scale=.95); person(s, cx + 4, fy - 4, "#6B8FA6", scale=.9); person(s, cx + 62, fy + 8, "#4C86A0", scale=.95)
            s.add(f'<circle cx="{cx}" cy="{fy - 108}" r="13" fill="#F3D45E"/><rect x="{cx - 6}" y="{fy - 96}" width="12" height="7" rx="2" fill="{NAVY}"/>')
        if k == 4:
            person(s, cx - 56, fy + 8, "#6B8FA6"); person(s, cx + 54, fy + 10, TEAL)
            s.add(f'<rect x="{cx - 28}" y="{fy - 104}" width="56" height="48" rx="4" fill="#fff"/>')
            for j in range(3):
                s.add(f'<rect x="{cx - 20}" y="{fy - 94 + j * 14}" width="8" height="8" rx="1.5" fill="none" stroke="{TEAL}" stroke-width="2"/><rect x="{cx - 6}" y="{fy - 92 + j * 14}" width="26" height="4" rx="2" fill="{TURQ}"/>')
        if k == 5:
            s.add(f'<polygon points="{cx - 70},{fy + 8} {cx - 20},{fy - 52} {cx + 4},{fy - 28} {cx + 24},{fy - 66} {cx + 74},{fy + 8}" fill="#DDEBEE"/>'
                  f'<polygon points="{cx - 20},{fy - 52} {cx + 4},{fy - 28} {cx - 8},{fy - 24} {cx - 26},{fy - 40}" fill="#fff"/>')
            person(s, cx - 8, fy - 38, TEAL, scale=.9)
            s.add(f'<line x1="{cx + 12}" y1="{fy - 130}" x2="{cx + 12}" y2="{fy - 40}" stroke="{NAVY}" stroke-width="3"/><path d="M{cx + 12} {fy - 130} q22 -8 40 2 v26 q-18 -10 -40 -2z" fill="{TURQ}"/>')
            person(s, cx + 56, fy + 12, "#6B8FA6", scale=.95)
    return cxs, tys


def hero_svg():
    """Decorative staircase for the page hero. Text-free."""
    s = Svg(560, 990)
    stair(s, 280, 110, step=160)
    return s.render(font_embed=False, title="Staircase", desc="Decorative.").replace(' role="img" aria-labelledby="t d"', ' aria-hidden="true" focusable="false"')


# ---------------------------------------------------------------- infographic: five levels
BENEFITS = [
    "Build capability and autonomy",
    "Faster decisions where they belong",
    "Stronger engagement and ownership",
    "More time and attention for leadership work",
    "Capacity for strategic, high-impact work",
]


def infographic_svg():
    W, H = 1188, 1680
    s = Svg(W, H)
    s.add(f'<defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{NAVY}"/><stop offset="1" stop-color="{TEAL}"/></linearGradient>'
          f'<linearGradient id="g2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{TURQ}"/><stop offset="1" stop-color="{TEAL}"/></linearGradient>'
          f'<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EEF5F5"/></linearGradient></defs>')
    s.rect(0, 0, W, H, "url(#bg)")
    s.rect(0, 0, W, 112, "url(#g1)")
    s.add(kuma_logo_group(56, 40, 210, "#FFFFFF"))
    s.text(W - 56, 70, "Executive resources", 17, "#BFE4E9", 600, "end", ls=1.8, up=True)
    s.text(56, 214, "The five levels of", 64, NAVY, 700, family="Inter Tight")
    s.text(56, 280, "delegation", 64, NAVY, 700, family="Inter Tight")
    s.text(56, 346, "in the age of AI", 64, TEAL, 700, family="Inter Tight")
    s.rect(56, 368, 120, 5, TURQ, rx=2.5)
    s.para(56, 410, "A practical framework for transferring decision authority, developing people and using AI well.", 21, 400, MUTED, 500, lh=1.35)
    # principles box
    s.rect(620, 150, 520, 330, "#FFFFFF", rx=18, stroke="#D9E2E6")
    s.text(648, 188, "Four principles", 15, TEAL, 700, ls=1.4, up=True)
    py = 222
    for p in PRINCIPLES:
        s.add(f'<circle cx="656" cy="{py - 5}" r="5" fill="{TURQ}"/>')
        py = s.para(676, py, p, 15, 436, INK, 400, lh=1.3) + 14
    # why panel
    s.rect(40, 560, 262, 900, "#FFFFFF", rx=18, stroke="#D9E2E6")
    s.para(62, 612, "Why effective delegation matters", 26, 226, NAVY, 700, lh=1.2, family="Inter Tight")
    e = s.para(62, 710, "The right level creates capacity, develops your team and lets you focus on the work that needs your leadership.", 16.5, 226, INK, 400, lh=1.4)
    yy = e + 26
    for t in BENEFITS:
        s.add(f'<circle cx="82" cy="{yy + 8}" r="20" fill="{MINT}"/><circle cx="82" cy="{yy + 8}" r="6.5" fill="{TEAL}"/>')
        e2 = s.para(114, yy + 2, t, 16.5, 170, NAVY, 600, lh=1.28)
        yy = max(e2, yy + 52) + 22
    # staircase and cards
    cxs, tys = stair(s, 486, 500, step=200)
    for L in LEVELS:
        k = L["n"]
        cy = tys[k] + 6
        cx0, cw, ch = 690, 458, 190
        s.rect(cx0, cy, cw, ch, "#FFFFFF", rx=16, stroke="#CFE0E2")
        s.rect(cx0, cy, 7, ch, TURQ if k < 5 else TEAL, rx=3)
        s.add(f'<circle cx="{cx0 + 40}" cy="{cy + 38}" r="21" fill="url(#g1)"/>')
        s.text(cx0 + 40, cy + 46, str(k), 22, "#FFFFFF", 700, "middle", family="Inter Tight")
        s.text(cx0 + 74, cy + 36, "Level " + str(k) + ": " + L["name"], 19, NAVY, 700, family="Inter Tight", up=True)
        e = s.para(cx0 + 74, cy + 60, L["line"], 16, 215, TEAL, 700, lh=1.25)
        s.para(cx0 + 24, max(e, cy + 96) + 4, L["intro"], 13.5, 262, INK, 400, lh=1.32)
        # AI chip
        s.rect(cx0 + 292, cy + 18, 152, 30, TEAL, rx=15)
        s.text(cx0 + 368, cy + 38, "Where AI could help", 13, "#FFFFFF", 700, "middle")
        s.para(cx0 + 300, cy + 76, L["short_ai"] + ".", 14.5, 140, NAVY, 500, lh=1.32)
    # accountability band
    s.rect(40, 1504, W - 80, 62, "url(#g1)", rx=14)
    s.para(70, 1530, "A leader can delegate a responsibility to a person whilst that person delegates parts of the work to AI. Two decisions. Accountability stays with the leader.", 17, 1060, "#FFFFFF", 600, lh=1.3)
    fy = H - 100
    s.rect(0, fy - 6, W, 112, "#F6F1E7")
    s.add(qr_matrix_path(56, fy - 2, 96))
    s.text(180, fy + 28, "Free to download and share", 17, NAVY, 700)
    s.text(180, fy + 54, URL_SHORT, 17, TEAL, 600)
    s.para(180, fy + 78, "Kuma Partners adaptation of established decision-authority thinking. Not a validated assessment. " + EDITION + ".", 13.5, 800, MUTED, 400, lh=1.3)
    s.add(kuma_logo_group(W - 56 - 160, fy + 40, 160, NAVY))
    return s.render(mm=(297, 420), title=TITLE + ": the five human delegation levels and AI contribution",
                    desc="Infographic. A staircase of five steps. Level 1 Direct: I decide. You carry it out. Level 2 Explain: I decide and explain why. Level 3 Consult: I ask for your views, then decide. Level 4 Co-decide: We decide together. Level 5 Delegate: You decide within agreed limits. Each level shows where AI could help. A leader can delegate to a person who delegates parts of the work to AI, and accountability stays with the leader.")


# ---------------------------------------------------------------- infographic: AI ladder
def ladder_svg():
    W, H = 1188, 1680
    s = Svg(W, H)
    s.add(f'<defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{NAVY}"/><stop offset="1" stop-color="{TEAL}"/></linearGradient>'
          f'<linearGradient id="g2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="{TEAL}"/><stop offset="1" stop-color="{TURQ}"/></linearGradient></defs>')
    s.rect(0, 0, W, H, "#FBF9F4")
    s.rect(0, 0, W, 262, "url(#g1)")
    s.add(kuma_logo_group(60, 52, 150, "#FFFFFF"))
    s.text(W - 60, 70, "Executive resources", 17, "#BFE4E9", 600, "end", ls=1.6, up=True)
    s.text(60, 142, "The AI delegation", 62, "#FFFFFF", 700, family="Inter Tight")
    s.text(60, 206, "ladder", 62, "#FFFFFF", 700, family="Inter Tight")
    s.para(640, 118, "How much autonomy to give AI, and the human oversight each level needs.", 24, 488, "#E9EEF2", 500)
    # ladder: rails and rungs, level 5 at the top
    rx0, rx1 = 70, 800
    top, rh, gap = 300, 214, 16
    s.rect(rx0 - 14, top - 24, 10, 5 * rh + 4 * gap + 48, "url(#g2)", rx=5)
    s.rect(rx1 + 4, top - 24, 10, 5 * rh + 4 * gap + 48, "url(#g2)", rx=5)
    for idx in range(5):
        L = LADDER[4 - idx]
        y = top + idx * (rh + gap)
        s.rect(rx0, y, rx1 - rx0, rh, "#FFFFFF", rx=14, stroke="#D9E2E6")
        s.add(f'<circle cx="{rx0 + 46}" cy="{y + 52}" r="30" fill="url(#g1)"/>')
        s.text(rx0 + 46, y + 63, str(L["n"]), 32, "#FFFFFF", 700, "middle", family="Inter Tight")
        s.text(rx0 + 98, y + 46, L["name"], 30, NAVY, 700, family="Inter Tight")
        s.para(rx0 + 98, y + 70, L["line"], 17, 600, TEAL, 600, lh=1.28)
        s.text(rx0 + 28, y + 126, "Human oversight", 13, MUTED, 700, ls=1.2, up=True)
        s.para(rx0 + 28, y + 148, L["oversight"], 16, 372, INK, 500, lh=1.28)
        s.text(rx0 + 430, y + 126, "Example", 13, MUTED, 700, ls=1.2, up=True)
        s.para(rx0 + 430, y + 148, L["example"], 16, 285, INK, 400, lh=1.28)
    # arrow label
    # factors
    fx = 846
    s.text(fx, top - 6, "How to choose the right level", 14, TEAL, 700, ls=1.4, up=True)
    fy = top + 24
    for t, d in LADDER_FACTORS:
        s.rect(fx, fy, 282, 4, TURQ, rx=2)
        s.text(fx, fy + 30, t, 18, NAVY, 700, family="Inter Tight")
        e = s.para(fx, fy + 54, d, 15.5, 282, INK, 400, lh=1.3)
        fy = e + 22
    s.rect(fx, fy + 6, 282, 4, TURQ, rx=2)
    s.para(fx, fy + 40, LADDER_RULE, 19, 282, TEAL, 700, lh=1.3, family="Inter Tight")
    # band + footer
    by = top + 5 * rh + 4 * gap + 24
    s.rect(60, by, 1068, 76, "url(#g1)", rx=14)
    s.para(92, by + 33, "Human accountability stays at every level. A named person owns each AI use, can explain it and can stop it.", 19, 1010, "#FFFFFF", 600, lh=1.3)
    fy = H - 118
    s.rect(0, fy - 22, W, 140, "#F6F1E7")
    s.add(qr_matrix_path(60, fy - 4, 100))
    s.text(184, fy + 26, "Free to download and share", 17, NAVY, 700)
    s.text(184, fy + 52, URL_SHORT, 17, TEAL, 600)
    s.para(184, fy + 78, "A proposed Kuma Partners practical framework. Not scientifically validated and not legal advice. " + EDITION + ".", 14, 760, MUTED, 400, lh=1.3)
    s.add(kuma_logo_group(W - 60 - 150, fy + 28, 150, NAVY))
    return s.render(mm=(297, 420), title="The AI Delegation Ladder: five levels of AI autonomy",
                    desc="Infographic. Level 1 Assist: AI helps with part of the work. Level 2 Draft: AI prepares a proposed deliverable. Level 3 Recommend: AI compares options. Level 4 Act with approval: AI acts only after a person authorises the action. Level 5 Act within agreed limits: AI acts independently within permissions while people monitor and intervene. Human oversight and an example are shown for each level.")


# ---------------------------------------------------------------- infographic: the delegation loop
def _arrow(s, x1, y1, x2, y2, col=TEAL, w=5):
    import math
    ang = math.atan2(y2 - y1, x2 - x1)
    hx, hy = x2 - 14 * math.cos(ang), y2 - 14 * math.sin(ang)
    s.add(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{hx:.1f}" y2="{hy:.1f}" stroke="{col}" stroke-width="{w}" stroke-linecap="round"/>')
    px, py = -math.sin(ang), math.cos(ang)
    s.add(f'<polygon points="{x2:.1f},{y2:.1f} {hx + 9 * px:.1f},{hy + 9 * py:.1f} {hx - 9 * px:.1f},{hy - 9 * py:.1f}" fill="{col}"/>')


def loop_svg():
    W, H = 1400, 990
    s = Svg(W, H)
    s.add(f'<defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{NAVY}"/><stop offset="1" stop-color="{TEAL}"/></linearGradient></defs>')
    s.rect(0, 0, W, H, "#FFFFFF")
    s.rect(0, 0, W, 92, "url(#g1)")
    s.add(kuma_logo_group(56, 34, 190, "#FFFFFF"))
    s.text(W - 56, 58, "Executive resources", 16, "#BFE4E9", 600, "end", ls=1.8, up=True)
    s.text(56, 170, "The delegation loop", 52, NAVY, 700, family="Inter Tight")
    s.rect(56, 188, 100, 5, TURQ, rx=2.5)
    s.para(56, 232, "Unclear expectations can lead to rework and greater dependence on the leader. A better conversation can interrupt the pattern.", 20, 800, MUTED, 500, lh=1.35)
    cw, ch = 350, 196
    pos = [(56, 290), (466, 290), (466, 556), (56, 556)]
    for i, ((x, y), (t, d)) in enumerate(zip(pos, LOOP_STEPS), 1):
        s.rect(x, y, cw, ch, CREAM, rx=16, stroke="#E3D8C0", sw=1.5)
        s.add(f'<circle cx="{x + 44}" cy="{y + 46}" r="26" fill="url(#g1)"/>')
        s.text(x + 44, y + 56, str(i), 28, "#FFFFFF", 700, "middle", family="Inter Tight")
        s.para(x + 84, y + 40, t, 26, cw - 100, NAVY, 700, lh=1.15, family="Inter Tight")
        s.para(x + 26, y + 112, d, 18, cw - 52, INK, 400, lh=1.35)
    _arrow(s, 410, 388, 462, 388)
    _arrow(s, 641, 490, 641, 552)
    _arrow(s, 462, 654, 410, 654)
    _arrow(s, 231, 552, 231, 494)
    s.text(247, 530, "The pattern repeats", 15, MUTED, 600)
    # exit
    _arrow(s, 820, 388, 884, 388, TURQ, 5)
    s.text(852, 366, "Exit", 14, TEAL, 700, "middle", ls=1.2, up=True)
    px, py, pw, ph = 892, 290, 452, 462
    s.rect(px, py, pw, ph, MINT, rx=18, stroke=TURQ, sw=2.5)
    s.text(px + 28, py + 44, "A better conversation", 14, TEAL, 700, ls=1.4, up=True)
    s.text(px + 28, py + 92, "Break the loop", 36, NAVY, 700, family="Inter Tight")
    acts = [("Agree the outcome", "What good looks like, and by when."),
            ("Check understanding", "Ask for it in their own words."),
            ("Give authority", "What they can decide, and what comes back."),
            ("Review together", "A date, and room to adjust.")]
    yy = py + 132
    for a, d in acts:
        s.add(f'<circle cx="{px + 46}" cy="{yy + 22}" r="16" fill="{TEAL}"/><polyline points="{px + 38},{yy + 22} {px + 44},{yy + 28} {px + 55},{yy + 15}" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>')
        s.text(px + 76, yy + 20, a, 22, NAVY, 700, family="Inter Tight")
        s.text(px + 76, yy + 46, d, 16, INK, 400)
        yy += 78
    # band and caption
    s.rect(56, 790, W - 112, 66, "url(#g1)", rx=14)
    s.para(84, 830, LOOP_BREAK, 23, W - 170, "#FFFFFF", 600, lh=1.3)
    s.para(56, 888, LOOP_NOTE, 15, W - 112, MUTED, 400, lh=1.3)
    fy = H - 84
    s.rect(0, fy - 6, W, 90, CREAM)
    s.add(qr_matrix_path(56, fy - 2, 78))
    s.text(152, fy + 26, "Free to download and share", 16, NAVY, 700)
    s.text(152, fy + 50, URL_SHORT, 16, TEAL, 600)
    s.text(152, fy + 70, "Kuma Partners. " + EDITION + ".", 13, MUTED, 400)
    s.add(kuma_logo_group(W - 56 - 150, fy + 24, 150, NAVY))
    return s.render(mm=(297, 210), title="The delegation loop: unclear expectations and a better conversation",
                    desc="Diagram. A loop of four steps: 1 An unclear request, where the outcome, authority or limits are left implicit. 2 Different interpretations, where the colleague makes assumptions or waits for guidance. 3 Disappointment, where the result differs from what the leader expected. 4 More control, where the leader takes decisions back and the colleague waits. An arrow returns from step 4 to step 1. An exit leads to a better conversation: agree the outcome, check understanding, give authority and review together. A proposed coaching model, not a validated causal model.")


if __name__ == "__main__":
    out = ROOT / "tools/delegation-resource/_preview"
    out.mkdir(exist_ok=True)
    (out / "infographic.svg").write_text(infographic_svg(), encoding="utf-8")
    (out / "ladder.svg").write_text(ladder_svg(), encoding="utf-8")
    (out / "loop.svg").write_text(loop_svg(), encoding="utf-8")
    (out / "hero.svg").write_text(hero_svg(), encoding="utf-8")
    print("ok")
