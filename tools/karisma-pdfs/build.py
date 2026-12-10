#!/usr/bin/env python3
"""Builds the three Karisma toolkit PDFs from HTML sources.

Run from the repo root:  python3 tools/karisma-pdfs/build.py
Needs: python3, playwright (with Chromium) and pypdf.
Output: assets/resources/karisma/ (team workbook, facilitator's guide, 90-day commitment sheet).
Sources are written to tools/karisma-pdfs/src/ so they can be opened and edited in a browser.
The original Karisma workbook and the Necessary Endings infographic are never touched.
"""
import os, sys, html
from pathlib import Path
from playwright.sync_api import sync_playwright
from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject, TextStringObject

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "tools" / "karisma-pdfs" / "src"
OUT = ROOT / "assets" / "resources" / "karisma"
SRC.mkdir(parents=True, exist_ok=True)
URL = "https://www.kuma.partners/resources/karisma/2026-review-2027-plan/"
URL_SHORT = "kuma.partners/resources/karisma/2026-review-2027-plan/"
EDITION = "Edition December 2026"
FONT = "../../../assets/offsite-v2/fonts/inter-latin.woff2"
KARISMA_LOGO = "../../../assets/resources/karisma/karisma-logo.jpg"
KUMA_LOGO = "../../../assets/kuma-partners-logo.png"
QR = "../../../assets/resources/karisma/karisma-2026-review-2027-plan-qr-code.svg"

CSS = """
@font-face{font-family:"Inter";font-weight:100 900;src:url(%s) format("woff2")}
@page{size:A4;margin:0}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:11pt/1.45 "Inter",Arial,sans-serif;color:#242424;--p:8mm}
.pg{width:210mm;height:297mm;padding:15mm;position:relative;overflow:hidden;page-break-after:always;break-after:page;display:flex;flex-direction:column}
.pg:last-child{page-break-after:auto;break-after:auto}
.hd{display:flex;justify-content:space-between;align-items:center;border-bottom:.7pt solid #242424;padding-bottom:3mm;margin-bottom:5mm;flex:none}
.hd .k{width:14mm;height:14mm;display:block}
.hd .t{flex:1;padding-left:4mm;font-size:10.5pt;letter-spacing:.06em;text-transform:uppercase;color:#50504C;font-weight:500}
.hd .m{height:5.6mm;display:block}
.main{flex:1;min-height:0;display:flex;flex-direction:column}
.ft{flex:none;display:flex;justify-content:space-between;align-items:baseline;gap:6mm;font-size:8.5pt;color:#50504C;border-top:.6pt solid #c9c6bd;padding-top:2.5mm;margin-top:4mm}
.ft a{color:#50504C;text-decoration:underline}
.kick{font-size:10.5pt;letter-spacing:.1em;text-transform:uppercase;color:#50504C;font-weight:500;margin:0 0 1mm}
h1{font-size:25pt;line-height:1.05;letter-spacing:-.01em;margin:0 0 1.5mm;font-weight:800;text-transform:uppercase}
h2{font-size:13pt;margin:0 0 1.5mm;font-weight:750}
h3{font-size:11pt;margin:0 0 1mm;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
p{margin:0 0 2mm}
.lead{font-size:12.5pt;margin:0 0 3mm;color:#242424}
.hint{color:#50504C;font-size:10.5pt;margin:0 0 1.5mm}
.fields{display:flex;gap:6mm;margin:0 0 4mm}
.fields div{flex:1;font-size:10.5pt;color:#50504C}.fields i{display:block;border-bottom:.8pt solid #888;height:7mm}
.box{border:.8pt solid #242424;border-radius:2.5mm;padding:3.5mm 4mm}
.soft{background:#F0EDE2;border-color:#bdb9ad}
.cols{display:flex;gap:5mm}.cols>*{flex:1}
.ln{margin-top:1mm}.ln i{display:block;height:var(--p);border-bottom:.6pt solid #a9a597}
.note{font-size:10.5pt;color:#50504C;margin:2mm 0 0}
.gap{height:3.5mm;flex:none}
.cb{display:inline-block;width:4.2mm;height:4.2mm;border:.9pt solid #242424;border-radius:.8mm;vertical-align:-.9mm;margin-right:1.6mm}
.opt{display:inline-block;margin-right:7mm;font-weight:650}
.qr{display:flex;align-items:center;gap:4mm;font-size:10.5pt}
.qr img{width:24mm;height:24mm;background:#fff;display:block}
.qr p{margin:0;max-width:110mm}
table{border-collapse:collapse;width:100%%}
th,td{border:.7pt solid #a9a597;padding:2mm 2.5mm;text-align:left;vertical-align:top;font-size:10.5pt}
th{background:#F0EDE2;font-weight:700}
.g .row{display:grid;grid-template-columns:30mm 1fr;gap:3mm;padding:2.6mm 0;border-bottom:.6pt solid #c9c6bd}
.g .row:last-child{border-bottom:0}
.g .row b{font-weight:700;color:#242424}
.g ul{margin:0 0 2mm;padding-left:5mm}.g li{margin:0 0 1mm}
.tag{display:inline-block;border:.8pt solid #242424;border-radius:99px;padding:.4mm 3mm;font-weight:700;font-size:10.5pt;margin-right:2mm}
""" % FONT


def lines(n):
    return '<div class="ln">' + "<i></i>" * n + "</div>"


def page(doc_label, body, n, total, qr=False):
    ft = f'<div class="ft"><span>Karisma × Kuma Partners · {EDITION} · <a href="{URL}">{URL_SHORT}</a></span><span>{n} / {total}</span></div>'
    return (
        f'<section class="pg"><header class="hd"><img class="k" src="{KARISMA_LOGO}" alt="Karisma">'
        f'<span class="t">{html.escape(doc_label)}</span><img class="m" src="{KUMA_LOGO}" alt="Kuma Partners"></header>'
        f'<div class="main">{body}</div>{ft}</section>'
    )


def qrblock(text):
    return f'<div class="qr"><img src="{QR}" alt="QR code for the Karisma resource page"><p>{text} <a href="{URL}">{URL_SHORT}</a></p></div>'


def doc(title, lang_title, pages):
    return (
        f'<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>{html.escape(title)}</title>'
        f'<meta name="author" content="Kuma Partners"><meta name="description" content="{html.escape(lang_title)}">'
        f"<style>{CSS}</style></head><body>{''.join(pages)}</body></html>"
    )


# ---------- page bodies ----------
def p5_body(standalone=False):
    rows = "".join('<tr style="height:23mm"><td></td><td></td><td></td><td></td></tr>' for _ in range(3))
    reviews = (
        '<div class="fields" style="margin:0"><div>30-day review<i></i></div><div>60-day review<i></i></div><div>90-day review<i></i></div></div>'
    )
    rev = (
        f'<div class="cols" style="align-items:center;margin-top:4mm"><div style="flex:1">{reviews}</div>'
        f'<div class="qr" style="flex:none"><img src="{QR}" alt="QR code for the Karisma resource page"></div></div>'
        if standalone
        else f'<div style="margin-top:4mm">{reviews}</div>'
    )
    kick = "90-day commitment sheet" if standalone else "Team workbook · Page 5"
    return (
        f'<p class="kick">{kick}</p><h1>The first 90 days</h1>'
        '<p class="lead">A strategy is only useful when it changes what we do.</p>'
        '<p class="hint">Complete up to three rows. You do not need to fill all three if fewer priorities are agreed.</p>'
        f'<table><thead><tr><th style="width:44%">Priority</th><th style="width:28%">First action</th><th style="width:15%">Owner</th><th style="width:13%">By when</th></tr></thead><tbody>{rows}</tbody></table>'
        f"{rev}"
        '<div class="gap"></div><div class="box"><h3>What might prevent us from delivering these commitments?</h3>' + lines(3) + "</div>"
        '<div class="gap"></div><div class="box"><h3>What will we do if progress stalls?</h3>' + lines(3) + "</div>"
    )


def team_workbook():
    T = 6
    L = "Team workbook"
    pg = []
    # 1
    pg.append(page(L, (
        '<p class="kick">Team workbook · Page 1</p><h1>Our 2026 highs and lows</h1>'
        '<p class="lead">Look back before you look ahead.</p>'
        '<div class="fields"><div>Team<i></i></div><div>Date<i></i></div><div>Facilitator<i></i></div></div>'
        '<p class="hint" style="font-size:11pt;color:#242424">What worked? What did not? What gave us energy and what drained it?</p>'
        '<div class="cols"><div class="box"><h3 style="font-size:13pt">Highs</h3><p class="hint">Wins, progress and moments worth remembering.</p>' + lines(11) + '</div>'
        '<div class="box"><h3 style="font-size:13pt">Lows</h3><p class="hint">Setbacks, mistakes and difficult moments.</p>' + lines(11) + '</div></div>'
        '<div class="gap"></div><div class="box soft"><h3>What patterns do we notice?</h3><p class="hint">Which recurring pattern deserves our attention in 2027?</p>' + lines(4) + '</div>'
        '<p class="note">Personal reflections are optional. Keep them separate from shared business notes.</p>'
    ), 1, T))
    # 2
    pg.append(page(L, (
        '<p class="kick">Team workbook · Page 2</p><h1>Lessons we need to remember</h1>'
        '<p class="lead">What did 2026 teach us about our customers, our team and our business?</p>'
        '<div class="box"><h3>What we learnt</h3>' + lines(4) + '</div><div class="gap"></div>'
        '<div class="box"><h3>What we already knew and paid to learn again</h3>' + lines(4) + '</div><div class="gap"></div>'
        '<div class="box"><h3>What we will do differently</h3>' + lines(4) + '</div><div class="gap"></div>'
        '<div class="box soft"><h3>The one lesson we take into 2027</h3>' + lines(3) + '</div>'
        '<p class="note">Use evidence and specific examples. Describe what happened, not who is to blame.</p>'
    ), 2, T))
    # 3
    q = ["What are we continuing simply because we have always done it?", "What is consuming resources without creating sufficient value?", "What evidence would justify continuing?", "What could become possible if we stopped?"]
    pg.append(page(L, (
        '<p class="kick">Team workbook · Page 3</p><h1>What must end?</h1>'
        '<p class="lead">Not everything that brought us here will take us where we want to go.</p>'
        + "".join(f'<div class="box" style="margin-bottom:2.5mm;padding:2.5mm 4mm"><p style="margin:0;font-weight:650">{x}</p>{lines(2)}</div>' for x in q) +
        '<div class="box soft"><h3>Our decision</h3><p style="margin:1mm 0 2mm"><span class="opt"><span class="cb"></span>Stop</span><span class="opt"><span class="cb"></span>Reduce</span><span class="opt"><span class="cb"></span>Redesign</span><span class="opt"><span class="cb"></span>Continue</span></p>'
        '<p class="hint" style="margin:0">What exactly will change?</p>' + lines(2) +
        '<div class="fields" style="margin:3mm 0 0"><div>Owner<i></i></div><div>Decision date<i></i></div><div>Review date<i></i></div></div></div>'
        '<p class="note">Use a separate sheet for each major decision. Decisions about people need a fair process and appropriate advice.</p>'
    ), 3, T))
    # 4
    def panel(n):
        return (
            f'<div class="box" style="padding:2mm 4mm;margin-bottom:2mm"><div style="display:flex;align-items:center;gap:3mm"><span class="tag" style="margin:0">Priority {n}</span><span style="flex:1;border-bottom:.8pt solid #888;height:6.5mm"></span></div>'
            '<div class="fields" style="margin:1mm 0 0"><div style="flex:1">Desired outcome<i style="height:5.6mm"></i></div></div>'
            '<div class="fields" style="margin:1mm 0 0"><div style="flex:2">Measure and target<i style="height:5.6mm"></i></div><div>Deadline<i style="height:5.6mm"></i></div></div>'
            '<div class="fields" style="margin:1mm 0 0"><div>What will we deprioritise?<i style="height:5.6mm"></i></div></div>'
            '<div class="fields" style="margin:1mm 0 0"><div>Owner<i style="height:5.6mm"></i></div><div style="flex:1.6">First action and date<i style="height:5.6mm"></i></div></div></div>'
        )
    pg.append(page(L, (
        '<p class="kick">Team workbook · Page 4</p><h1>Our 2027 priorities</h1>'
        '<p class="lead" style="margin-bottom:1.5mm">If everything is a priority, nothing is.</p>'
        '<p class="hint" style="color:#242424;font-size:11pt;margin-bottom:2mm">Agree up to three priorities. For each, complete:</p>'
        + panel(1) + panel(2) + panel(3) +
        '<p class="note" style="margin-top:0"><i>Example: Reduce customer onboarding time from 10 to 5 days by 30 June. Owner: operations lead. First action: map the current process by 15 January.</i> Print extra copies of this page if you need more room.</p>'
    ), 4, T))
    # 5
    pg.append(page(L, p5_body(False), 5, T))
    # 6
    pg.append(page(L, (
        '<p class="kick">Team workbook · Page 6</p><h1>Dear future team</h1>'
        '<p class="lead">Imagine it is December 2027. Write a letter to the team you hope to have become.</p>'
        '<div class="box"><p style="font-weight:700;font-size:12pt;margin:0 0 1mm">Dear future team,</p><h3>We are proud that we…</h3>' + lines(4) + '</div><div class="gap"></div>'
        '<div class="box"><h3>The first step we agreed to take, and when…</h3>' + lines(3) + '</div><div class="gap"></div>'
        '<div class="box"><h3>When things get hard, remember…</h3>' + lines(3) + '</div>'
        '<div class="fields" style="margin:4mm 0 0"><div>Signed on behalf of the team<i></i></div><div style="flex:.55">Date<i></i></div></div>'
        '<div class="fields" style="margin:2mm 0 0"><div>Letter kept by<i></i></div><div style="flex:.55">Reopen on<i></i></div></div>'
        '<p class="note">Agree who keeps the letter and set a calendar reminder to read it together in December 2027.</p>'
        '<div style="margin-top:auto">' + qrblock("Scan to open the resource page, or visit") + "</div>"
    ), 6, T, qr=True))
    return doc("Team workbook: 2026 Review & 2027 Plan | Karisma × Kuma Partners", "Printable team workbook for a 120-minute leadership team review of 2026 and planning for 2027.", pg)


def commitment_sheet():
    pg = [page("90-day commitment sheet", p5_body(True), 1, 1, qr=True)]
    return doc("90-day commitment sheet: 2026 Review & 2027 Plan | Karisma × Kuma Partners", "One-page sheet to turn strategic priorities into first actions, owners and 30, 60 and 90 day reviews.", pg)


def guide_row(label, text):
    return f'<div class="row"><b>{label}</b><div>{text}</div></div>'


def facilitator_guide():
    T = 6
    L = "Facilitator’s guide"
    pg = []
    agenda = [("10", "Set the context", "Team workbook, introduction"), ("20", "Highs and lows", "Team workbook, page 1"), ("15", "Lessons learnt", "Team workbook, page 2"), ("10", "Break", ""), ("20", "Necessary Endings", "Team workbook, page 3"), ("30", "2027 strategic priorities", "Team workbook, page 4"), ("15", "Commitments and future team letter", "Team workbook, pages 5 and 6")]
    ag = "".join(f"<tr><td style='width:16mm'><b>{m}</b></td><td>{a}</td><td style='width:52mm'>{r}</td></tr>" for m, a, r in agenda)
    pg.append(page(L, (
        '<p class="kick">Before you start</p><h1 style="font-size:23pt">2026 Review &amp; 2027 Plan: facilitator’s guide</h1>'
        '<p class="lead">A 120-minute leadership team workshop</p>'
        '<div class="g">'
        '<p><b>Purpose.</b> Understand the year behind you, decide what needs to change and leave with up to three shared priorities and concrete commitments.</p>'
        '<p><b>Before the session.</b> Invite the relevant decision-makers. Share the purpose and agenda. Gather relevant customer, financial and operational facts. Print one team workbook per participant and one shared decision copy. Prepare pens, sticky notes, a board and a timer.</p>'
        '<p>Agree who can make decisions, who records them and what information stays in the room. Personal disclosure is voluntary. Explain any limits to confidentiality.</p>'
        '<p>For larger teams or unresolved conflict, allow additional time or seek independent facilitation.</p></div>'
        '<h2 style="margin-top:3mm">The 120 minutes at a glance</h2>'
        f'<table><thead><tr><th>Min</th><th>Agenda</th><th>Where to write</th></tr></thead><tbody>{ag}</tbody></table>'
        '<p class="note">Total: 120 minutes. The team workbook is a separate PDF (6 pages). The one-page 90-day commitment sheet repeats page 5 of the workbook.</p>'
    ), 1, T))

    def block(mins, name, ask, method, watch, out):
        return (f'<div class="g"><h2><span class="tag">{mins} min</span>{name}</h2>'
                + guide_row("Ask", ask) + guide_row("Method", method) + (guide_row("Watch for", watch) if watch else "") + guide_row("Output", out) + "</div>")
    pg.append(page(L, (
        '<p class="kick">Context and reflection · 30 minutes</p><h1 style="font-size:23pt">Context and reflection</h1>'
        + block(10, "Set the context", "What would make these two hours worthwhile?", "Explain purpose, confidentiality and voluntary sharing. Agree that everyone gets a voice and that the group challenges ideas rather than individuals.", "The leader setting the answer before others speak. Invite the leader to speak last.", "Shared purpose and working agreements.")
        + '<div class="gap"></div>'
        + block(20, "Highs and lows", "What surprised us most this year?", "7 minutes silent writing, 8 minutes sharing, 5 minutes clustering patterns. Separate facts from interpretations. Use team workbook, page 1.", "Recency bias and blame. Ask for examples across the year.", "Two or three recurring patterns.")
    ), 2, T))
    pg.append(page(L, (
        '<p class="kick">Lessons and break · 25 minutes</p><h1 style="font-size:23pt">Lessons and break</h1>'
        + block(15, "Lessons learnt", "What did we already know but pay to learn again?", "4 minutes individual reflection, 7 minutes discussion, 4 minutes choosing one lesson. Ask what evidence supports each interpretation. Use team workbook, page 2.", "Hindsight bias and vague lessons. Translate the chosen lesson into a behaviour or decision.", "One lesson and what the team will do differently.")
        + '<div class="gap"></div><div class="g"><h2><span class="tag">10 min</span>Break</h2><p>Give people space. Do not use the break to force informal agreement.</p></div>'
    ), 3, T))
    pg.append(page(L, (
        '<p class="kick">Necessary Endings · 20 minutes</p><h1 style="font-size:23pt">Necessary Endings</h1>'
        '<div class="g"><h2><span class="tag">20 min</span>What must end?</h2>'
        + guide_row("Ask", "What are we continuing that no longer deserves the same resources?")
        + guide_row("Method", "5 minutes silent identification, 8 minutes comparing evidence and opportunity costs, 7 minutes deciding what to stop, reduce, redesign or continue. Use the Necessary Endings resource as a reference, and team workbook, page 3.")
        + guide_row("Watch for", "Sunk-cost reasoning, false hope and premature decisions about people. Ask what evidence would justify continuing and what a credible review date would be.")
        + guide_row("Output", "At least one decision, or a named owner and date for gathering missing evidence.")
        + '</div><p>If a decision is beyond the group’s authority, record the escalation rather than pretending it is settled.</p>'
        '<p class="note">The Necessary Endings framework is adapted from Henry Cloud’s book Necessary Endings. The Kuma Partners leadership resource is an adaptation, not the book. Find it at <a href="https://www.kuma.partners/resources/necessary-endings/">kuma.partners/resources/necessary-endings/</a>.</p>'
    ), 4, T))
    pg.append(page(L, (
        '<p class="kick">Strategic priorities · 30 minutes</p><h1 style="font-size:23pt">Strategic priorities</h1>'
        + block(30, "2027 strategic priorities", "If we could achieve only three outcomes in 2027, which would matter most?", "5 minutes individual proposals, 10 minutes comparing impact and feasibility, 10 minutes selecting up to three, 5 minutes recording measures and owners. Ask what will be deprioritised to free capacity. Use team workbook, page 4.", "Too many priorities, vague measures and apparent agreement driven by hierarchy. Invite disagreement before closing.", "Up to three priorities with outcome, measure, deadline, owner and first action. If agreement is impossible, document the decision-maker and next decision date.")
    ), 5, T))
    pg.append(page(L, (
        '<p class="kick">Commitments and follow-up · 15 minutes</p><h1 style="font-size:23pt">Commitments and follow-up</h1>'
        + block(15, "Commitments and future team letter", "What will we do differently when we return to work?", "5 minutes writing the future team letter, 7 minutes agreeing first actions and owners, 3 minutes booking review dates. Use team workbook, pages 5 and 6, or the one-page 90-day commitment sheet.", None, "Shared letter, commitment sheet and calendar dates.")
        + '<div class="g" style="margin-top:3mm"><p><b>After the workshop.</b> Circulate agreed business decisions within two working days, not private reflections. At 30 days check first actions. At 60 days examine obstacles. At 90 days review outcomes and adjust priorities. Continue quarterly reviews. Reopen the letter in December 2027.</p>'
        '<p>If discussion becomes personal, pause and return to observable behaviour. Invite quieter participants without forcing them to speak. If serious conflict or sensitive personnel matters arise, defer to an appropriate process or independent facilitator.</p></div>'
        '<p class="note">Guide total: 120 minutes.</p>'
        '<div style="margin-top:auto">' + qrblock("Scan to open the resource page, or visit") + "</div>"
    ), 6, T, qr=True))
    return doc("Facilitator’s guide: 2026 Review & 2027 Plan | Karisma × Kuma Partners", "Guide for running a 120-minute leadership team review of 2026 and planning for 2027.", pg)


JOBS = [
    ("karisma-2026-review-2027-plan-team-workbook", team_workbook, 6),
    ("karisma-2026-review-2027-plan-facilitators-guide", facilitator_guide, 6),
    ("karisma-2026-review-2027-plan-90-day-commitment-sheet", commitment_sheet, 1),
]


def finish(path, title, subject, pages):
    r = PdfReader(str(path))
    w = PdfWriter(clone_from=r)
    w.add_metadata({"/Title": title, "/Author": "Kuma Partners", "/Subject": subject, "/Keywords": "Karisma, Kuma Partners, 2026 review, 2027 plan", "/Creator": "tools/karisma-pdfs/build.py", "/Producer": "Chromium via Playwright"})
    w._root_object[NameObject("/Lang")] = TextStringObject("en-GB")
    w._root_object[NameObject("/ViewerPreferences")] = w._root_object.get("/ViewerPreferences") or __import__("pypdf").generic.DictionaryObject()
    w._root_object["/ViewerPreferences"][NameObject("/DisplayDocTitle")] = __import__("pypdf").generic.BooleanObject(True)
    with open(path, "wb") as f:
        w.write(f)
    assert len(PdfReader(str(path)).pages) == pages, f"{path.name} page count"


def toolkit_assets():
    """Thumbnails for the download centre and the toolkit ZIP (five PDFs plus the QR files)."""
    import subprocess, tempfile, zipfile
    from PIL import Image
    for name, _fn, _n in JOBS:
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(["pdftoppm", "-r", "60", "-f", "1", "-l", "1", "-png", str(OUT / f"{name}.pdf"), f"{d}/t"], check=True, stderr=subprocess.DEVNULL)
            png = sorted(Path(d).glob("t-*.png"))[0]
            im = Image.open(png).convert("RGB")
            im = im.resize((240, round(im.height * 240 / im.width)), Image.LANCZOS)
            im.save(OUT / f"thumb-{name.replace('karisma-2026-review-2027-plan-', '')}.webp", quality=80, method=6)
    members = [
        (OUT / "karisma-2026-review-2027-plan-workbook.pdf", "karisma-2026-review-2027-plan-workbook.pdf"),
        (OUT / "karisma-2026-review-2027-plan-team-workbook.pdf", "karisma-2026-review-2027-plan-team-workbook.pdf"),
        (OUT / "karisma-2026-review-2027-plan-facilitators-guide.pdf", "karisma-2026-review-2027-plan-facilitators-guide.pdf"),
        (OUT / "karisma-2026-review-2027-plan-90-day-commitment-sheet.pdf", "karisma-2026-review-2027-plan-90-day-commitment-sheet.pdf"),
        (ROOT / "assets/resources/necessary-endings/necessary-endings-infographic-kuma-partners.pdf", "necessary-endings-infographic-kuma-partners.pdf"),
        (OUT / "karisma-2026-review-2027-plan-qr-code.png", "karisma-2026-review-2027-plan-qr-code.png"),
        (OUT / "karisma-2026-review-2027-plan-qr-code.svg", "karisma-2026-review-2027-plan-qr-code.svg"),
    ]
    z = OUT / "karisma-2026-review-2027-plan-toolkit.zip"
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
        for src, arc in members:
            zi = zipfile.ZipInfo(arc, date_time=(2026, 12, 10, 12, 0, 0))
            zi.compress_type = zipfile.ZIP_DEFLATED
            zi.external_attr = 0o644 << 16
            zf.writestr(zi, src.read_bytes())
    print("built", z.name, z.stat().st_size)


def main():
    problems = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, fn, pages in JOBS:
            html_text = fn()
            src = SRC / f"{name}.html"
            src.write_text(html_text, encoding="utf-8")
            pg = b.new_page()
            pg.goto(src.as_uri())
            pg.wait_for_timeout(600)
            over = pg.evaluate("""()=>[...document.querySelectorAll('.pg')].map((s,i)=>{const m=s.querySelector('.main');return [i+1,m.scrollHeight-m.clientHeight]}).filter(x=>x[1]>1)""")
            if over:
                problems.append((name, over))
            out = OUT / f"{name}.pdf"
            pg.pdf(path=str(out), width="210mm", height="297mm", print_background=True, prefer_css_page_size=True, tagged=True, outline=False)
            pg.close()
            title = pg_title = html_text.split("<title>")[1].split("</title>")[0].replace("&amp;", "&")
            finish(out, html.unescape(title), name, pages)
            print("built", out.name, out.stat().st_size)
        b.close()
    if problems:
        print("OVERFLOW", problems)
        sys.exit(1)
    toolkit_assets()


if __name__ == "__main__":
    main()
