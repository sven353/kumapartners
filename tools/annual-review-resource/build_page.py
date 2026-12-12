#!/usr/bin/env python3
"""Generates resources/annual-review-and-planning/index.html.

Run after build.py:  python3 tools/annual-review-resource/build_page.py
Edition text lives in EDITION below, so the yearly update is one block plus the PDFs.
The site header, footer, dialogs and cookie notice are lifted from the Necessary Endings page so they stay identical.
Page counts and file sizes are read from the real files.
"""
import html
import json
from pathlib import Path
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[2]
A = ROOT / "assets/resources/annual-review-and-planning"
OUT = ROOT / "resources/annual-review-and-planning/index.html"
NE = (ROOT / "resources/necessary-endings/index.html").read_text(encoding="utf-8")

# ---- yearly edition block: change this each December, rebuild the PDFs and run this script
EDITION = {"review": "2026", "plan": "2027", "label": "2026 Review & 2027 Plan", "updated": "December 2026", "iso": "2026-12-12"}
URL = "https://www.kuma.partners/resources/annual-review-and-planning/"
BASE = "/assets/resources/annual-review-and-planning/"
SEO_TITLE = "2026 Year-End Review & 2027 Planning Workbook | Kuma Partners"
DESC = "Free year-end review and annual planning toolkit for individuals, CEOs and leadership teams. Download practical workbooks, a facilitator's guide and a 90-day action plan."
OG = "https://www.kuma.partners/assets/og-annual-review-and-planning.jpg"
N = {
    "personal": "kuma-partners-2026-review-2027-plan-workbook.pdf",
    "team": "kuma-partners-2027-leadership-team-workbook.pdf",
    "guide": "kuma-partners-annual-planning-facilitators-guide.pdf",
    "sheet": "kuma-partners-90-day-commitment-sheet.pdf",
    "ne_pdf": "kuma-partners-necessary-endings-infographic.pdf",
    "ne_png": "kuma-partners-necessary-endings-infographic.png",
    "zip": "kuma-partners-2026-review-2027-planning-toolkit.zip",
    "qr_png": "kuma-partners-annual-review-and-planning-qr-code.png",
    "qr_svg": "kuma-partners-annual-review-and-planning-qr-code.svg",
}


def esc(s):
    return html.escape(s, quote=True)


def size(name):
    b = (A / name).stat().st_size
    return f"{b / 1024:.0f} KB" if b < 1024 * 1024 else f"{b / 1024 / 1024:.1f} MB"


def pages(name):
    return len(PdfReader(str(A / name)).pages)


P = {k: pages(v) for k, v in N.items() if v.endswith(".pdf")}
assert P["personal"] == 4 and P["team"] == 6 and P["guide"] == 6 and P["sheet"] == 1 and P["ne_pdf"] == 1, P

shell_top = NE[NE.index('<body'):NE.index('<main')].replace('<body class="res">', '<body class="res ar">', 1)
shell_bottom = NE[NE.index('<footer class="sec dark foot">'):NE.index('<script src="/index-v2.js"')]

steps = [
    (1, "Highs and lows", "Go month by month. Record your highs and lows and mark what gave you energy (+) or drained it (−). What patterns do you notice?",
     "Workbook page 1: Highs and lows. Two lists, highs on the left and lows on the right, each line with a circle to mark energy or drain, and a box for what I take away."),
    (2, "Lessons", "What did 2026 teach you about yourself, other people and the business? Which lesson did you already know and pay for again? Choose one to carry forward.",
     "Workbook page 2: Lessons. Space for what this year taught me, the one lesson I take into 2027, and what I heard."),
    (3, "My 2027", "Define what a successful year looks like across the five areas of life. Choose one objective per area to start with, and specify what and by when.",
     "Workbook page 3: My 2027. Five life areas, business, relationships, health, mind, and time and freedom, with a box for my big audacious goal and a box for the cost of not changing."),
    (4, "Dear me", "Write a letter to the person you will be in December 2027. Recognise what you achieved in 2026, make a few promises to yourself, name three things you hope to celebrate and leave yourself a message of encouragement.",
     "Workbook page 4: Dear me, a letter to your future self. Three sections on lined paper, what I am proud of, my promises to you with three things I hope to celebrate, and what I want you to remember, then a signature and date."),
]
PV = BASE + "annual-review-workbook-page-{n}-{w}.webp"
step_html = ""
for n, t, d, alt in steps:
    step_html += f'''
   <li class="ar-step">
    <button class="ar-thumb" type="button" data-ar-open data-page="{n}" data-title="{esc(t)}" data-alt="{esc(alt)}">
     <img src="{PV.format(n=n, w=480)}" srcset="{PV.format(n=n, w=480)} 480w, {PV.format(n=n, w=1100)} 1100w" sizes="(min-width:1100px) 240px, (min-width:700px) 300px, 260px" width="480" height="679" loading="lazy" alt="Workbook page {n}: {esc(t)}">
     <span class="ar-zoom" aria-hidden="true">Preview page {n}</span>
    </button>
    <h3>0{n} / {t}</h3>
    <p>{d}</p>
    <p><a href="{BASE}{N['personal']}#page={n}" target="_blank" rel="noopener noreferrer">Open page {n} in the PDF</a></p>
   </li>'''

stack = "".join(
    f'<img class="ar-sp ar-sp{n}" src="{PV.format(n=n, w=480)}" srcset="{PV.format(n=n, w=480)} 480w, {PV.format(n=n, w=1100)} 1100w" sizes="(min-width:900px) 300px, 60vw" width="480" height="679" alt=""{" fetchpriority=\"high\"" if n == 1 else " loading=\"lazy\""}>'
    for n in (4, 3, 2, 1))

agenda = [
    (10, "Set the context", "Agree purpose, confidentiality and expectations."),
    (20, "Highs and lows", "Identify patterns and significant events."),
    (15, "Lessons learnt", "Separate observations from assumptions."),
    (10, "Break", "Give people space before making decisions."),
    (20, "Necessary Endings", "Decide what must stop, change or be protected."),
    (30, "2027 strategic priorities", "Agree up to three priorities and define success."),
    (15, "Commitments and future team letter", "Assign ownership and agree the first review date."),
]
assert sum(m for m, _, _ in agenda) == 120
ag_rows = "".join(f'<tr{" class=\"ar-break\"" if t == "Break" else ""}><td>{m}</td><td><strong>{t}</strong><span>{d}</span></td></tr>' for m, t, d in agenda)
bar = "".join(f'<li style="flex:{m}"><span>{m}</span></li>' for m, t, d in agenda)

rows = [
    (f"{PV.format(n=1, w=480)}", "Personal review workbook", "Four steps to review 2026 and plan 2027.", f"A4 · {P['personal']} pages · PDF · {size(N['personal'])}", N["personal"], "Download the personal review workbook (PDF)"),
    (f"{BASE}thumb-2027-leadership-team-workbook.webp", "Leadership team workbook", "Structured exercises for collective reflection and decisions.", f"A4 · {P['team']} pages · PDF · {size(N['team'])}", N["team"], "Download the leadership team workbook (PDF)"),
    (f"{BASE}thumb-annual-planning-facilitators-guide.webp", "Facilitator’s guide", "Run your own 120-minute leadership workshop.", f"A4 · {P['guide']} pages · PDF · {size(N['guide'])}", N["guide"], "Download the facilitator’s guide (PDF)"),
    (f"{BASE}thumb-90-day-commitment-sheet.webp", "90-day commitment sheet", "Turn your strategic priorities into action.", f"A4 · {P['sheet']} page · PDF · {size(N['sheet'])}", N["sheet"], "Download the 90-day commitment sheet (PDF)"),
    (f"{BASE}kuma-partners-necessary-endings-infographic-560.webp", "Necessary Endings infographic", "A practical framework for deciding what to stop.", f"A3 · {P['ne_pdf']} page · PDF · {size(N['ne_pdf'])}", N["ne_pdf"], "Download the Necessary Endings infographic (PDF)"),
]
dl_rows = ""
for th, title, desc, meta, f, label in rows:
    dl_rows += f'''
   <li class="ar-row">
    <img src="{th}" width="96" height="136" loading="lazy" alt="">
    <div class="ar-row-t"><h3>{title}</h3><p>{desc}</p><p class="ar-meta">{meta}</p></div>
    <a class="b b-s" href="{BASE}{f}" download>{label}</a>
   </li>'''

FAQ = [
    ("What is a year-end review?", "A year-end review is a structured look back at the year: what went well, what did not, what you learned and what you want to change. This toolkit pairs it with a plan for the year ahead, so that the reflection leads to decisions."),
    ("How long does the personal review take?", "Allow 45 to 60 minutes. The four-page workbook takes you from highs and lows, through lessons and a plan across five areas of life, to a letter to your future self."),
    ("How do I run an annual planning workshop for my leadership team?", "Use the 120-minute agenda and the facilitator’s guide. The session moves from highs and lows and lessons learnt, through a Necessary Endings exercise, to up to three strategic priorities and commitments with owners and dates."),
    ("What should an annual plan include?", "Keep it short. Up to three priorities, each with a desired outcome, a measure, a deadline, an owner and a first action. Add what you will deprioritise to make room, and book review dates."),
    ("What is a 90-day action plan?", "A 90-day action plan turns priorities into first actions with named owners and review points at 30, 60 and 90 days. The one-page commitment sheet in this toolkit is a printable template for it."),
    ("What is a letter to your future self?", "A letter to your future self is a private letter you write now and open later. In this workbook it is the final step: recognise what you achieved in 2026, make a few promises to yourself, name three things you hope to celebrate in December 2027 and leave yourself a message of encouragement. Keep it somewhere safe and set a reminder to open it."),
    ("Are my answers stored or sent anywhere?", "No. The workbooks are printable PDFs and this page does not collect, transmit or store anything you write. Keep your reflections private unless you choose to share them."),
    ("Is the toolkit free?", "Yes. Every document is free to download and no registration is required."),
]
faq_items = "".join(f'<details class="ar-q"><summary>{q}</summary><p>{a}</p></details>' for q, a in FAQ)

related = [
    ("/resources/necessary-endings/", "Necessary Endings", "A practical leadership guide to deciding what to stop, with an infographic and a decision worksheet."),
    ("/resources/five-levels-of-delegation/", "Five Levels of Delegation in the Age of AI", "Decide who should make which decisions and where AI can help, with a decision tool and printable resources."),
    ("/offsite/", "Executive offsites", "Independently facilitated offsites for leadership teams that need to agree a direction."),
    ("/round/", "The Round", "A year-round peer advisory group for founders and CEOs."),
]
rel_html = "".join(f'<li><a href="{h}"><span class="ar-rel-t">{t}</span><span class="ar-rel-d">{d}</span></a></li>' for h, t, d in related)

NE_ALT = "Necessary Endings infographic by Kuma Partners: why prune, a five-step process for necessary endings, false hope or realistic hope, and respond to behaviour, not labels."
SCHEMA = {
    "@context": "https://schema.org",
    "@graph": [
        {"@type": "Article", "@id": URL + "#article", "headline": "2026 Review & 2027 Plan: a year-end review and annual planning toolkit",
         "description": DESC, "inLanguage": "en-GB", "datePublished": EDITION["iso"], "dateModified": EDITION["iso"], "mainEntityOfPage": URL, "url": URL,
         "image": [OG, URL.rsplit("/resources/", 1)[0] + BASE + "kuma-partners-necessary-endings-infographic-840.webp"],
         "author": {"@type": "Person", "name": "Sven Mulfinger", "honorificPrefix": "Dr", "jobTitle": "Founding Partner", "worksFor": {"@type": "Organization", "name": "Kuma Partners", "url": "https://www.kuma.partners/"}},
         "publisher": {"@type": "Organization", "name": "Kuma Partners", "url": "https://www.kuma.partners/", "logo": {"@type": "ImageObject", "url": "https://www.kuma.partners/assets/kuma-partners-logo.png"}},
         "about": ["Year-end review", "Annual planning", "Letter to your future self", "Leadership team workshop", "90-day action plan"],
         "citation": "Henry Cloud, Necessary Endings"},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Kuma Partners", "item": "https://www.kuma.partners/"},
            {"@type": "ListItem", "position": 2, "name": "Executive resources", "item": "https://www.kuma.partners/resources/"},
            {"@type": "ListItem", "position": 3, "name": EDITION["label"], "item": URL}]},
        {"@type": "ImageObject", "@id": URL + "#necessary-endings-infographic", "name": "Necessary Endings infographic",
         "caption": "A practical framework for deciding what to stop, adapted from Henry Cloud's Necessary Endings. Kuma Partners.",
         "description": NE_ALT, "contentUrl": "https://www.kuma.partners" + BASE + N["ne_png"], "thumbnailUrl": "https://www.kuma.partners" + BASE + "kuma-partners-necessary-endings-infographic-560.webp",
         "encodingFormat": "image/png", "creator": {"@type": "Organization", "name": "Kuma Partners"}, "creditText": "Kuma Partners, www.kuma.partners",
         "license": "https://www.kuma.partners/legal"},
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]},
    ],
}
schema_json = json.dumps(SCHEMA, indent=2, ensure_ascii=False)

head = f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(SEO_TITLE)}</title>
<meta name="description" content="{esc(DESC)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{URL}">
<meta property="og:type" content="article">
<meta property="og:url" content="{URL}">
<meta property="og:title" content="{esc(SEO_TITLE)}">
<meta property="og:description" content="{esc(DESC)}">
<meta property="og:image" content="{OG}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Look back. Learn. Move forward. 2026 Review and 2027 Plan: a free year-end review and annual planning toolkit from Kuma Partners.">
<meta property="og:site_name" content="Kuma Partners">
<meta property="og:locale" content="en_GB">
<meta property="article:published_time" content="{EDITION['iso']}">
<meta property="article:modified_time" content="{EDITION['iso']}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(SEO_TITLE)}">
<meta name="twitter:description" content="{esc(DESC)}">
<meta name="twitter:image" content="{OG}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" href="/assets/logo-icon.png">
<link rel="preload" as="font" type="font/woff2" href="/assets/offsite-v2/fonts/inter-tight-latin.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="/assets/offsite-v2/fonts/inter-latin.woff2" crossorigin>
<link rel="stylesheet" href="/kuma.css">
<link rel="stylesheet" href="/index-v2.css">
<link rel="stylesheet" href="/resources/resources.css">
<link rel="stylesheet" href="/resources/annual-review.css">
<script type="application/ld+json">{schema_json}</script>
</head>
'''

main = f'''<main id="main">

<section class="st st-cream st-hero" aria-labelledby="ar-h1">
 <div class="st-in">
  <p class="ne-back"><a href="/resources/"><span aria-hidden="true">←</span> All resources</a></p>
  <div class="ar-hero">
   <div class="ar-hero-copy">
    <p class="ne-kicker">Kuma Partners Executive Resources</p>
    <h1 class="ne-h1" id="ar-h1">Look back. Learn. <span class="ar-tone">Move forward.</span></h1>
    <p class="ar-edition">{esc(EDITION['label'])}</p>
    <p class="lead">Before rushing into another year, take the time to understand what the last one taught you and make deliberate choices about what comes next.</p>
    <p>A practical toolkit for individuals, CEOs and leadership teams to reflect, learn and plan the year ahead.</p>
    <p class="ar-cta">
     <a class="b b-p" href="{BASE}{N['personal']}" download>Download your workbook</a>
     <a class="b b-s" href="#team-workshop">Run this with your team</a>
    </p>
    <p class="ar-support">Free resources. No registration required.</p>
    <p class="ne-by">Developed by Dr. Sven Mulfinger · Kuma Partners · Edition {EDITION['updated']}</p>
   </div>
   <div class="ar-stack" aria-hidden="true">{stack}</div>
  </div>
 </div>
</section>

<nav class="ar-subnav" aria-label="On this page">
 <div class="ar-subnav-in">
  <a href="#personal-review">Personal review</a><a href="#future-self-letter">Future-self letter</a><a href="#team-workshop">Team workshop</a><a href="#necessary-endings">Necessary Endings</a><a href="#downloads">Downloads</a><a href="#faq">FAQ</a>
 </div>
</nav>

<section class="st st-white" id="journeys" aria-labelledby="journeys-h">
 <div class="st-in">
  <h2 class="h2s" id="journeys-h">Choose how you want to use these resources</h2>
  <div class="ar-journeys">
   <div class="ar-j ar-j-a">
    <h3>My personal review</h3>
    <p class="ar-time">45–60 minutes</p>
    <p>Revisit your reflections and define what you want from {EDITION['plan']}, personally and professionally.</p>
    <p><a class="b b-p" href="#personal-review">Start my review <span aria-hidden="true">→</span></a></p>
   </div>
   <div class="ar-j ar-j-b">
    <h3>My leadership team</h3>
    <p class="ar-time">120 minutes</p>
    <p>Facilitate your own session and turn collective reflection into shared strategic commitments.</p>
    <p><a class="b b-s" href="#team-workshop">Prepare my workshop <span aria-hidden="true">→</span></a></p>
   </div>
  </div>
 </div>
</section>

<section class="st st-teal" id="personal-review" aria-labelledby="steps-h">
 <div class="st-in">
  <h2 class="h2s" id="steps-h">Four steps. One meaningful review.</h2>
  <p class="lead">A year-end review you can finish in one sitting. Print the workbook, or open any page to preview it.</p>
  <ol class="ar-steps">{step_html}
  </ol>
 </div>
</section>

<section class="st st-cream" id="five-areas" aria-labelledby="areas-h">
 <div class="st-in">
  <h2 class="h2s" id="areas-h">Success is more than business</h2>
  <p class="lead">Five areas. One life. Your choices.</p>
  <h3 class="ar-q3">What would make {EDITION['plan']} a year worth remembering?</h3>
  <div class="ar-map">
   <svg class="ar-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <line x1="50" y1="50" x2="50" y2="14"/><line x1="50" y1="50" x2="86" y2="38"/><line x1="50" y1="50" x2="73" y2="84"/><line x1="50" y1="50" x2="27" y2="84"/><line x1="50" y1="50" x2="14" y2="38"/>
   </svg>
   <p class="ar-core">My {EDITION['plan']}</p>
   <ul class="ar-nodes">
    <li class="ar-n1"><strong>Business</strong><span>Company, work, money.</span></li>
    <li class="ar-n2"><strong>Relationships</strong><span>Partner, family, friends, team.</span></li>
    <li class="ar-n3"><strong>Health</strong><span>Body, energy, sleep, rest.</span></li>
    <li class="ar-n4"><strong>Mind</strong><span>Learning, peace, who I become.</span></li>
    <li class="ar-n5"><strong>Time and freedom</strong><span>How I live, who owns my days.</span></li>
   </ul>
  </div>
  <div class="ar-two">
   <div class="ar-panel"><p class="ne-kicker">Your big audacious goal</p><p class="ar-pq">What would you attempt if you stopped negotiating with your own ambition?</p></div>
   <div class="ar-panel"><p class="ne-kicker">The cost of not changing</p><p class="ar-pq">What will it cost you if December {EDITION['plan']} looks exactly like December {EDITION['review']}?</p></div>
  </div>
  <p class="ar-note">Keep your personal reflections private unless you choose to share them. This page does not collect or submit your answers.</p>
 </div>
</section>

<section class="st st-white" id="future-self-letter" aria-labelledby="fs-h">
 <div class="st-in">
  <p class="ne-kicker">Step 4 of the personal review</p>
  <h2 class="h2s" id="fs-h">A letter to your future self</h2>
  <div class="ar-fs">
   <div>
    <p class="lead">A year from now, you will have experienced things you cannot yet imagine. Before you begin that journey, take a moment to write to the person you will be in December {EDITION['plan']}.</p>
    <p>Recognise what you achieved in {EDITION['review']}, make a few meaningful promises to yourself and identify three things you hope to celebrate a year from now.</p>
    <p>Above all, leave yourself a message of encouragement.</p>
    <ol class="ar-prompts">
     <li>What are you proud of?</li>
     <li>What promises do you want to make to yourself, and what three measurable outcomes would you like to celebrate?</li>
     <li>What would you like your future self to remember, whatever the year brings?</li>
    </ol>
    <div class="ar-bridge"><p>Look back at the priorities and ambitions you identified in Step 3. Which three outcomes would make the coming year particularly meaningful to you?</p>
    <p>You can use those ambitions in your letter, but you do not have to repeat everything you have already written.</p>
    <p>The letter is more personal than the planning worksheet. It is an opportunity to express what those ambitions mean to you and how you want to approach the year ahead.</p></div>
    <p>Your three outcomes do not need to be business or career goals. They might relate to your health, relationships, personal development, financial situation or something you have always wanted to do.</p>
    <p>Choose things that genuinely matter to you and describe them clearly enough to recognise your progress a year from now.</p>
    <details class="ar-q ar-ex"><summary>What might my three measurable outcomes look like?</summary>
     <ul>
      <li><strong>Health:</strong> Exercise three times a week.</li>
      <li><strong>Relationships:</strong> Spend 12 weekends with my family without work commitments.</li>
      <li><strong>Personal development:</strong> Complete a course I have been postponing.</li>
      <li><strong>Business:</strong> Reach a clearly defined recurring revenue target.</li>
      <li><strong>Leadership:</strong> Delegate three major areas of responsibility.</li>
      <li><strong>Personal time:</strong> Take 20 genuinely work-free days.</li>
     </ul>
     <p>These are simply examples. Your outcomes should reflect your own priorities, circumstances and ambitions. They are a way to recognise progress, not a measure of your worth.</p>
    </details>
    <p class="ar-close-t">Keep your letter somewhere safe. Set a reminder to open it in December {EDITION['plan']}.</p>
    <p>A year from now, these words will be waiting for you.</p>
    <p><a class="b b-p" href="{BASE}{N['personal']}" download>Download your workbook</a></p>
   </div>
   <figure class="ar-fsfig">
    <a href="{BASE}{N['personal']}#page=4" target="_blank" rel="noopener noreferrer"><img src="{PV.format(n=4, w=480)}" srcset="{PV.format(n=4, w=480)} 480w, {PV.format(n=4, w=1100)} 1100w" sizes="(min-width:900px) 340px, 80vw" width="480" height="679" loading="lazy" alt="Workbook page 4, a letter to your future self: Dear me, three lined sections called What I am proud of, My promises to you with three things I hope to celebrate, and What I want you to remember, then With love, a signature and a date."></a>
    <figcaption>Page 4 of the personal review workbook: a letter to your future self, to be opened in December {EDITION['plan']}. Source: Kuma Partners.</figcaption>
   </figure>
  </div>
 </div>
</section>

<section class="st st-navy" id="team-workshop" aria-labelledby="fac-h">
 <div class="st-in">
  <p class="ne-kicker ar-kick-d">Facilitate your own workshop</p>
  <h2 class="h2 h2d" id="fac-h">Bring this experience to your team</h2>
  <p class="lead">You do not need to be a professional facilitator to start a useful conversation. Give everyone time to think before they speak, make room for disagreement and leave with decisions that have an owner and a date.</p>
  <p>This 120-minute session is designed for leadership teams. Allow more time for larger groups or difficult decisions.</p>
  <div class="ar-phases">
   <div><h3>Before the workshop</h3><p>Prepare the room, share the purpose and gather relevant business data.</p></div>
   <div><h3>During the workshop</h3><p>Reflect, learn, decide what to stop, prioritise and commit.</p></div>
   <div><h3>After the workshop</h3><p>Record decisions, check progress after 30 days and revisit priorities quarterly.</p></div>
  </div>
  <ol class="ar-bar2" aria-hidden="true">{bar}</ol>
  <table class="ar-agenda">
   <caption class="ar-sr">Workshop agenda, 120 minutes in total</caption>
   <thead><tr><th scope="col">Minutes</th><th scope="col">Agenda</th></tr></thead>
   <tbody>{ag_rows}</tbody>
   <tfoot><tr><td>120</td><td><strong>Total</strong></td></tr></tfoot>
  </table>
  <p class="ar-actions">
   <a class="b b-p" href="{BASE}{N['guide']}" download>Download facilitator’s guide (PDF, {P['guide']} pages)</a>
   <button class="b b-s" type="button" data-ar-print hidden>Print this agenda</button>
  </p>
  <p class="ar-note">Optional after the workshop: a 12 to 15 minute personal exercise, A letter to your future self, is described in the facilitator’s guide. It is private, separate from the team letter and the 90-day commitments, and does not change the 120-minute agenda.</p>
 </div>
</section>

<section class="st st-white" id="necessary-endings" aria-labelledby="ne-h">
 <div class="st-in ar-ne">
  <div>
   <p class="ne-kicker">Before you plan {EDITION['plan']}</p>
   <h2 class="h2s" id="ne-h">What are you not taking into {EDITION['plan']}?</h2>
   <p class="lead">Every new priority requires space. Before deciding what to start, examine what deserves to end. Which projects, habits, processes or commitments are consuming resources without creating enough future value?</p>
   <p class="ar-strong">Not everything you need to stop is failing.</p>
   <p><a href="/resources/necessary-endings/">Explore the Necessary Endings framework <span aria-hidden="true">→</span></a></p>
   <p class="ar-note">The underlying concept comes from Henry Cloud’s book Necessary Endings. The Kuma Partners resource is a leadership adaptation of that idea, not the book itself.</p>
  </div>
  <figure class="ar-fig">
   <a href="{BASE}{N['ne_png']}"><img src="{BASE}kuma-partners-necessary-endings-infographic-560.webp" srcset="{BASE}kuma-partners-necessary-endings-infographic-560.webp 560w, {BASE}kuma-partners-necessary-endings-infographic-840.webp 840w" sizes="(min-width:900px) 380px, 80vw" width="560" height="790" loading="lazy" alt="{esc(NE_ALT)}"></a>
   <figcaption><strong>Necessary Endings: deciding what to stop.</strong> A practical framework for leaders, adapted from Henry Cloud’s Necessary Endings. Source: Kuma Partners, www.kuma.partners.</figcaption>
   <p class="ar-figdl">Download the infographic: <a href="{BASE}{N['ne_pdf']}" download>PDF, A3 ({size(N['ne_pdf'])})</a> · <a href="{BASE}{N['ne_png']}" download>PNG ({size(N['ne_png'])})</a></p>
  </figure>
 </div>
</section>

<section class="st st-teal" id="follow-through" aria-labelledby="ft-h">
 <div class="st-in">
  <h2 class="ar-sr" id="ft-h">Team workbook and 90-day commitments</h2>
  <div class="ar-ft">
   <div class="ar-ftp">
    <img src="{BASE}thumb-2027-leadership-team-workbook.webp" width="120" height="170" loading="lazy" alt="">
    <div>
     <h3>Reflect together, then decide together</h3>
     <p>Use the leadership team workbook to identify patterns, agree what to stop and choose up to three strategic priorities. Finish with named owners, dates and a shared commitment.</p>
     <p><a class="b b-p" href="{BASE}{N['team']}" download>Download leadership team workbook (PDF, {P['team']} pages)</a></p>
    </div>
   </div>
   <div class="ar-ftp">
    <img src="{BASE}thumb-90-day-commitment-sheet.webp" width="120" height="170" loading="lazy" alt="">
    <div>
     <p class="ne-kicker">The first 90 days</p>
     <h3>A strategy is only useful when it changes what we do</h3>
     <p>Agree your first actions, name the owners and schedule your 30-, 60- and 90-day reviews before leaving the room.</p>
     <p><a class="b b-p" href="{BASE}{N['sheet']}" download>Download the 90-day commitment sheet (PDF, {P['sheet']} page)</a></p>
    </div>
   </div>
  </div>
 </div>
</section>

<section class="st st-cream" id="downloads" aria-labelledby="dl-h">
 <div class="st-in">
  <h2 class="h2s" id="dl-h">Your workshop toolkit</h2>
  <p class="lead">Everything you need to reflect, facilitate and follow through.</p>
  <ul class="ar-rows">{dl_rows}
  </ul>
  <p class="ar-zip">
   <a class="b b-p" href="{BASE}{N['zip']}" download>Download the complete toolkit (ZIP, {size(N['zip'])})</a>
   <span class="ar-meta">Free to download. No registration required.</span>
  </p>
  <div class="ar-share">
   <img class="ar-qr" src="{BASE}{N['qr_svg']}" width="128" height="128" alt="QR code that opens this page" loading="lazy">
   <div>
    <h3>Share this resource</h3>
    <p>Scan or download this QR code to share the resource in your own presentation or workshop.</p>
    <p class="ar-sharelinks">
     <a href="{BASE}{N['qr_png']}" download>Download QR code (PNG)</a>
     <a href="{BASE}{N['qr_svg']}" download>Download QR code (SVG)</a>
     <button class="b b-s ar-copy" type="button" data-ar-copy hidden>Copy link</button>
    </p>
    <p class="ar-url" id="ar-url">{URL}</p>
    <p class="ar-status" role="status" aria-live="polite" data-ar-status></p>
   </div>
  </div>
 </div>
</section>

<section class="st st-white" id="related" aria-labelledby="rel-h">
 <div class="st-in">
  <h2 class="h2s" id="rel-h">More executive resources</h2>
  <ul class="ar-rel">{rel_html}</ul>
 </div>
</section>

<section class="st st-cream" id="faq" aria-labelledby="faq-h">
 <div class="st-in">
  <h2 class="h2s" id="faq-h">Frequently asked questions</h2>
  <div class="ar-faq">{faq_items}</div>
 </div>
</section>

<section class="st st-navy" id="leaders" aria-labelledby="lead-h">
 <div class="st-in">
  <h2 class="h2 h2d" id="lead-h">Who facilitates the facilitator?</h2>
  <div class="ar-lead-t">
   <p>When you lead a business, you are also part of the team you are trying to challenge. Facilitating your own workshop can be valuable, but having someone independent in the room can help bring important questions, different perspectives and difficult decisions into the conversation.</p>
   <p>At Kuma Partners, we work alongside CEOs and leadership teams to reflect, challenge assumptions and agree on a clear direction for the future.</p>
  </div>
  <p class="ar-cta">
   <a class="b b-p ar-lb" href="/offsite/">Explore our executive offsites</a>
   <button type="button" class="b b-o ar-lb" data-open="scan">Speak with a Kuma Partners adviser</button>
  </p>
 </div>
</section>

</main>

<dialog class="ar-dlg" id="ar-dlg" aria-labelledby="ar-dlg-t">
 <div class="ar-dlg-b">
  <h2 id="ar-dlg-t">Workbook preview</h2>
  <p class="ar-dlg-n" id="ar-dlg-n" aria-live="polite"></p>
  <img id="ar-dlg-img" src="" alt="" width="1100" height="1556">
  <div class="ar-dlg-a">
   <button class="b b-s" type="button" data-ar-prev>Previous page</button>
   <button class="b b-s" type="button" data-ar-next>Next page</button>
   <a id="ar-dlg-pdf" href="{BASE}{N['personal']}" target="_blank" rel="noopener noreferrer">Open the workbook (PDF)</a>
   <button class="b b-p" type="button" data-ar-close>Close</button>
  </div>
 </div>
</dialog>

'''
tail = '''
<script src="/index-v2.js" defer></script>
<script src="/resources/annual-review.js" defer></script>
</body>
</html>
'''
OUT.parent.mkdir(parents=True, exist_ok=True)
page = head + shell_top + main + shell_bottom + tail
assert "—" not in page and "arisma" not in page and "Marc" not in page.replace("Market", "")
OUT.write_text(page, encoding="utf-8")
print("wrote", OUT, len(page))
