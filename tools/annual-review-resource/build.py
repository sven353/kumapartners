#!/usr/bin/env python3
"""Builds the Kuma Partners annual review and planning toolkit: five PDFs, previews, QR codes, ZIP.

Run from the repo root:  python3 tools/annual-review-resource/build.py
Needs: python3, playwright (with Chromium) and pypdf.
Output: assets/resources/annual-review-and-planning/.
Sources are written to tools/annual-review-resource/src/ so they can be opened and edited in a browser.
The Necessary Endings infographic is copied under its new name and never modified.
"""
import os, sys, html
from pathlib import Path
from playwright.sync_api import sync_playwright
from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject, TextStringObject

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "tools" / "annual-review-resource" / "src"
OUT = ROOT / "assets" / "resources" / "annual-review-and-planning"
SRC.mkdir(parents=True, exist_ok=True)
URL = "https://www.kuma.partners/resources/annual-review-and-planning/"
URL_SHORT = "kuma.partners/resources/annual-review-and-planning/"
EDITION = "Edition December 2026"
FONT = "../../../assets/offsite-v2/fonts/inter-latin.woff2"
KUMA_LOGO = "../../../assets/kuma-partners-logo.png"
QR = "../../../assets/resources/annual-review-and-planning/kuma-partners-annual-review-and-planning-qr-code.svg"

CSS = """
@font-face{font-family:"Inter";font-weight:100 900;src:url(%s) format("woff2")}
@page{size:A4;margin:0}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:11pt/1.45 "Inter",Arial,sans-serif;color:#10263B;--p:8mm}
.pg{width:210mm;height:297mm;padding:15mm;position:relative;overflow:hidden;page-break-after:always;break-after:page;display:flex;flex-direction:column}
.pg:last-child{page-break-after:auto;break-after:auto}
.hd{display:flex;justify-content:space-between;align-items:center;border-bottom:1.2pt solid #136073;padding-bottom:3mm;margin-bottom:5mm;flex:none}
.hd .t{flex:1;text-align:right;font-size:10.5pt;letter-spacing:.06em;text-transform:uppercase;color:#4C5A66;font-weight:500}
.hd .m{height:6.4mm;display:block}
.main{flex:1;min-height:0;display:flex;flex-direction:column}
.ft{flex:none;display:flex;justify-content:space-between;align-items:baseline;gap:6mm;font-size:8.5pt;color:#4C5A66;border-top:.6pt solid #C3D2D6;padding-top:2.5mm;margin-top:4mm}
.ft a{color:#4C5A66;text-decoration:underline}
.kick{font-size:10.5pt;letter-spacing:.1em;text-transform:uppercase;color:#4C5A66;font-weight:500;margin:0 0 1mm}
h1{font-size:25pt;line-height:1.05;letter-spacing:-.01em;margin:0 0 1.5mm;font-weight:800;text-transform:uppercase}
h2{font-size:13pt;margin:0 0 1.5mm;font-weight:750}
h3{font-size:11pt;margin:0 0 1mm;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
p{margin:0 0 2mm}
.lead{font-size:12.5pt;margin:0 0 3mm;color:#10263B}
.hint{color:#4C5A66;font-size:10.5pt;margin:0 0 1.5mm}
.fields{display:flex;gap:6mm;margin:0 0 4mm}
.fields div{flex:1;font-size:10.5pt;color:#4C5A66}.fields i{display:block;border-bottom:.8pt solid #6E8590;height:7mm}
.box{border:.8pt solid #10263B;border-radius:2.5mm;padding:3.5mm 4mm}
.soft{background:#E4EFED;border-color:#9FB8BD}
.cols{display:flex;gap:5mm}.cols>*{flex:1}
.ln{margin-top:1mm}.ln i{display:block;height:var(--p);border-bottom:.6pt solid #8CA3AB}
.note{font-size:10.5pt;color:#4C5A66;margin:2mm 0 0}
.gap{height:3.5mm;flex:none}
.cb{display:inline-block;width:4.2mm;height:4.2mm;border:.9pt solid #10263B;border-radius:.8mm;vertical-align:-.9mm;margin-right:1.6mm}
.opt{display:inline-block;margin-right:7mm;font-weight:650}
.qr{display:flex;align-items:center;gap:4mm;font-size:10.5pt}
.qr img{width:24mm;height:24mm;background:#fff;display:block}
.qr p{margin:0;max-width:110mm}
table{border-collapse:collapse;width:100%%}
th,td{border:.7pt solid #8CA3AB;padding:2mm 2.5mm;text-align:left;vertical-align:top;font-size:10.5pt}
th{background:#E4EFED;font-weight:700}
.g .row{display:grid;grid-template-columns:30mm 1fr;gap:3mm;padding:2.6mm 0;border-bottom:.6pt solid #C3D2D6}
.g .row:last-child{border-bottom:0}
.g .row b{font-weight:700;color:#10263B}
.g ul{margin:0 0 2mm;padding-left:5mm}.g li{margin:0 0 1mm}
.tag{display:inline-block;border:.8pt solid #10263B;border-radius:99px;padding:.4mm 3mm;font-weight:700;font-size:10.5pt;margin-right:2mm}
""" % FONT


def lines(n):
    return '<div class="ln">' + "<i></i>" * n + "</div>"


def page(doc_label, body, n, total, qr=False, compact=False):
    ft = f'<div class="ft"><span>Kuma Partners · {EDITION} · <a href="{URL}">{URL_SHORT}</a></span><span>{n} / {total}</span></div>'
    return (
        f'<section class="pg{" cp" if compact else ""}"><header class="hd"><img class="m" src="{KUMA_LOGO}" alt="Kuma Partners">'
        f'<span class="t">{html.escape(doc_label)}</span></header>'
        f'<div class="main">{body}</div>{ft}</section>'
    )


def qrblock(text):
    return f'<div class="qr"><img src="{QR}" alt="QR code that opens the Kuma Partners annual review and planning page"><p>{text} <a href="{URL}">{URL_SHORT}</a></p></div>'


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
        f'<div class="qr" style="flex:none"><img src="{QR}" alt="QR code that opens the Kuma Partners annual review and planning page"></div></div>'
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
        '<p class="hint" style="font-size:11pt;color:#10263B">What worked? What did not? What gave us energy and what drained it?</p>'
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
            f'<div class="box" style="padding:2mm 4mm;margin-bottom:2mm"><div style="display:flex;align-items:center;gap:3mm"><span class="tag" style="margin:0">Priority {n}</span><span style="flex:1;border-bottom:.8pt solid #6E8590;height:6.5mm"></span></div>'
            '<div class="fields" style="margin:1mm 0 0"><div style="flex:1">Desired outcome<i style="height:5.6mm"></i></div></div>'
            '<div class="fields" style="margin:1mm 0 0"><div style="flex:2">Measure and target<i style="height:5.6mm"></i></div><div>Deadline<i style="height:5.6mm"></i></div></div>'
            '<div class="fields" style="margin:1mm 0 0"><div>What will we deprioritise?<i style="height:5.6mm"></i></div></div>'
            '<div class="fields" style="margin:1mm 0 0"><div>Owner<i style="height:5.6mm"></i></div><div style="flex:1.6">First action and date<i style="height:5.6mm"></i></div></div></div>'
        )
    pg.append(page(L, (
        '<p class="kick">Team workbook · Page 4</p><h1>Our 2027 priorities</h1>'
        '<p class="lead" style="margin-bottom:1.5mm">If everything is a priority, nothing is.</p>'
        '<p class="hint" style="color:#10263B;font-size:11pt;margin-bottom:2mm">Agree up to three priorities. For each, complete:</p>'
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
    return doc("Team workbook: 2026 Review & 2027 Plan | Kuma Partners", "Printable team workbook for a 120-minute leadership team review of 2026 and planning for 2027.", pg)


def commitment_sheet():
    pg = [page("90-day commitment sheet", p5_body(True), 1, 1, qr=True)]
    return doc("90-day commitment sheet: 2026 Review & 2027 Plan | Kuma Partners", "One-page sheet to turn strategic priorities into first actions, owners and 30, 60 and 90 day reviews.", pg)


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
        '<p class="note">Total: 120 minutes. The team workbook is a separate PDF (6 pages). The one-page 90-day commitment sheet repeats page 5 of the workbook. An optional 12 to 15 minute personal letter exercise follows the workshop (page 6).</p>'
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
        '<p class="kick">Priorities and commitments · 45 minutes</p><h1 style="font-size:23pt">Priorities and commitments</h1>'
        + block(30, "2027 strategic priorities", "If we could achieve only three outcomes in 2027, which would matter most?", "5 minutes individual proposals, 10 minutes comparing impact and feasibility, 10 minutes selecting up to three, 5 minutes recording measures and owners. Ask what will be deprioritised to free capacity. Use team workbook, page 4.", "Too many priorities, vague measures and apparent agreement driven by hierarchy. Invite disagreement before closing.", "Up to three priorities with outcome, measure, deadline, owner and first action. If agreement is impossible, document the decision-maker and next decision date.")
        + '<div class="gap"></div>'
        + block(15, "Commitments and future team letter", "What will we do differently when we return to work?", "5 minutes writing the future team letter, 7 minutes agreeing first actions and owners, 3 minutes booking review dates. Use team workbook, pages 5 and 6, or the one-page 90-day commitment sheet.", None, "Shared letter, commitment sheet and calendar dates.")
        + '<div style="margin-top:auto">' + qrblock("Scan to open the resource page, or visit") + "</div>"
    ), 5, T, qr=True))
    pg.append(page(L, (
        '<p class="kick">Optional personal exercise · 12 to 15 minutes</p><h1 style="font-size:23pt">A letter to your future self</h1>'
        '<p class="note" style="margin:0 0 2mm">Page 4 of the personal review workbook. Individual and private. It is separate from the team letter and from the 90-day commitments. The 120-minute agenda has no spare 12 to 15 minutes, so run it after the workshop (about 135 minutes in total) or as individual follow-up. It does not replace any agenda item.</p>'
        '<div class="g"><p><b>Link to Step 3.</b> Look back at the priorities and ambitions you identified in Step 3. Which three outcomes would make the coming year particularly meaningful to you? You can use those ambitions in your letter, but you do not have to repeat everything you have already written. The letter is more personal than the planning worksheet. It is an opportunity to express what those ambitions mean to you and how you want to approach the year ahead.</p>'
        '<p><b>Facilitator introduction.</b></p></div>'
        '<div class="box soft" style="font-size:10pt;line-height:1.4"><p style="margin:0 0 1.5mm">“We have spent time looking back at the past year and thinking about what we want from the next one. For this final exercise, I would like you to put the planning mindset aside for a moment.</p>'
        '<p style="margin:0 0 1.5mm">Imagine that it is December 2027 and you are opening a letter you wrote to yourself today. What would you like to remind yourself of? What are you proud of? What promises do you want to make to yourself?</p>'
        '<p style="margin:0 0 1.5mm">Choose three things you would genuinely love to celebrate a year from now. Make them specific enough that you will recognise whether you have achieved them or made meaningful progress.</p>'
        '<p style="margin:0 0 1.5mm">And finally, write yourself a few words of encouragement. Something you might need to hear, regardless of how the year unfolds.</p>'
        '<p style="margin:0">This letter is yours. You do not need to share it with anyone.”</p></div>'
        '<div class="g" style="margin-top:2mm"><p><b>Facilitation notes.</b></p><ul style="font-size:10pt;line-height:1.35;margin:0 0 1mm">'
        '<li>Create a quiet environment and allow participants to write privately.</li><li>Do not require anyone to share their letter. Do not collect, photograph, transmit or store letters.</li>'
        '<li>Avoid interrupting the exercise.</li><li>Encourage meaningful outcomes rather than impressive ones. Remind participants that circumstances and priorities can change.</li>'
        '<li>Invite participants to keep the letter somewhere safe and to set a calendar reminder for December 2027.</li></ul></div>'
        + '<div class="g" style="margin-top:3mm"><p><b>After the workshop.</b> Circulate agreed business decisions within two working days, not private reflections. At 30 days check first actions. At 60 days examine obstacles. At 90 days review outcomes and adjust priorities. Continue quarterly reviews. Reopen the letter in December 2027.</p>'
        '<p>If discussion becomes personal, pause and return to observable behaviour. Invite quieter participants without forcing them to speak. If serious conflict or sensitive personnel matters arise, defer to an appropriate process or independent facilitator.</p></div>'
        '<p class="note">Guide total: 120 minutes, plus the optional 12 to 15 minute personal exercise.</p>'
    ), 6, T))
    return doc("Facilitator’s guide: 2026 Review & 2027 Plan | Kuma Partners", "Guide for running a 120-minute leadership team review of 2026 and planning for 2027.", pg)



def mark_lines(n):
    return '<div class="ml">' + '<div class="mr"><i></i><b></b></div>' * n + '</div>'


def letter_page():
    """Step 4: a personal letter to the future self. Stationery feel: white, ink text, light lines, tinted outcomes area."""
    def sec(n, title, prompt, body):
        return (f'<div class="lsec"><div class="lsh"><span>{n}</span><h3>{title}</h3></div><p class="lpr">{prompt}</p>{body}</div>')
    outs = "".join(f'<div class="loi"><b>{n}</b><div>{lines(2)}</div></div>' for n in ("01", "02", "03"))
    return (
        '<div class="lt" style="--p:5.8mm">'
        '<p class="kick">Step 4 · A letter to your future self</p><div class="lhd"><h1>Dear me</h1><p class="lsub">To be opened in December 2027</p></div>'
        '<p class="lintro" style="margin-bottom:2.5mm">Imagine yourself reading this letter a year from now. Take a moment to recognise how far you have come, make a few promises to yourself and leave yourself a message of encouragement. Write from the heart, as you would to someone you deeply care about.</p>'
        '<p class="lsal">Dear future me,</p>'
        + sec("01", "What I am proud of", "Looking back at 2026, I want you to remember everything you achieved, everything you overcame and how much you grew…", lines(4))
        + sec("02", "My promises to you", "As I look ahead to 2027, these are the promises I want to make to you. This is what I want to change, protect and make time for…", lines(3)
              + '<div class="lout"><h4>Three things I hope to celebrate with you</h4><p class="lpr" style="margin:0 0 .5mm">By December 2027, I hope we can look back and say…</p>' + outs
              + '<p class="lhint">Be specific. How will you know you have achieved each one?</p></div>')
        + sec("03", "What I want you to remember", "Whatever this year has brought you, there is something I want you to know…", lines(4))
        + '<div class="lclose"><p class="lsal" style="margin:0 0 1mm">With love,</p><div class="fields" style="margin:0"><div style="flex:1.5">Signature<i style="height:6mm"></i></div><div>Date written<i style="height:6mm"></i></div></div></div>'
        '<div class="lgift"><h4>A small gift to your future self</h4><p>Keep this letter somewhere safe and set a reminder to open it in December 2027. You don\'t have to achieve everything you planned to be proud of the person you have become.</p></div>'
        '</div>')


def personal_workbook():
    T = 4
    L = "2026 review and 2027 plan"
    pg = []
    pg.append(page(L, (
        '<div class="box soft" style="display:flex;align-items:center;gap:6mm;padding:3mm 4mm;margin-bottom:5mm"><div style="flex:1"><h3 style="margin:0">2026 review and 2027 plan</h3><p class="hint" style="margin:0">Your year in four steps.</p></div><div style="flex:.8;font-size:10pt;color:#4C5A66">Name<i style="display:block;border-bottom:.8pt solid #6E8590;height:6mm"></i></div></div>'
        '<p class="kick">Step 1 · Look back at 2026</p><h1>Highs and lows</h1>'
        '<p class="lead" style="font-size:11pt">Go month by month, January to December. Every high, then every low. Big and small, no filtering. Then mark each circle: + it gave you energy, − it drained you.</p>'
        '<div class="cols"><div class="box" style="padding:3mm 3.5mm"><h3 style="font-size:11pt">Highs <span class="hint" style="font-weight:400;text-transform:none;letter-spacing:0">Wins, firsts, moments to remember</span></h3>' + mark_lines(14) + '</div>'
        '<div class="box" style="padding:3mm 3.5mm"><h3 style="font-size:11pt">Lows <span class="hint" style="font-weight:400;text-transform:none;letter-spacing:0">Losses, mistakes, hard moments</span></h3>' + mark_lines(14) + '</div></div>'
        '<div class="gap"></div><div class="box soft"><h3 style="font-size:11pt">What I take away <span class="hint" style="font-weight:400;text-transform:none;letter-spacing:0">After your table. What surprised me. What I will change.</span></h3>' + lines(2) + '</div>'
    ), 1, T))
    pg.append(page(L, (
        '<p class="kick">Step 2 · What 2026 taught me</p><h1>Lessons</h1>'
        '<p class="lead" style="font-size:11pt">Read your two lists again. What did 2026 teach you? Short lines are fine. Look for the lesson you already knew and paid for again.</p>'
        '<div class="box"><h3>This year taught me that… <span class="hint" style="font-weight:400;text-transform:none;letter-spacing:0">About me. About people. About the business.</span></h3>' + lines(8) + '</div><div class="gap"></div>'
        '<div class="box soft"><h3>The one lesson I take into 2027 <span class="hint" style="font-weight:400;text-transform:none;letter-spacing:0">Choose one from your list.</span></h3>' + lines(3) + '</div><div class="gap"></div>'
        '<div class="box"><h3>What I heard <span class="hint" style="font-weight:400;text-transform:none;letter-spacing:0">From colleagues, friends, family or your team.</span></h3>' + lines(5) + '</div>'
    ), 2, T))
    areas = [("Business", "Company, work, money", "e.g. 1M EUR revenue by 30 June"), ("Relationships", "Partner, family, friends, team", "e.g. a trip with my dad by May"),
             ("Health", "Body, energy, sleep, rest", "e.g. run 3 times a week from January"), ("Mind", "Learning, peace, who I become", "e.g. one book a month, all year"),
             ("Time and freedom", "How I live, who owns my days", "e.g. no calls on Fridays from March")]
    rows = "".join(f'<div class="box" style="display:flex;gap:5mm;padding:2.5mm 4mm;margin-bottom:2mm"><div style="flex:.9"><h3 style="margin:0">{a}</h3><p class="hint" style="margin:0;font-size:9.5pt">{b}</p><p class="hint" style="margin:0;font-size:9pt"><i>{c}</i></p></div><div style="flex:1.2">{lines(2)}</div></div>' for a, b, c in areas)
    pg.append(page(L, (
        '<div style="--p:7mm"><p class="kick">Step 3 · Plan 2027</p><h1>My 2027</h1>'
        '<p class="lead" style="font-size:11pt">What has to happen for 2027 to be a win? One per area is enough, three at most. Write what, and by when.</p>'
        + rows +
        '<div class="box soft" style="margin-top:3mm"><h3>My big audacious goal for 2027</h3><p class="hint">One goal. One sentence. The one that scares me a little, and the one I say out loud.</p>' + lines(2) +
        '<p style="margin:3mm 0 0"><b>The cost of not changing.</b> <span class="hint">What happens if 2027 looks exactly like 2026?</span></p>' + lines(2) + '</div></div>'
    ), 3, T))
    pg.append(page("2026 Review & 2027 Plan", letter_page(), 4, T, compact=True))
    return doc("2026 Review & 2027 Plan workbook | Kuma Partners", "Four-page personal year-end review workbook: highs and lows, lessons, 2027 plan and a letter to December 2027.", pg)


JOBS = [
    ("kuma-partners-2026-review-2027-plan-workbook", personal_workbook, 4),
    ("kuma-partners-2027-leadership-team-workbook", team_workbook, 6),
    ("kuma-partners-annual-planning-facilitators-guide", facilitator_guide, 6),
    ("kuma-partners-90-day-commitment-sheet", commitment_sheet, 1),
]
EXTRA_CSS = """

.lt .ln{margin-top:0}.lt .ln i{border-bottom:.45pt solid #B7C6CC}
.cp{padding:12mm 15mm}.cp .hd{margin-bottom:3mm}.cp .ft{margin-top:2mm}.lhd{display:flex;align-items:baseline;gap:5mm;margin:0 0 2mm}.lt h1{font-size:21pt;margin:0}.lsub{font-size:11pt;font-weight:300;font-style:italic;color:#136073;margin:0!important}
.lintro{font-size:9.6pt;line-height:1.38;margin:0 0 1mm;color:#10263B}
.lsal{font-size:13pt;font-weight:300;font-style:italic;color:#136073;margin:0 0 1mm}
.lsec{margin:0 0 1.6mm}.lsh{display:flex;align-items:baseline;gap:2.5mm;border-bottom:.8pt solid #74BCCD;padding-bottom:.6mm}
.lsh span{font-size:9pt;font-weight:600;color:#136073;letter-spacing:.08em}.lsh h3{margin:0;font-size:10.5pt}
.lpr{font-size:9.3pt;font-style:italic;font-weight:300;color:#4C5A66;margin:1mm 0 0}
.lout{background:#EEF6F8;border:.6pt solid #74BCCD;border-radius:2.5mm;padding:1.8mm 3.5mm 1.4mm;margin-top:2mm}
.lout h4{margin:0 0 .4mm;font-size:10.5pt;font-weight:600;color:#10263B}
.loi{display:flex;gap:3mm;align-items:flex-start}.loi b{font-size:9pt;font-weight:600;color:#136073;padding-top:3mm;width:5mm}.loi>div{flex:1}
.loi .ln i{border-bottom:.45pt solid #8FB6C0}
.lhint{font-size:8.6pt;color:#4C5A66;margin:1mm 0 0}
.lclose{margin-top:1mm}.lgift{margin-top:2.5mm;border-top:.6pt solid #B7C6CC;padding-top:1.6mm;text-align:center}
.lgift h4{margin:0 0 .5mm;font-size:10pt;font-weight:600;color:#136073}.lgift p{margin:0 0 .6mm;font-size:9.2pt;font-weight:300;color:#10263B}
.ml .mr{display:flex;align-items:flex-end;gap:2mm;height:7.6mm;border-bottom:.6pt solid #8CA3AB}.ml .mr i{flex:1}.ml .mr b{width:4mm;height:4mm;border:.8pt solid #6E8590;border-radius:50%;margin-bottom:1mm}
"""
NE_SRC = ROOT / "assets/resources/necessary-endings/necessary-endings-infographic-kuma-partners"
NE_NAME = "kuma-partners-necessary-endings-infographic"
QR_NAME = "kuma-partners-annual-review-and-planning-qr-code"
ZIP_NAME = "kuma-partners-2026-review-2027-planning-toolkit.zip"

README = """Kuma Partners 2026 review and 2027 planning toolkit
=====================================================

Free resources for individuals, CEOs and leadership teams. Edition December 2026.
Online: https://www.kuma.partners/resources/annual-review-and-planning/

Contents
1. kuma-partners-2026-review-2027-plan-workbook.pdf (4 pages, A4): personal review. 45 to 60 minutes.
2. kuma-partners-2027-leadership-team-workbook.pdf (6 pages, A4): team exercises and decisions.
3. kuma-partners-annual-planning-facilitators-guide.pdf (6 pages, A4): a 120-minute leadership workshop.
4. kuma-partners-90-day-commitment-sheet.pdf (1 page, A4): first actions, owners and reviews.
5. kuma-partners-necessary-endings-infographic.pdf (A3): deciding what to stop.
6. kuma-partners-annual-review-and-planning-qr-code.png and .svg: a QR code to the online resource.

Print the workbooks at 100 per cent on A4. Your answers stay with you: nothing on the web page collects them.

The Necessary Endings framework is adapted from Henry Cloud's book Necessary Endings.
Kuma Partners, www.kuma.partners
"""


def make_qr():
    import segno
    url = URL
    q = segno.make(url, error="m", micro=False)
    q.save(OUT / f"{QR_NAME}.svg", scale=10, border=4, dark="#10263B", light="#FFFFFF", xmldecl=False, svgns=True, svgclass=None, lineclass=None, omitsize=False)
    q.save(OUT / f"{QR_NAME}.png", scale=16, border=4, dark="#10263B", light="#FFFFFF")


PREVIEW_PAGES = (4,)  # step 4 only; pages 1 to 3 are unchanged since the first edition


def previews():
    import subprocess, tempfile
    from PIL import Image
    pdf = OUT / "kuma-partners-2026-review-2027-plan-workbook.pdf"
    for n in PREVIEW_PAGES:
        for w, dpi in ((480, 60), (1100, 140)):
            with tempfile.TemporaryDirectory() as d:
                subprocess.run(["pdftoppm", "-r", str(dpi), "-f", str(n), "-l", str(n), "-png", str(pdf), f"{d}/t"], check=True, stderr=subprocess.DEVNULL)
                im = Image.open(sorted(Path(d).glob("t-*.png"))[0]).convert("RGB")
                im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
                im.save(OUT / f"annual-review-workbook-page-{n}-{w}.webp", quality=80, method=6)


def finish(path, title, subject, pages):
    r = PdfReader(str(path))
    w = PdfWriter(clone_from=r)
    w.add_metadata({"/Title": title, "/Author": "Kuma Partners", "/Subject": subject, "/Keywords": "2026 year-end review, 2027 annual planning, leadership team workshop, 90-day action plan, Kuma Partners", "/Creator": "tools/annual-review-resource/build.py", "/Producer": "Chromium via Playwright"})
    from pypdf.generic import DictionaryObject, BooleanObject
    w._root_object[NameObject("/Lang")] = TextStringObject("en-GB")
    vp = w._root_object.get("/ViewerPreferences") or DictionaryObject()
    w._root_object[NameObject("/ViewerPreferences")] = vp
    vp[NameObject("/DisplayDocTitle")] = BooleanObject(True)
    with open(path, "wb") as f:
        w.write(f)
    assert len(PdfReader(str(path)).pages) == pages, f"{path.name} page count"



NE_ALT = "Infographic: Necessary Endings, the strategic discipline of knowing what to stop. Why prune, a five-step process, false hope or realistic hope, responding to behaviour rather than labels, and four closing questions. Kuma Partners."
NE_TEXT = """Kuma Partners. Necessary Endings. The strategic discipline of knowing what to stop. Inspired by Henry Cloud's Necessary Endings. Adapted for executive leadership. Executive intervention for moments when leadership gets stuck. Prune, create space, grow.
Why prune? Growth requires pruning. Three reasons to let go. Good, but no longer a priority: creates value, but prevents investment in more important opportunities. Struggling despite support: shows no credible path to improvement despite sustained effort. No longer viable: has reached the end of its useful life. Not everything you need to stop is failing.
A five-step process for necessary endings. From awareness to deliberate action.
01 Understand. Why do we need to stop? Growth requires deliberate choices about where we invest our limited resources.
02 Diagnose. What are we holding on to? People: are we the right people in the right roles? Processes: are they creating value or merely activity? Projects: do they still serve our strategy? Relationships: do they support or undermine progress?
03 Distinguish. Is there evidence that things can improve? Separate wishful thinking from credible progress.
04 Respond. What is the appropriate response? Invest, set limits or protect.
05 Act. What will we stop, and what will we enable? Decide what ends, who owns the decision and when it happens.
False hope or realistic hope? Be honest about whether change is likely, and look for evidence. False hope: perhaps things will change. Promises without action. Repeated problems without learning. No meaningful progress. No credible recovery plan. Realistic hope: there is evidence that change is possible. Observable changes in behaviour. Evidence of progress. Ownership and commitment. A credible plan with milestones. What evidence would justify continuing?
Respond to behaviour, not labels. Adapted from Henry Cloud's framework. Focus on observable behaviour rather than fixed judgements about individuals. Receptive behaviour: accepts feedback and takes responsibility. Invest and develop. Defensive behaviour: repeatedly rejects feedback or avoids responsibility. Set limits and consequences. Harmful behaviour: repeatedly misleads, manipulates or undermines others. Protect and establish boundaries.
What needs to end for something better to begin? Stop: what will we stop doing? Release: what resources will this free up? Enable: what becomes possible as a result? Commit: who will take responsibility, and by when?
Inspired by Necessary Endings by Dr Henry Cloud. Adapted for executive leadership by Kuma Partners. kuma.partners/resources/necessary-endings/"""


def ne_pdf(browser):
    """A3 PDF of the Necessary Endings infographic with a real text layer (invisible, selectable, searchable) and metadata."""
    img = "../../../assets/resources/necessary-endings/" + NE_SRC.name + ".png"
    h = ('<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>Necessary Endings: a practical leadership guide | Kuma Partners</title>'
         '<style>@page{size:297mm 420mm;margin:0}html,body{margin:0}.pg{width:297mm;height:420mm;position:relative;overflow:hidden}'
         '.pg img{width:297mm;height:420mm;display:block}.tx{position:absolute;left:0;top:0;width:297mm;height:420mm;overflow:hidden;color:rgba(0,0,0,0);font:3pt/1.2 Arial,sans-serif}.tx p{margin:0}</style></head><body>'
         f'<div class="pg"><img src="{img}" alt="{html.escape(NE_ALT)}"><div class="tx">'
         + "".join(f"<p>{html.escape(l)}</p>" for l in NE_TEXT.split("\n")) + "</div></div></body></html>")
    src = SRC / (NE_NAME + ".html")
    src.write_text(h, encoding="utf-8")
    pg = browser.new_page()
    pg.goto(src.as_uri())
    pg.wait_for_timeout(500)
    out = OUT / (NE_NAME + ".pdf")
    pg.pdf(path=str(out), width="297mm", height="420mm", print_background=True, prefer_css_page_size=True, tagged=True, outline=False)
    pg.close()
    finish(out, "Necessary Endings: a practical leadership guide | Kuma Partners", "Necessary Endings infographic, A3. Inspired by Henry Cloud's Necessary Endings, adapted for executive leadership by Kuma Partners.", 1)
    print("built", out.name, out.stat().st_size)


def toolkit_assets():
    import subprocess, tempfile, zipfile, shutil
    from PIL import Image
    for name, _fn, _n in JOBS:
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(["pdftoppm", "-r", "60", "-f", "1", "-l", "1", "-png", str(OUT / f"{name}.pdf"), f"{d}/t"], check=True, stderr=subprocess.DEVNULL)
            im = Image.open(sorted(Path(d).glob("t-*.png"))[0]).convert("RGB")
            im = im.resize((240, round(im.height * 240 / im.width)), Image.LANCZOS)
            im.save(OUT / f"thumb-{name.replace('kuma-partners-', '')}.webp", quality=80, method=6)
    # the Necessary Endings infographic is already a Kuma Partners work: copy under its new name
    shutil.copyfile(f"{NE_SRC}.png", OUT / f"{NE_NAME}.png")
    for w in (560, 840):
        shutil.copyfile(f"{NE_SRC}-{w}.webp", OUT / f"{NE_NAME}-{w}.webp")
    members = [(OUT / f"{n}.pdf", f"{n}.pdf") for n, _f, _p in JOBS] + [
        (OUT / f"{NE_NAME}.pdf", f"{NE_NAME}.pdf"), (OUT / f"{QR_NAME}.png", f"{QR_NAME}.png"), (OUT / f"{QR_NAME}.svg", f"{QR_NAME}.svg")]
    z = OUT / ZIP_NAME
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
        for arc, data in [("README.txt", README.encode("utf-8"))] + [(a, s.read_bytes()) for s, a in members]:
            zi = zipfile.ZipInfo(arc, date_time=(2026, 12, 12, 12, 0, 0))
            zi.compress_type = zipfile.ZIP_DEFLATED
            zi.external_attr = 0o644 << 16
            zf.writestr(zi, data)
    print("built", z.name, z.stat().st_size)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    make_qr()
    problems = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, fn, pages in JOBS:
            html_text = fn().replace("</style>", EXTRA_CSS + "</style>", 1)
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
            title = html_text.split("<title>")[1].split("</title>")[0].replace("&amp;", "&")
            finish(out, html.unescape(title), name, pages)
            print("built", out.name, out.stat().st_size)
        ne_pdf(b)
        b.close()
    if problems:
        print("OVERFLOW", problems)
        sys.exit(1)
    previews()
    toolkit_assets()


if __name__ == "__main__":
    main()
