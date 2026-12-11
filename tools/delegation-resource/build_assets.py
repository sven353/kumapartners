#!/usr/bin/env python3
"""Builds every downloadable for the Five Levels of Delegation resource.

Run from the repo root:  python3 tools/delegation-resource/build_assets.py
Needs: python3, playwright with Chromium, pypdf, Pillow, segno, fontTools with brotli, poppler (pdftoppm).
Output: assets/resources/five-levels-of-delegation/ and assets/og-five-levels-of-delegation.jpg
HTML sources for the two A4 PDFs are written to tools/delegation-resource/src/ so they can be edited in a browser.
"""
import html
import re
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from content import (LEVELS, LADDER, URL, URL_SHORT, EDITION, TITLE, PROMPTS, WORKSHOP_NOTE,  # noqa: E402
                     LOOP_CAPTION)
import art  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
from pypdf import PdfReader, PdfWriter  # noqa: E402
from pypdf.generic import NameObject, TextStringObject, BooleanObject, DictionaryObject  # noqa: E402
from PIL import Image  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets/resources/five-levels-of-delegation"
SRC = ROOT / "tools/delegation-resource/src"
OUT.mkdir(parents=True, exist_ok=True)
SRC.mkdir(parents=True, exist_ok=True)
FONT_REL = "../../../assets/offsite-v2/fonts/inter-latin.woff2"
TIGHT_REL = "../../../assets/offsite-v2/fonts/inter-tight-latin.woff2"
QR_REL = "../../../assets/resources/five-levels-of-delegation/five-levels-of-delegation-qr-code.svg"

NAME = {
    "inf": "five-levels-of-delegation-infographic",
    "lad": "ai-delegation-ladder",
    "agr": "executive-delegation-agreement-a4",
    "ws": "leadership-team-workshop-guide-a4",
    "loop": "delegation-communication-loop-kuma-partners",
}
KUMA_SVG = ""  # filled below


def kuma_inline(h_mm=5.2, fill="#10263B"):
    g = art.kuma_logo_group(0, 0, 8388, fill)
    return f'<svg class="logo" viewBox="0 0 8388 822" style="height:{h_mm}mm;width:auto" role="img" aria-label="Kuma Partners">{g}</svg>'


def finish_pdf(path, title, subject, pages):
    r = PdfReader(str(path))
    w = PdfWriter(clone_from=r)
    w.add_metadata({"/Title": title, "/Author": "Kuma Partners", "/Subject": subject,
                    "/Keywords": "five levels of delegation, AI delegation, executive delegation, Kuma Partners",
                    "/Creator": "tools/delegation-resource/build_assets.py", "/Producer": "Chromium via Playwright, pypdf"})
    w._root_object[NameObject("/Lang")] = TextStringObject("en-GB")
    vp = w._root_object.get("/ViewerPreferences") or DictionaryObject()
    w._root_object[NameObject("/ViewerPreferences")] = vp
    vp[NameObject("/DisplayDocTitle")] = BooleanObject(True)
    with open(path, "wb") as f:
        w.write(f)
    assert len(PdfReader(str(path)).pages) == pages, f"{path.name}: expected {pages} pages"


# ------------------------------------------------------------------ A4 documents
CSS = """
@font-face{font-family:"Inter";font-weight:100 900;src:url(%s) format("woff2")}
@font-face{font-family:"Inter Tight";font-weight:100 900;src:url(%s) format("woff2")}
@page{size:A4;margin:0}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:10.8pt/1.42 "Inter",Arial,sans-serif;color:#2B3642}
.pg{width:210mm;height:297mm;padding:15mm;position:relative;overflow:hidden;break-after:page;display:flex;flex-direction:column}
.pg:last-child{break-after:auto}
.hd{display:flex;justify-content:space-between;align-items:center;border-bottom:.8pt solid #10263B;padding-bottom:3mm;margin-bottom:5mm;flex:none}
.hd .t{font-size:9.5pt;letter-spacing:.1em;text-transform:uppercase;color:#136073;font-weight:700}
.main{flex:1;min-height:0;display:flex;flex-direction:column}
.ft{flex:none;display:flex;justify-content:space-between;align-items:baseline;gap:6mm;font-size:8.5pt;color:#4C5A66;border-top:.6pt solid #cdd6da;padding-top:2.5mm;margin-top:4mm}
.ft a{color:#136073;text-decoration:underline}
h1{font:700 25pt/1.05 "Inter Tight","Inter",sans-serif;letter-spacing:-.015em;margin:0 0 2mm;color:#10263B}
h2{font:700 13.5pt/1.2 "Inter Tight","Inter",sans-serif;margin:0 0 1.5mm;color:#10263B}
h3{font-size:10.5pt;margin:0 0 1mm;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#136073}
p{margin:0 0 2mm}
.lead{font-size:12pt;color:#2B3642;margin:0 0 3.5mm}
.small{font-size:10.5pt;color:#4C5A66}
.box{border:.8pt solid #10263B;border-radius:2.5mm;padding:3.5mm 4mm}
.soft{background:#E4EFED;border-color:#9fc3c8}
.cream{background:#F6F1E7;border-color:#d8cfb8}
.cols{display:flex;gap:5mm}.cols>*{flex:1}
.ln{margin-top:1mm}.ln i{display:block;height:6.4mm;border-bottom:.6pt solid #9aa8b0}
.fields{display:flex;gap:6mm;margin:0 0 4mm}.fields div{flex:1;font-size:10.5pt;color:#4C5A66}.fields i{display:block;border-bottom:.8pt solid #6b7a85;height:7mm}
.cb{display:inline-block;width:4.2mm;height:4.2mm;border:.9pt solid #10263B;border-radius:.8mm;vertical-align:-.9mm;margin-right:1.8mm}
.opt{display:flex;gap:2mm;align-items:baseline;margin:0 0 1.6mm}
.opt b{color:#10263B}
table{border-collapse:collapse;width:100%%}
th,td{border:.7pt solid #9aa8b0;padding:1.5mm 2.5mm;text-align:left;vertical-align:top;font-size:10.5pt}
th{background:#E4EFED;font-weight:700;color:#10263B}
.qr{display:flex;align-items:center;gap:4mm;font-size:10.5pt}
.qr img{width:18mm;height:18mm;background:#fff;display:block}
.qr p{margin:0;max-width:120mm}
.band{background:linear-gradient(135deg,#10263B,#136073);color:#fff;border-radius:2.5mm;padding:3.5mm 4.5mm;font-weight:600}
.band *{color:#fff}
.min{display:inline-block;min-width:16mm;padding:.5mm 2.5mm;border-radius:99px;background:#10263B;color:#fff;font-weight:700;font-size:10pt;text-align:center;margin-right:2mm}
.blk{border:.8pt solid #9aa8b0;border-radius:2.5mm;padding:3.2mm 4mm;margin-bottom:3.2mm}
.blk h2{display:flex;align-items:baseline;gap:2mm;margin-bottom:1.5mm}
.blk dl{margin:0;display:grid;grid-template-columns:24mm 1fr;gap:1mm 3mm}
.blk dt{font-weight:700;color:#136073;font-size:9.5pt;text-transform:uppercase;letter-spacing:.06em;padding-top:.4mm}
.blk dd{margin:0}
ul.t{margin:0 0 2mm;padding-left:5mm}ul.t li{margin:0 0 1mm}
.logo{display:block}
""" % (FONT_REL, TIGHT_REL)


def page(label, body, n, total):
    ft = f'<div class="ft"><span>Kuma Partners · {EDITION} · <a href="{URL}">{URL_SHORT}</a></span><span>{n} / {total}</span></div>'
    return (f'<section class="pg"><header class="hd">{kuma_inline()}<span class="t">{html.escape(label)}</span></header>'
            f'<div class="main">{body}</div>{ft}</section>')


def doc(title, desc, pages):
    return (f'<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>{html.escape(title)}</title>'
            f'<meta name="author" content="Kuma Partners"><meta name="description" content="{html.escape(desc)}">'
            f'<style>{CSS}</style></head><body>{"".join(pages)}</body></html>')


def lines(n):
    return '<div class="ln">' + "<i></i>" * n + "</div>"


def qrblock(text):
    return f'<div class="qr"><img src="{QR_REL}" alt="QR code for the Five Levels of Delegation resource page"><p>{text} <a href="{URL}">{URL_SHORT}</a></p></div>'


def agreement():
    levels = "".join(f'<div class="opt"><span class="cb"></span><span><b>{L["n"]} {L["name"]}</b>: {html.escape(L["line"])}</span></div>' for L in LEVELS)
    ai = ['<div class="opt"><span class="cb"></span><span><b>No AI</b></span></div>'] + [
        f'<div class="opt"><span class="cb"></span><span><b>{L["n"]} {html.escape(L["name"])}</b></span></div>' for L in LADDER]
    prompts = "".join(f'<div><b>{html.escape(t)}</b>: {html.escape(q)}</div>' for t, q in PROMPTS)
    p1 = f'''
<p class="small" style="margin-bottom:1mm">Worksheet</p>
<h1>Executive delegation agreement</h1>
<p class="lead">Agree who decides what, within which limits, with which AI support. Complete it together and keep a copy each. This is the blank worksheet. The decision tool on the web page can produce a personalised version.</p>
<div class="fields"><div>Delegated by<i></i></div><div>Named decision-maker<i></i></div></div>
<h2>1. Responsibility and why it matters</h2>
{lines(2)}
<h2 style="margin-top:3mm">2. Agreed outcome and deadline</h2>
{lines(1)}
<h2 style="margin-top:3mm">3. Success indicators</h2>
{lines(1)}
<h2 style="margin-top:3mm">4. Human delegation level</h2>
<p class="small" style="margin-bottom:2mm">Tick one. The level belongs to this responsibility, not to the person.</p>
{levels}
<h2 style="margin-top:3mm">5. Decisions retained and decisions transferred</h2>
<div class="cols"><div><p class="small" style="margin-bottom:0">Decisions retained by the leader</p>{lines(3)}</div><div><p class="small" style="margin-bottom:0">Decisions transferred</p>{lines(3)}</div></div>
<h2 style="margin-top:3mm">6. Resources and support</h2>
<p class="small" style="margin-bottom:0">Time, budget, information, people and coaching.</p>
{lines(2)}
'''
    p2 = f'''
<h2>7. AI level, or no AI</h2>
<p class="small" style="margin-bottom:2mm">Tick the highest level of the AI Delegation Ladder you allow. This is separate from the human level above.</p>
<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:0 4mm">{"".join(ai)}</div>
<h2 style="margin-top:2mm">8. Approved tools and data</h2>
{lines(1)}
<h2 style="margin-top:2mm">9. Actions requiring approval</h2>
<p class="small" style="margin-bottom:0">Who approves which specific action before it happens? Who can stop an AI workflow?</p>
{lines(1)}
<h2 style="margin-top:2mm">10. Escalation triggers</h2>
<p class="small" style="margin-bottom:0">For example: the outcome or deadline is at risk, a limit would be exceeded, an AI output cannot be verified, or something unexpected happens.</p>
{lines(1)}
<h2 style="margin-top:2mm">11. Review date</h2>
<div class="fields" style="margin-bottom:2mm"><div>First review<i></i></div><div>Then every<i></i></div></div>
<h2>12. The colleague\u2019s understanding, in their own words</h2>
{lines(2)}
<h2 style="margin-top:2mm">13. Unresolved questions</h2>
{lines(1)}
<div class="box soft" style="margin-top:1mm;padding:2.5mm 3.5mm"><h3>Before you question performance, ask yourself</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:1mm 5mm;font-size:9pt;line-height:1.3">{prompts}</div></div>
<div class="fields" style="margin-top:3mm"><div>Agreed by (leader)<i></i></div><div>Agreed by (colleague)<i></i></div><div style="flex:.6">Date<i></i></div></div>
<p class="small" style="margin:0 0 1mm;font-size:9pt">Ultimate accountability stays with the leader who delegates. The colleague is accountable for decisions within their authority. AI supports the work and does not hold accountability.</p>
{qrblock("Guidance, the decision tool and the other resources:")}
'''
    return doc("Executive delegation agreement | Kuma Partners", "A printable worksheet to agree delegation level, decision authority, AI use, approvals, escalation triggers and a review date.",
               [page("Executive delegation agreement", p1, 1, 2), page("Executive delegation agreement", p2, 2, 2)])


def workshop():
    blocks = [
        ("0 to 10", "10 minutes", "A delegation that did not work",
         "Start from a real experience, not from theory.",
         ["Working alone, each person identifies a recent delegation that did not work.", "Write three short answers: what was unclear, what authority was missing and what support was available."],
         "What did I assume the other person knew?",
         "One honest example per person."),
        ("10 to 20", "10 minutes", "Request and understanding",
         "See how far a request can travel from what was meant.",
         ["In pairs, compare the original request with what the recipient understood.", "Avoid naming or blaming absent colleagues. Talk about the request, not the person."],
         "Where did the request and the understanding part company?",
         "Two or three common gaps."),
        ("20 to 30", "10 minutes", "The two frameworks",
         "Share the vocabulary: five human levels and a separate AI ladder.",
         ["Show the A3 infographic and read the five levels aloud.", "Show the AI Delegation Ladder. Make the point that the two decisions are separate: what a colleague may decide and how much freedom AI has to act."],
         "Which level do we use most by default?",
         "A shared vocabulary."),
        ("30 to 45", "15 minutes", "Choose a real responsibility",
         "Apply the frameworks to one live example per pair.",
         ["Each pair chooses one real responsibility.", "Use the decision tool on the web page to agree the human level and the AI level. Check consequences, reversibility, reliability, confidentiality and your ability to monitor and stop the system."],
         "If the AI is wrong, who notices, and how fast?",
         "A human level, an AI level and a named decision-maker."),
        ("45 to 55", "10 minutes", "Agreement and conversation",
         "Turn the choice into an agreement and practise saying it.",
         ["Complete the Executive delegation agreement.", "Practise the conversation. The colleague describes their understanding in their own words, and the leader invites disagreement."],
         "What would you need from me to make this work?",
         "A draft agreement and a rehearsed conversation."),
        ("55 to 60", "5 minutes", "Commitments",
         "Leave with owners and dates.",
         ["Each participant names one conversation they will hold.", "Agree a review date, ideally within 30 days."],
         "What will be different in a month if this works?",
         "Commitments and a review date."),
    ]

    def blk(t, mins, name, aim, how, ask, out):
        li = "".join(f"<li>{html.escape(x)}</li>" for x in how)
        return (f'<div class="blk"><h2><span class="min">{html.escape(t)}</span>{html.escape(name)}</h2><dl>'
                f'<dt>Aim</dt><dd>{html.escape(aim)}</dd><dt>How</dt><dd><ul class="t" style="margin:0">{li}</ul></dd>'
                f'<dt>Ask</dt><dd>{html.escape(ask)}</dd><dt>Output</dt><dd>{html.escape(out)}</dd></dl></div>')

    glance = "".join(f"<tr><td>{html.escape(t)}</td><td>{html.escape(n)}</td><td>{html.escape(o)}</td></tr>" for t, _m, n, _a, _h, _q, o in blocks)
    p1 = f'''
<p class="small" style="margin-bottom:1mm">Facilitator's guide</p>
<h1>Leadership team workshop</h1>
<p class="lead" style="margin-bottom:2.5mm">Sixty minutes for an executive team. The team leaves with one real arrangement changed: the human level, the AI level and the conversation to hold next.</p>
<div class="cols">
 <div class="box soft"><h3>Who</h3><p style="margin:0">An executive team of 4 to 10 people, with the CEO in the room.</p></div>
 <div class="box soft"><h3>You need</h3><p style="margin:0">The A3 infographic and ladder, one agreement per pair, access to the decision tool on the web page, pens and a timer.</p></div>
</div>
<h2 style="margin-top:3mm">Before you start</h2>
<ul class="t">
<li>Ask each person to think of one recent delegation that did not go as hoped.</li>
<li>Print the two A3 sheets and one agreement per pair. Share the link: <a href="{URL}">{URL_SHORT}</a>.</li>
<li>Agree with the CEO that no one will be labelled. The level belongs to the responsibility, and Level 5 is not the aim.</li>
<li>If the room will discuss AI in recruitment, evaluation, money or regulated work, invite your data protection or compliance contact.</li>
</ul>
<h2 style="margin-top:3mm">The hour at a glance</h2>
<table><thead><tr><th style="width:24mm">Minutes</th><th>Step</th><th>Output</th></tr></thead><tbody>{glance}</tbody></table>
<p class="small" style="margin:2mm 0 0">Total: 60 minutes. The agenda is on pages 2 and 3. Facilitator notes and commitments are on page 4.</p>
<div class="box cream" style="margin-top:2.5mm;padding:2.5mm 4mm"><h3>Facilitator note</h3><p style="margin:0">''' + html.escape(WORKSHOP_NOTE) + f'''</p></div>
'''
    p2 = "<h2 style=\"margin-bottom:2mm\">Agenda, part one</h2>" + "".join(blk(*b) for b in blocks[:3])
    p3 = "<h2 style=\"margin-bottom:2mm\">Agenda, part two</h2>" + "".join(blk(*b) for b in blocks[3:])
    prompts = "".join(f'<tr><td style="width:32mm"><b>{html.escape(t)}</b></td><td>{html.escape(q)}</td></tr>' for t, q in PROMPTS)
    crow = "".join('<tr style="height:12mm"><td></td><td></td><td></td></tr>' for _ in range(5))
    p4 = f'''
<h2>Before you question performance, ask yourself</h2>
<table><tbody>{prompts}</tbody></table>
<p class="small" style="margin:2mm 0 0">If any answer is no, start with a conversation rather than a judgement. If expectations and support are clear but performance remains poor, address capability, workload or conduct fairly and directly.</p>
<h2 style="margin-top:5mm">Commitments and review</h2>
<table><thead><tr><th>The conversation I will hold</th><th style="width:40mm">With whom</th><th style="width:32mm">By when</th></tr></thead><tbody>{crow}</tbody></table>
<div class="fields" style="margin-top:4mm"><div>First review date<i></i></div><div>Notes sent by<i></i></div></div>
<div class="box cream" style="margin-bottom:4mm"><h3>Watch for</h3><ul class="t" style="margin:0">
<li>Everything lands on Level 5. Ask about risk and reversibility.</li>
<li>AI used as a reason to leave accountability unclear. Name the person.</li>
<li>Clarity treated as the only cause. Explore capability, resources and conflicting priorities too.</li>
<li>People being described as beginners or experts. Bring it back to the specific responsibility.</li></ul></div>
{qrblock("Resources and the decision tool:")}
'''
    return doc("Leadership team workshop: facilitator's guide | Kuma Partners", "A 60-minute facilitator's guide for executive teams on the five levels of delegation and AI support.",
               [page("Leadership team workshop", p1, 1, 4), page("Leadership team workshop", p2, 2, 4), page("Leadership team workshop", p3, 3, 4), page("Leadership team workshop", p4, 4, 4)])


# ------------------------------------------------------------------ OG image
def og_html():
    s = art.Svg(560, 990)
    art.stair(s, 280, 110, step=160)
    stair = s.render(font_embed=False, title="", desc="").replace(' role="img" aria-labelledby="t d"', "")
    return f'''<!doctype html><meta charset="utf-8"><style>
@font-face{{font-family:"Inter Tight";font-weight:100 900;src:url({TIGHT_REL.replace("../../../","/home/claude/sven353/kumapartners/")}) format("woff2")}}
@font-face{{font-family:"Inter";font-weight:100 900;src:url({FONT_REL.replace("../../../","/home/claude/sven353/kumapartners/")}) format("woff2")}}
html,body{{margin:0}}body{{width:1200px;height:630px;overflow:hidden;background:linear-gradient(135deg,#10263B,#136073);font-family:Inter,sans-serif;color:#fff;position:relative}}
.t{{position:absolute;left:64px;top:150px;width:640px}}
.k{{font-size:20px;letter-spacing:.14em;text-transform:uppercase;color:#BFE4E9;font-weight:600;margin:0 0 18px}}
h1{{font:700 68px/1.04 "Inter Tight",sans-serif;letter-spacing:-.02em;margin:0 0 22px}}
.s{{font-size:25px;line-height:1.35;color:#E9EEF2;margin:0}}
.l{{position:absolute;left:64px;top:56px;width:210px}}
.a{{position:absolute;right:90px;top:20px;width:340px}}.a svg{{width:340px;height:auto;display:block}}
</style><div class="l">{kuma_inline(h_mm=0).replace('style="height:0mm;width:auto"','style="width:210px;height:auto"').replace("#10263B","#FFFFFF")}</div>
<div class="t"><p class="k">Executive resources</p><h1>Five levels of delegation in the age of AI</h1><p class="s">Decision authority, autonomous teams and the right AI support at each level.</p></div>
<div class="a">{stair}</div>'''


def main():
    from art import infographic_svg, ladder_svg, loop_svg, write_qr
    write_qr(OUT)

    inf = infographic_svg()
    lad = ladder_svg()
    (OUT / f"{NAME['inf']}.svg").write_text(inf, encoding="utf-8")
    (OUT / f"{NAME['lad']}.svg").write_text(lad, encoding="utf-8")
    loop = loop_svg()
    (OUT / f"{NAME['loop']}.svg").write_text(loop, encoding="utf-8")

    docs = {NAME["agr"]: agreement(), NAME["ws"]: workshop()}
    for n, h in docs.items():
        (SRC / f"{n}.html").write_text(h, encoding="utf-8")
    problems = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        # A3 infographics: PDF (vector) and PNG (3x)
        for key, svg, title in (("inf", inf, "Five Levels of Delegation in the Age of AI: infographic"), ("lad", lad, "The AI Delegation Ladder: infographic")):
            page_ = b.new_page(viewport={"width": 1188, "height": 1680}, device_scale_factor=3)
            page_.set_content(f'<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>{html.escape(title)}</title><style>@page{{size:297mm 420mm;margin:0}}html,body{{margin:0}}svg{{display:block;width:297mm;height:420mm}}</style></head><body>{svg}</body></html>')
            page_.wait_for_timeout(700)
            page_.evaluate("()=>{const s=document.querySelector('svg');s.style.width='1188px';s.style.height='1680px'}")
            page_.screenshot(path=str(OUT / f"{NAME[key]}.png"), full_page=False, clip={"x": 0, "y": 0, "width": 1188, "height": 1680})
            page_.evaluate("()=>{const s=document.querySelector('svg');s.style.width='297mm';s.style.height='420mm'}")
            pdf = OUT / (NAME[key] + ("-a3.pdf"))
            page_.pdf(path=str(pdf), width="297mm", height="420mm", print_background=True, prefer_css_page_size=True, tagged=True)
            page_.close()
            finish_pdf(pdf, title, "A3 printable infographic", 1)
        # delegation loop: A4 landscape PDF (vector) and PNG (3x)
        lp = b.new_page(viewport={"width": 1400, "height": 990}, device_scale_factor=3)
        ltitle = "The delegation loop: unclear expectations and a better conversation"
        lp.set_content(f'<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>{html.escape(ltitle)}</title><style>@page{{size:297mm 210mm;margin:0}}html,body{{margin:0}}svg{{display:block;width:297mm;height:210mm}}</style></head><body>{loop}</body></html>')
        lp.wait_for_timeout(700)
        lp.evaluate("()=>{const s=document.querySelector('svg');s.style.width='1400px';s.style.height='990px'}")
        lp.screenshot(path=str(OUT / f"{NAME['loop']}.png"), full_page=False, clip={"x": 0, "y": 0, "width": 1400, "height": 990})
        lp.evaluate("()=>{const s=document.querySelector('svg');s.style.width='297mm';s.style.height='210mm'}")
        lpdf = OUT / f"{NAME['loop']}.pdf"
        lp.pdf(path=str(lpdf), width="297mm", height="210mm", print_background=True, prefer_css_page_size=True, tagged=True)
        lp.close()
        finish_pdf(lpdf, ltitle, "A4 landscape diagram", 1)
        # A4 documents
        for n, h in docs.items():
            pg = b.new_page()
            pg.goto((SRC / f"{n}.html").as_uri())
            pg.wait_for_timeout(700)
            over = pg.evaluate("""()=>[...document.querySelectorAll('.pg')].map((s,i)=>{const m=s.querySelector('.main');return [i+1,m.scrollHeight-m.clientHeight]}).filter(x=>x[1]>1)""")
            if over:
                problems.append((n, over))
            pdf = OUT / f"{n}.pdf"
            pg.pdf(path=str(pdf), width="210mm", height="297mm", print_background=True, prefer_css_page_size=True, tagged=True, outline=False)
            title = re.search(r"<title>(.*?)</title>", h).group(1)
            finish_pdf(pdf, html.unescape(title), n, 2 if n == NAME["agr"] else 4)
            pg.close()
        # OG image
        og = b.new_page(viewport={"width": 1200, "height": 630})
        og.set_content(og_html())
        og.wait_for_timeout(700)
        og.screenshot(path="/tmp/og.png")
        og.close()
        b.close()
    Image.open("/tmp/og.png").convert("RGB").save(ROOT / "assets/og-five-levels-of-delegation.jpg", quality=88, optimize=True)
    if problems:
        print("OVERFLOW", problems)
        sys.exit(1)

    # thumbnails from page 1 of each PDF
    thumbs = {"thumb-infographic.webp": OUT / f"{NAME['inf']}-a3.pdf", "thumb-ladder.webp": OUT / f"{NAME['lad']}-a3.pdf",
              "thumb-loop.webp": OUT / f"{NAME['loop']}.pdf", "thumb-agreement.webp": OUT / f"{NAME['agr']}.pdf", "thumb-workshop.webp": OUT / f"{NAME['ws']}.pdf"}
    for t, src in thumbs.items():
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(["pdftoppm", "-r", "50", "-f", "1", "-l", "1", "-png", str(src), f"{d}/t"], check=True, stderr=subprocess.DEVNULL)
            im = Image.open(sorted(Path(d).glob("t-*.png"))[0]).convert("RGB")
            im = im.resize((240, round(im.height * 240 / im.width)), Image.LANCZOS)
            im.save(OUT / t, quality=80, method=6)

    # web display versions of the two infographics (1188 x 1680, readable on the page, linked to the full PNG)
    for key, out in (("inf", "five-levels-of-delegation-infographic-web.webp"), ("lad", "ai-delegation-ladder-infographic-web.webp")):
        with Image.open(OUT / f"{NAME[key]}.png") as im:
            im.convert("RGB").resize((1188, 1680), Image.LANCZOS).save(OUT / out, quality=82, method=6)

    with Image.open(OUT / f"{NAME['loop']}.png") as im:
        im.convert("RGB").resize((1400, 990), Image.LANCZOS).save(OUT / f"{NAME['loop']}-web.webp", quality=84, method=6)

    # resource pack
    readme = ("Five Levels of Delegation in the Age of AI: resource pack\n"
              "Kuma Partners · " + EDITION + "\n\n"
              "1. five-levels-of-delegation-infographic-a3.pdf (PNG and SVG versions included)\n"
              "2. ai-delegation-ladder-a3.pdf (PNG and SVG versions included)\n"
              "3. executive-delegation-agreement-a4.pdf\n"
              "4. leadership-team-workshop-guide-a4.pdf\n"
              "5. delegation-communication-loop-kuma-partners (A4 PDF, PNG and SVG)\n"
              "QR code (PNG and SVG) always links to " + URL + "\n\n"
              "Free to use and share with attribution to Kuma Partners. The frameworks are practical decision aids. The human model is a Kuma Partners adaptation of established decision-authority thinking and the AI ladder is a proposed Kuma Partners framework. Neither is a validated assessment and neither is legal advice.\n")
    members = [(OUT / f, f) for f in (
        f"{NAME['inf']}-a3.pdf", f"{NAME['inf']}.png", f"{NAME['inf']}.svg",
        f"{NAME['lad']}-a3.pdf", f"{NAME['lad']}.png", f"{NAME['lad']}.svg",
        f"{NAME['agr']}.pdf", f"{NAME['ws']}.pdf",
        f"{NAME['loop']}.pdf", f"{NAME['loop']}.png", f"{NAME['loop']}.svg",
        "five-levels-of-delegation-qr-code.png", "five-levels-of-delegation-qr-code.svg")]
    z = OUT / "five-levels-of-delegation-resource-pack.zip"
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
        for src, arc in [(None, "README.txt")] + members:
            zi = zipfile.ZipInfo(arc, date_time=(2026, 12, 11, 12, 0, 0))
            zi.compress_type = zipfile.ZIP_DEFLATED
            zi.external_attr = 0o644 << 16
            zf.writestr(zi, readme.encode() if src is None else src.read_bytes())
    for f in sorted(OUT.iterdir()):
        print(f"{f.stat().st_size:>9}  {f.name}")


if __name__ == "__main__":
    main()
