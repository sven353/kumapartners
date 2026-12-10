#!/usr/bin/env python3
"""Writes resources/karisma/2026-review-2027-plan/index.html.

Run after build.py:  python3 tools/karisma-pdfs/make_page.py
File sizes and page counts in the download centre are read from the real files, so they stay true.
"""
from pathlib import Path
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[2]
A = ROOT / "assets" / "resources" / "karisma"
NE = ROOT / "assets" / "resources" / "necessary-endings"
OUT = ROOT / "resources" / "karisma" / "2026-review-2027-plan" / "index.html"
BASE = "/assets/resources/karisma/"


def size(p):
    n = p.stat().st_size
    return f"{round(n/1000):,} KB" if n < 1_000_000 else f"{n/1_000_000:.1f} MB"


def pages(p):
    return len(PdfReader(str(p)).pages)


F = {
    "personal": A / "karisma-2026-review-2027-plan-workbook.pdf",
    "team": A / "karisma-2026-review-2027-plan-team-workbook.pdf",
    "guide": A / "karisma-2026-review-2027-plan-facilitators-guide.pdf",
    "sheet": A / "karisma-2026-review-2027-plan-90-day-commitment-sheet.pdf",
    "ne": NE / "necessary-endings-infographic-kuma-partners.pdf",
    "zip": A / "karisma-2026-review-2027-plan-toolkit.zip",
}
P = {k: pages(v) for k, v in F.items() if v.suffix == ".pdf"}
S = {k: size(v) for k, v in F.items()}
assert P["personal"] == 4 and P["team"] == 6 and P["guide"] == 6 and P["sheet"] == 1 and P["ne"] == 1, P

steps = [
    (1, "Highs and lows", "Go month by month. Record your highs and lows and mark what gave you energy (+) or drained it (−). What patterns do you notice?",
     "Workbook page 1: Highs and lows. Two lists, highs on the left and lows on the right, each line with a circle to mark energy or drain, and a box for what I take away."),
    (2, "Lessons", "What did 2026 teach you about yourself, other people and the business? Which lesson did you already know and pay for again? Choose one to carry forward.",
     "Workbook page 2: Lessons. Space for what this year taught me, the one lesson I take into 2027, and what I heard."),
    (3, "My 2027", "Define what a successful year looks like across the five areas of life. Choose one objective per area to start with, and specify what and by when.",
     "Workbook page 3: My 2027. Five life areas, business, relationships, health, mind, and time and freedom, with a box for my big audacious goal and a box for the cost of not changing."),
    (4, "Dear me", "Write to your future self as you would to a friend. What are you proud of from 2026? What is your first step towards your big goal, and when will you take it? What should you remember when it gets hard?",
     "Workbook page 4: Dear me. A letter to December 2027 with prompts to complete, plus three steps to finish and seal the letter."),
]
step_html = ""
for n, t, d, alt in steps:
    step_html += f'''
      <li class="kr-step">
        <button class="kr-thumb" type="button" data-kr-open data-page="{n}" data-title="{t}" data-alt="{alt}">
          <img src="{BASE}karisma-workbook-page-{n}-480.webp" srcset="{BASE}karisma-workbook-page-{n}-480.webp 480w, {BASE}karisma-workbook-page-{n}-1100.webp 1100w" sizes="(min-width:1100px) 240px, (min-width:700px) 300px, 260px" width="480" height="679" loading="lazy" alt="Workbook page {n}: {t}">
          <span class="kr-zoom" aria-hidden="true">Preview page {n}</span>
        </button>
        <h3>0{n} / {t}</h3>
        <p>{d}</p>
        <p><a class="kr-link" href="{BASE}karisma-2026-review-2027-plan-workbook.pdf#page={n}" target="_blank" rel="noopener noreferrer">Open page {n} in the PDF</a></p>
      </li>'''

stack = "".join(
    f'<img class="kr-sp kr-sp{n}" src="{BASE}karisma-workbook-page-{n}-480.webp" srcset="{BASE}karisma-workbook-page-{n}-480.webp 480w, {BASE}karisma-workbook-page-{n}-1100.webp 1100w" sizes="(min-width:900px) 300px, 60vw" width="480" height="679" alt="" {"fetchpriority=\"high\"" if n == 1 else "loading=\"lazy\""}>'
    for n in (4, 3, 2, 1)
)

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
ag_rows = "".join(f'<tr{" class=\"kr-break\"" if t == "Break" else ""}><td>{m}</td><td><strong>{t}</strong><span>{d}</span></td></tr>' for m, t, d in agenda)
bar = "".join(f'<li style="flex:{m}"><span>{m}</span></li>' for m, t, d in agenda)

rows = [
    ("thumb-personal", f"{BASE}karisma-workbook-page-1-480.webp", "Personal review workbook", "The original Karisma workshop material.", f"{P['personal']} pages · PDF · {S['personal']}", f"{BASE}karisma-2026-review-2027-plan-workbook.pdf", "Download the personal review workbook (PDF)"),
    ("", f"{BASE}thumb-team-workbook.webp", "Leadership team workbook", "Structured exercises for collective reflection and decisions.", f"{P['team']} pages · PDF · {S['team']}", f"{BASE}karisma-2026-review-2027-plan-team-workbook.pdf", "Download the leadership team workbook (PDF)"),
    ("", f"{BASE}thumb-facilitators-guide.webp", "Facilitator’s guide", "Run your own 120-minute leadership workshop.", f"{P['guide']} pages · PDF · {S['guide']}", f"{BASE}karisma-2026-review-2027-plan-facilitators-guide.pdf", "Download the facilitator’s guide (PDF)"),
    ("", f"{BASE}thumb-90-day-commitment-sheet.webp", "90-day commitment sheet", "Turn your strategic priorities into action.", f"{P['sheet']} page · PDF · {S['sheet']}", f"{BASE}karisma-2026-review-2027-plan-90-day-commitment-sheet.pdf", "Download the 90-day commitment sheet (PDF)"),
    ("", "/assets/resources/necessary-endings/necessary-endings-infographic-kuma-partners-560.webp", "Necessary Endings", "A practical framework for deciding what to stop.", f"A3 · {P['ne']} page · PDF · {S['ne']}", "/assets/resources/necessary-endings/necessary-endings-infographic-kuma-partners.pdf", "Download the Necessary Endings infographic (PDF)"),
]
dl_rows = ""
for _c, th, title, desc, meta, href, label in rows:
    dl_rows += f'''
      <li class="kr-row">
        <img src="{th}" width="96" height="136" loading="lazy" alt="">
        <div class="kr-row-t"><h3>{title}</h3><p>{desc}</p><p class="kr-meta">{meta}</p></div>
        <a class="kr-btn kr-btn-ghost" href="{href}" download>{label}</a>
      </li>'''

HTML = f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>2026 Review &amp; 2027 Plan | Karisma × Kuma Partners</title>
<meta name="description" content="Revisit the Karisma annual review workshop and download practical resources to reflect, plan and facilitate your own team session.">
<link rel="canonical" href="https://www.kuma.partners/resources/karisma/2026-review-2027-plan/">
<meta name="robots" content="noindex, follow">
<meta name="theme-color" content="#242424">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Kuma Partners">
<meta property="og:title" content="2026 Review &amp; 2027 Plan | Karisma × Kuma Partners">
<meta property="og:description" content="Revisit the Karisma annual review workshop and download practical resources to reflect, plan and facilitate your own team session.">
<meta property="og:url" content="https://www.kuma.partners/resources/karisma/2026-review-2027-plan/">
<meta name="twitter:card" content="summary">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="preload" href="/assets/offsite-v2/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/resources/karisma/karisma.css">
</head>
<body class="kr">
<a class="kr-skip" href="#main">Skip to content</a>

<header class="st st-dark st-hero">
  <div class="st-in">
    <div class="kr-bar">
      <img class="kr-logo" src="{BASE}karisma-logo.jpg" width="112" height="112" alt="Karisma">
      <a class="kr-powered" href="https://www.kuma.partners/"><span class="kr-sr">Kuma Partners</span><img src="/assets/kuma-partners-logo-white.png" width="168" height="26" alt="" aria-hidden="true"></a>
    </div>
    <div class="kr-herogrid">
      <div class="kr-hero">
        <p class="kr-kicker">10 December 2026 · Workshop resources</p>
        <h1>Look back. Learn. Move forward.</h1>
        <p class="kr-sub">2026 Review &amp; 2027 Plan</p>
        <p class="kr-lede">Make sense of the year behind you. Make deliberate choices about the year ahead. Revisit your Karisma workshop reflections or bring the experience to your own team.</p>
        <p class="kr-cta">
          <a class="kr-btn kr-btn-primary" href="{BASE}karisma-2026-review-2027-plan-workbook.pdf" download>Download your workbook (PDF, 4 pages)</a>
          <a class="kr-btn kr-btn-ghost" href="#team-workshop">Run this workshop with your team <span aria-hidden="true">↓</span></a>
        </p>
        <p class="kr-fac">Facilitated by Kuma Partners</p>
      </div>
      <div class="kr-stack" aria-hidden="true">{stack}</div>
    </div>
  </div>
</header>

<main id="main">

<section class="st st-dark" id="journeys" aria-labelledby="journeys-h">
  <div class="st-in">
    <h2 id="journeys-h">Choose how you want to use these resources.</h2>
    <div class="kr-journeys">
      <div class="kr-j kr-j-ivory">
        <h3>My personal review</h3>
        <p class="kr-time">45–60 minutes</p>
        <p>Revisit your reflections and define what you want from 2027, personally and professionally.</p>
        <p><a class="kr-btn kr-btn-dark" href="#personal-review">Start my review <span aria-hidden="true">→</span></a></p>
      </div>
      <div class="kr-j kr-j-dark">
        <h3>My leadership team</h3>
        <p class="kr-time">120 minutes</p>
        <p>Facilitate your own session and turn collective reflection into shared strategic commitments.</p>
        <p><a class="kr-btn kr-btn-primary" href="#team-workshop">Prepare my workshop <span aria-hidden="true">→</span></a></p>
      </div>
    </div>
  </div>
</section>

<section class="st st-dark" id="personal-review" aria-labelledby="steps-h">
  <div class="st-in">
    <h2 id="steps-h">Four steps. One meaningful review.</h2>
    <ol class="kr-steps">{step_html}
    </ol>
  </div>
</section>

<section class="st st-ivory" id="five-areas" aria-labelledby="areas-h">
  <div class="st-in">
    <h2 id="areas-h">Success is more than business.</h2>
    <p class="kr-intro">Five areas. One life. Your choices.</p>
    <h3 class="kr-q3">What would make 2027 a year worth remembering?</h3>
    <div class="kr-map">
      <svg class="kr-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <line x1="50" y1="50" x2="50" y2="14"/><line x1="50" y1="50" x2="86" y2="38"/><line x1="50" y1="50" x2="73" y2="84"/><line x1="50" y1="50" x2="27" y2="84"/><line x1="50" y1="50" x2="14" y2="38"/>
      </svg>
      <p class="kr-core">My 2027</p>
      <ul class="kr-nodes">
        <li class="n1"><strong>Business</strong><span>Company, work, money.</span></li>
        <li class="n2"><strong>Relationships</strong><span>Partner, family, friends, team.</span></li>
        <li class="n3"><strong>Health</strong><span>Body, energy, sleep, rest.</span></li>
        <li class="n4"><strong>Mind</strong><span>Learning, peace, who I become.</span></li>
        <li class="n5"><strong>Time and freedom</strong><span>How I live, who owns my days.</span></li>
      </ul>
    </div>
    <div class="kr-two">
      <div class="kr-panel"><p class="kr-kicker">Your big audacious goal</p><p class="kr-pq">What would you attempt if you stopped negotiating with your own ambition?</p></div>
      <div class="kr-panel"><p class="kr-kicker">The cost of not changing</p><p class="kr-pq">What will it cost you if December 2027 looks exactly like December 2026?</p></div>
    </div>
    <p class="kr-note">Keep your personal reflections private unless you choose to share them. This page does not collect or submit your answers. If you are completing the workbook independently, keep your letter somewhere safe and set a reminder for December 2027. The original workshop instructions about handing the envelope to Marc apply to the original event only.</p>
  </div>
</section>

<section class="st st-dark" id="team-workshop" aria-labelledby="fac-h">
  <div class="st-in">
    <p class="kr-kicker">Facilitate your own workshop</p>
    <h2 id="fac-h">Bring this experience to your team.</h2>
    <p class="kr-intro">You do not need to be a professional facilitator to start a useful conversation. Give everyone time to think before they speak, make room for disagreement and leave with decisions that have an owner and a date.</p>
    <p class="kr-note">This 120-minute session is an adaptation of the Karisma workshop, designed for leadership teams. Allow more time for larger groups or difficult decisions.</p>
    <div class="kr-phases">
      <div><h3>Before the workshop</h3><p>Prepare the room, share the purpose and gather relevant business data.</p></div>
      <div><h3>During the workshop</h3><p>Reflect, learn, decide what to stop, prioritise and commit.</p></div>
      <div><h3>After the workshop</h3><p>Record decisions, check progress after 30 days and revisit priorities quarterly.</p></div>
    </div>
    <ol class="kr-bar2" aria-hidden="true">{bar}</ol>
    <table class="kr-agenda">
      <caption class="kr-sr">Workshop agenda, 120 minutes in total</caption>
      <thead><tr><th scope="col">Minutes</th><th scope="col">Agenda</th></tr></thead>
      <tbody>{ag_rows}</tbody>
      <tfoot><tr><td>120</td><td><strong>Total</strong></td></tr></tfoot>
    </table>
    <p class="kr-actions">
      <a class="kr-btn kr-btn-primary" href="{BASE}karisma-2026-review-2027-plan-facilitators-guide.pdf" download>Download facilitator’s guide (PDF, {P["guide"]} pages)</a>
      <button class="kr-btn kr-btn-ghost" type="button" data-kr-print hidden>Print this agenda</button>
    </p>
  </div>
</section>

<section class="st st-ivory" id="necessary-endings" aria-labelledby="ne-h">
  <div class="st-in kr-ne">
    <div>
      <p class="kr-kicker">Before you plan 2027</p>
      <h2 id="ne-h">What are you not taking into 2027?</h2>
      <p class="kr-intro">Every new priority requires space. Before deciding what to start, examine what deserves to end. Which projects, habits, processes or commitments are consuming resources without creating enough future value?</p>
      <p class="kr-strong">Not everything you need to stop is failing.</p>
      <p><a class="kr-link" href="/resources/necessary-endings/">Explore the Necessary Endings framework <span aria-hidden="true">→</span></a></p>
      <p class="kr-note">The underlying concept comes from Henry Cloud’s book Necessary Endings. The Kuma Partners resource is a leadership adaptation of that idea, not the book itself.</p>
    </div>
    <a class="kr-ne-img" href="/resources/necessary-endings/">
      <img src="/assets/resources/necessary-endings/necessary-endings-infographic-kuma-partners-560.webp" srcset="/assets/resources/necessary-endings/necessary-endings-infographic-kuma-partners-560.webp 560w, /assets/resources/necessary-endings/necessary-endings-infographic-kuma-partners-840.webp 840w" sizes="(min-width:900px) 380px, 80vw" width="560" height="790" loading="lazy" alt="Necessary Endings infographic by Kuma Partners: why prune, a five-step process for necessary endings, false hope or realistic hope, and respond to behaviour, not labels. Opens the Necessary Endings resource.">
    </a>
  </div>
</section>

<section class="st st-dark" id="follow-through" aria-labelledby="ft-h">
  <div class="st-in">
    <h2 id="ft-h" class="kr-sr">Team workbook and 90-day commitments</h2>
    <div class="kr-ft">
      <div class="kr-ftp">
        <img src="{BASE}thumb-team-workbook.webp" width="120" height="170" loading="lazy" alt="">
        <div>
          <h3>Reflect together, then decide together.</h3>
          <p>Use the leadership team workbook to identify patterns, agree what to stop and choose up to three strategic priorities. Finish with named owners, dates and a shared commitment.</p>
          <p><a class="kr-btn kr-btn-primary" href="{BASE}karisma-2026-review-2027-plan-team-workbook.pdf" download>Download leadership team workbook (PDF, {P["team"]} pages)</a></p>
        </div>
      </div>
      <div class="kr-ftp">
        <img src="{BASE}thumb-90-day-commitment-sheet.webp" width="120" height="170" loading="lazy" alt="">
        <div>
          <p class="kr-kicker">The first 90 days</p>
          <h3>A strategy is only useful when it changes what we do.</h3>
          <p>Agree your first actions, name the owners and schedule your 30-, 60- and 90-day reviews before leaving the room.</p>
          <p><a class="kr-btn kr-btn-primary" href="{BASE}karisma-2026-review-2027-plan-90-day-commitment-sheet.pdf" download>Download the 90-day commitment sheet (PDF, {P["sheet"]} page)</a></p>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="st st-dark" id="downloads" aria-labelledby="dl-h">
  <div class="st-in">
    <h2 id="dl-h">Your workshop toolkit.</h2>
    <p class="kr-intro">Everything you need to reflect, facilitate and follow through.</p>
    <ul class="kr-rows">{dl_rows}
    </ul>
    <p class="kr-zip">
      <a class="kr-btn kr-btn-primary" href="{BASE}karisma-2026-review-2027-plan-toolkit.zip" download>Download the complete toolkit (ZIP, {S["zip"]})</a>
      <span class="kr-meta">Free to download. No registration required.</span>
    </p>
    <div class="kr-share">
      <img class="kr-qr" src="{BASE}karisma-2026-review-2027-plan-qr-code.svg" width="128" height="128" alt="QR code that opens this page" loading="lazy">
      <div>
        <h3>Share this resource</h3>
        <p>Scan or download this QR code to share the resource in your own presentation or workshop.</p>
        <p class="kr-sharelinks">
          <a class="kr-link" href="{BASE}karisma-2026-review-2027-plan-qr-code.png" download>Download QR code (PNG)</a>
          <a class="kr-link" href="{BASE}karisma-2026-review-2027-plan-qr-code.svg" download>Download QR code (SVG)</a>
          <button class="kr-btn kr-btn-ghost kr-copy" type="button" data-kr-copy hidden>Copy link</button>
        </p>
        <p class="kr-url" id="kr-url">https://www.kuma.partners/resources/karisma/2026-review-2027-plan/</p>
        <p class="kr-status" role="status" aria-live="polite" data-kr-status></p>
      </div>
    </div>
  </div>
</section>

<section class="st st-dark" id="leaders" aria-labelledby="lead-h">
  <div class="st-in kr-leaders">
    <p class="kr-kicker">A question for leaders</p>
    <h2 id="lead-h">Who facilitates the facilitator?</h2>
    <p class="kr-intro">When you lead the business, you are also part of the system you are trying to challenge. Facilitating your own team can be valuable. Having someone independent in the room can help surface assumptions, disagreements and difficult decisions that might otherwise remain unspoken.</p>
    <p><a class="kr-link" href="/offsite/">Explore Kuma Partners executive offsites <span aria-hidden="true">→</span></a></p>
  </div>
</section>

<section class="st st-dark st-close" aria-labelledby="close-h">
  <div class="st-in">
    <h2 id="close-h">Good conversations should not end when the workshop does.</h2>
    <ul class="kr-out">
      <li><a href="https://www.karisma.club/" target="_blank" rel="noopener noreferrer"><span class="kr-kicker">Karisma</span><span class="kr-out-d">Reconnect with the community and continue the conversations beyond the workshop.</span><span class="kr-out-t">Discover Karisma <span aria-hidden="true">→</span></span></a></li>
      <li><a href="https://www.kuma.partners/" target="_blank" rel="noopener noreferrer"><span class="kr-kicker">Kuma Partners</span><span class="kr-out-d">Independent facilitation, executive offsites and leadership advisory for teams facing important decisions.</span><span class="kr-out-t">Discover how we work <span aria-hidden="true">→</span></span></a></li>
    </ul>
    <p class="kr-by">Workshop facilitated by Dr. Sven Mulfinger.</p>
  </div>
</section>

</main>

<footer class="st st-dark kr-foot">
  <div class="st-in">
    <p><a href="/privacy">Privacy policy</a> <a href="/legal">Legal notice</a></p>
    <p>Kuma Partners · www.kuma.partners</p>
  </div>
</footer>

<dialog class="kr-dlg" id="kr-dlg" aria-labelledby="kr-dlg-t">
  <div class="kr-dlg-b">
    <h2 id="kr-dlg-t">Workbook preview</h2>
    <p class="kr-dlg-n" id="kr-dlg-n" aria-live="polite"></p>
    <img id="kr-dlg-img" src="" alt="" width="1100" height="1556">
    <div class="kr-dlg-a">
      <button class="kr-btn kr-btn-ghost" type="button" data-kr-prev>Previous page</button>
      <button class="kr-btn kr-btn-ghost" type="button" data-kr-next>Next page</button>
      <a class="kr-link" id="kr-dlg-pdf" href="{BASE}karisma-2026-review-2027-plan-workbook.pdf" target="_blank" rel="noopener noreferrer">Open the original workbook (PDF)</a>
      <button class="kr-btn kr-btn-primary" type="button" data-kr-close>Close</button>
    </div>
  </div>
</dialog>

<script src="/resources/karisma/karisma.js" defer></script>
</body>
</html>
'''
OUT.write_text(HTML, encoding="utf-8")
print("wrote", OUT, len(HTML), "bytes")
print(P, S)
