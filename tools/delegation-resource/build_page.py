#!/usr/bin/env python3
"""Generates resources/five-levels-of-delegation/index.html.

Run from the repo root after build_assets.py:  python3 tools/delegation-resource/build_page.py
The site header, footer, dialogs and cookie notice are lifted from the Necessary Endings page so they stay identical.
File sizes shown on the page are read from the real files.
"""
import html
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from content import (LEVELS, LADDER, LADDER_FACTORS, LEVELS_NOTE, LADDER_INTRO, LADDER_HOW, LADDER_RULE, LADDER_STATUS,  # noqa: E402
                     LOOP_STEPS, LOOP_BREAK, LOOP_CAPTION, LOOP_NOTE, PROMPTS, URL, TITLE)
from art import hero_svg  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
A = ROOT / "assets/resources/five-levels-of-delegation"
OUT = ROOT / "resources/five-levels-of-delegation/index.html"
NE = (ROOT / "resources/necessary-endings/index.html").read_text(encoding="utf-8")

PUBLISHED = "2026-12-11"
MODIFIED = "2026-12-11"
SLUG = "five-levels-of-delegation"
OG = "https://www.kuma.partners/assets/og-five-levels-of-delegation.jpg"
URL_BASE = "https://www.kuma.partners"
DESC = ("Learn who should make decisions, where AI can help and how to delegate effectively. Explore five levels, a decision tool and free leadership resources.")
SEO_TITLE = "Five Levels of Delegation in the Age of AI | Kuma Partners"


def esc(s):
    return html.escape(s, quote=True)


def size(path):
    b = (A / path).stat().st_size
    return f"{b / 1024:.0f} KB" if b < 1024 * 1024 else f"{b / 1024 / 1024:.1f} MB"


def pages(path):
    from pypdf import PdfReader
    return len(PdfReader(str(A / path)).pages)


# ------------------------------------------------------------------ shell lifted from the NE page
shell_top = NE[NE.index('<body'):NE.index('<main')]
shell_top = shell_top.replace('<body class="res">', '<body class="res fd">', 1)
shell_bottom = NE[NE.index('<footer class="sec dark foot">'):NE.index('<script src="/index-v2.js"')]

FILES = {
    "inf_pdf": "five-levels-of-delegation-infographic-a3.pdf",
    "inf_png": "five-levels-of-delegation-infographic.png",
    "inf_svg": "five-levels-of-delegation-infographic.svg",
    "lad_pdf": "ai-delegation-ladder-a3.pdf",
    "lad_png": "ai-delegation-ladder.png",
    "lad_svg": "ai-delegation-ladder.svg",
    "agr": "executive-delegation-agreement-a4.pdf",
    "ws": "leadership-team-workshop-guide-a4.pdf",
    "zip": "five-levels-of-delegation-resource-pack.zip",
    "loop_pdf": "delegation-communication-loop-kuma-partners.pdf",
    "loop_png": "delegation-communication-loop-kuma-partners.png",
    "loop_svg": "delegation-communication-loop-kuma-partners.svg",
    "qr_png": "five-levels-of-delegation-qr-code.png",
    "qr_svg": "five-levels-of-delegation-qr-code.svg",
}
P = "/assets/resources/five-levels-of-delegation/"

# ------------------------------------------------------------------ FAQ
FAQ = [
    ("What are the five levels of delegation?",
     "Direct, Explain, Consult, Co-decide and Delegate. They describe who makes a decision and how others participate."),
    ("What is the difference between delegating a task and delegating a decision?",
     "A task transfers work. Delegating a decision also transfers authority within agreed limits."),
    ("How do I choose the right level?",
     "Consider the outcome, the person's experience, available support and the consequences of mistakes."),
    ("Is Level 5 always best?",
     "No. The appropriate level depends on the responsibility and circumstances."),
    ("Why do leaders struggle to delegate?",
     "They may fear losing control, feel responsible for the outcome or find it quicker to decide themselves. Unclear requests and limited trust can also get in the way."),
    ("How can AI help?",
     "AI can assist, draft, recommend or carry out permitted actions, depending on risk and safeguards."),
    ("What should I delegate to AI?",
     "Start with well-defined work where results can be checked. Increase freedom to act only when reliability, permissions and oversight justify it."),
    ("Can AI make decisions independently?",
     "It can carry out permitted actions within defined limits where appropriate. Some decisions require human involvement or are legally restricted. People remain accountable."),
    ("Who is accountable when AI is involved?",
     "The organisation and designated people remain responsible for their decisions and use of AI. A tool cannot take on human accountability."),
    ("How can I introduce this to my leadership team?",
     "Choose a real decision, discuss who currently makes it, agree the human and AI levels and record the arrangement. Use the free workshop guide."),
    ("Where do the frameworks come from?",
     "The human model is a Kuma Partners adaptation of established approaches to decision-making authority, including Tannenbaum and Schmidt and Management 3.0. The AI ladder is a proposed Kuma Partners framework."),
]

# ------------------------------------------------------------------ pieces
def level_panels():
    out = []
    for L in LEVELS:
        n = L["n"]
        out.append(f'''
   <div class="fd-panel" role="tabpanel" id="fd-panel-{n}" aria-labelledby="fd-tab-{n}" data-level="{n}">
    <div class="fd-panel-head">
     <p class="fd-lv">Level {n}</p>
     <h3 class="h3s">{esc(L["name"])}: {esc(L["line"])}</h3>
     <p>{esc(L["intro"])}</p>
    </div>
    <div class="fd-grid3">
     <div class="fd-box"><h4>The leader's role</h4><p>{esc(L["leader"])}</p></div>
     <div class="fd-box"><h4>The team member's role</h4><p>{esc(L["team"])}</p></div>
     <div class="fd-box fd-ai"><h4>Where AI could help</h4><p>{esc(L["ai"])}</p></div>
     <div class="fd-box"><h4>Where human judgement matters</h4><p>{esc(L["judgement"])}</p></div>
     <div class="fd-box fd-warn"><h4>What to avoid</h4><p>{esc(L["wrong"])}</p></div>
    </div>
   </div>''')
    return "".join(out)


def level_tabs():
    out = []
    for L in LEVELS:
        n = L["n"]
        sel = "true" if n == 1 else "false"
        out.append(f'<button type="button" role="tab" class="fd-tab" id="fd-tab-{n}" aria-selected="{sel}" aria-controls="fd-panel-{n}" tabindex="{0 if n == 1 else -1}" data-level="{n}"><span class="fd-tn">{n}</span><span class="fd-tl">{esc(L["name"])}</span></button>')
    return "".join(out)


def level_overview():
    return "".join(f'<li class="fd-ov"><span class="fd-ovn" aria-hidden="true">{L["n"]}</span><div><h3>{esc(L["name"])}</h3><p>{esc(L["line"])}</p></div></li>' for L in LEVELS)


def ladder_rungs():
    out = []
    for L in reversed(LADDER):
        n = L["n"]
        out.append(f'''
    <li class="fd-rung" data-rung="{n}">
     <span class="fd-rn" aria-hidden="true">{n}</span>
     <div>
      <h3>{esc(L["name"])}</h3>
      <p class="fd-rl">{esc(L["line"])}</p>
      <h4>Human oversight</h4><p>{esc(L["oversight"])}</p>
      <h4>Example</h4><p>{esc(L["example"])}</p>
     </div>
    </li>''')
    return "".join(out)


def ladder_factors():
    return "".join(f'<li><h3>{esc(t)}</h3><p>{esc(d)}</p></li>' for t, d in LADDER_FACTORS)


EXAMPLES = [
    ("Strategic planning", 3, 3,
     "The CEO asks the team to explore new markets. AI compares market information and scenarios. The CEO decides after discussion.",
     "Adopting a strategy simply because AI presents it convincingly."),
    ("Financial reporting", 5, 2,
     "The finance lead manages the monthly close within agreed limits. AI drafts commentary and flags unusual entries for review. The finance lead signs off the figures.",
     "Unreviewed postings or investor communications."),
    ("Customer operations", 5, 5,
     "The support lead sets permitted replies and escalation rules. An approved, tested AI system handles routine replies within those rules. People deal with complaints and exceptions.",
     "Unbounded refunds or contract changes."),
    ("Recruitment", 4, 2,
     "The CEO and hiring manager agree the hire. AI drafts a job description for review. People make hiring decisions.",
     "Unreviewed automated screening. Check applicable employment, data protection and AI rules."),
    ("Cross-functional project", 4, 2,
     "The project lead and department heads agree priorities. AI drafts progress summaries. People resolve conflicts.",
     "AI changing another team's priorities without authority."),
]


def example_card(name, h, a, how, avoid):
    return f'''
    <li class="fd-exrow">
     <h3>{esc(name)}</h3>
     <p class="fd-exlv"><span>Human {h} · {esc(LEVELS[h - 1]["name"])}</span><span>AI {a} · {esc(LADDER[a - 1]["name"])}</span></p>
     <p>{esc(how)}</p>
     <p class="fd-avoid"><strong>Avoid:</strong> {esc(avoid)}</p>
    </li>'''


GOV_SHORT = [
    "Keep people accountable.",
    "Protect confidential and personal information.",
    "Give AI only the access it needs.",
    "Verify its work and monitor its actions.",
    "Know when to intervene and stop it.",
]
GOV = [
    ("Use approved tools", "Decide which tools are approved and which information may enter them. Keep confidential and personal data out of tools nobody has assessed."),
    ("Lawful basis and data minimisation", "Where personal data is involved, assess the lawful basis and use only the data the task needs."),
    ("Automated decisions about people", "Check Article 22 of the GDPR where it applies, which limits decisions based solely on automated processing that significantly affect people. Ask your data protection officer or adviser."),
    ("EU AI Act", "Check how your use is classified, what AI literacy measures you need and what human oversight applies. The Act was amended in 2026 and some application dates changed, so check the current timetable."),
    ("Reliability and unequal outcomes", "Test AI on your own cases before relying on it. Check outputs against sources and look for unequal outcomes between groups."),
    ("Records and approvals", "Record who approved what, what AI did and what changed. Sample the records regularly."),
    ("Intervention and stopping", "Agree in advance when AI output must go to a person, who that person is and how the workflow is stopped."),
]

SOURCES = [
    ("Tannenbaum and Schmidt, How to Choose a Leadership Pattern", "Harvard Business Review. First published 1958, reprinted as an HBR Classic.", "https://store.hbr.org/product/how-to-choose-a-leadership-pattern-hbr-classic/73311?searchid=0"),
    ("Management 3.0, Delegation Poker", "Seven levels of delegation: Tell, Sell, Consult, Agree, Advise, Inquire and Delegate.", "https://management30.com/product/delegation-poker"),
    ("Regulation (EU) 2024/1689, the AI Act", "Official text on EUR-Lex. Amended in 2026, so check the current consolidated version.", "https://eur-lex.europa.eu/eli/reg/2024/1689/en"),
    ("AI Act, Article 14: human oversight", "European Commission AI Act Service Desk.", "https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-14"),
    ("AI literacy, questions and answers (Article 4)", "European Commission.", "https://digital-strategy.ec.europa.eu/en/faqs/ai-literacy-questions-answers"),
    ("EU AI Omnibus enters into force, amending the AI Act", "White & Case summary of the July 2026 amendments.", "https://www.whitecase.com/insight-alert/eu-ai-omnibus-enters-force-amending-ai-act"),
    ("GDPR, Article 22: automated individual decision-making", "Text of Regulation (EU) 2016/679 as adopted.", "https://www.legislation.gov.uk/eur/2016/679/article/22/adopted"),
]

REFS = [
    ("Tubre, T. C. and Collins, J. M. (2000). Jackson and Schuler (1985) Revisited: A Meta-Analysis of the Relationships Between Role Ambiguity, Role Conflict, and Job Performance. Journal of Management, 26(1), 155-169.",
     "https://doi.org/10.1177/014920630002600104"),
    ("Edmondson, A. (1999). Psychological Safety and Learning Behavior in Work Teams. Administrative Science Quarterly, 44(2), 350-383.",
     "https://doi.org/10.2307/2666999"),
    ("Google, The five dynamics of effective teams.",
     "https://business.google.com/en-all/think/future-of-marketing/five-dynamics-effective-team/"),
]


def dl_card(title, text, thumb, links, meta):
    ls = "".join(f'<a class="b b-s" href="{P}{f}" download>{esc(lbl)}</a>' for lbl, f in links)
    return f'''
    <li class="fd-dl">
     <img src="{P}{thumb}" width="120" height="170" alt="" loading="lazy" decoding="async">
     <div>
      <h3>{esc(title)}</h3>
      <p>{esc(text)}</p>
      <p class="small">{esc(meta)}</p>
      <p class="fd-dl-b">{ls}</p>
     </div>
    </li>'''


INFO = [
    {"key": "inf", "web": "five-levels-of-delegation-infographic-web.webp", "name": "Five Levels of Delegation",
     "purpose": "Understand who makes which decisions",
     "alt": "Infographic of the five levels of delegation as an isometric staircase: Level 1 Direct, Level 2 Explain, Level 3 Consult, Level 4 Co-decide and Level 5 Delegate, with the leader's role, the team member's role and where AI could help at each level. Kuma Partners, www.kuma.partners.",
     "caption": "The five levels of delegation, from Direct to Delegate, with where AI could help at each level.",
     "text": "Each step moves decision authority from the leader to the team member. At every level the leader stays accountable.",
     "pdf": "inf_pdf", "png": "inf_png", "svg": "inf_svg", "pdfl": "PDF, A3", "w": 1188, "h": 1680, "pw": 3564, "ph": 5040, "cls": "tall"},
    {"key": "lad", "web": "ai-delegation-ladder-infographic-web.webp", "name": "AI Delegation Ladder",
     "purpose": "Agree how much freedom AI should have to act",
     "alt": "Infographic of the AI Delegation Ladder with five levels: Assist, Draft, Recommend, Act with approval and Act within agreed limits, showing the human oversight and an example for each level. Kuma Partners, www.kuma.partners.",
     "caption": "The AI Delegation Ladder: five levels of freedom for AI to act and the human oversight each one needs. A proposed Kuma Partners framework.",
     "text": "Choose the level by the consequences of errors, reversibility, reliability, confidentiality, legal requirements, permissions and the ability to monitor and stop the system.",
     "pdf": "lad_pdf", "png": "lad_png", "svg": "lad_svg", "pdfl": "PDF, A3", "w": 1188, "h": 1680, "pw": 3564, "ph": 5040, "cls": "tall"},
    {"key": "loop", "web": "delegation-communication-loop-kuma-partners-web.webp", "name": "The delegation loop",
     "purpose": "Spot how unclear expectations lead to more control",
     "alt": "Diagram of the delegation loop: 1 An unclear request, 2 Different interpretations, 3 Disappointment and 4 More control, with an arrow back to step 1 and an exit to a better conversation: agree the outcome, check understanding, give authority and review together. Kuma Partners, www.kuma.partners.",
     "caption": LOOP_CAPTION,
     "text": LOOP_NOTE,
     "pdf": "loop_pdf", "png": "loop_png", "svg": "loop_svg", "pdfl": "PDF, A4", "w": 1400, "h": 990, "pw": 4200, "ph": 2970, "cls": "wide"},
]
CREDIT = "Kuma Partners, www.kuma.partners. Adapted from established decision-authority thinking; see the sources on this page."
CREDIT_LOOP = "Kuma Partners, www.kuma.partners. A proposed coaching model, informed by the research note on this page."


def dl_buttons(i):
    return "".join(f'<a class="b b-s" href="{P}{FILES[k]}" download>{esc(lbl)} ({size(FILES[k])})</a>' for lbl, k in ((i["pdfl"], i["pdf"]), ("PNG", i["png"]), ("SVG", i["svg"])))


def fig_card(i):
    credit = CREDIT_LOOP if i["key"] == "loop" else CREDIT
    return f'''
    <li class="fd-fig-li fd-fig-{i["cls"]}"><figure class="fd-fig">
     <a href="{P}{FILES[i["png"]]}"><img src="{P}{i["web"]}" width="{i["w"]}" height="{i["h"]}" alt="{esc(i["alt"])}" loading="lazy" decoding="async"></a>
     <figcaption><span class="fd-fig-t">{esc(i["name"])}</span> <span class="fd-fig-p">{esc(i["purpose"])}.</span> {esc(i["caption"])} <span class="fd-fig-s">{esc(i["text"])}</span> <span class="fd-fig-c">Source: {esc(credit)}</span></figcaption>
     <p class="fd-dl-b">{dl_buttons(i)}</p>
    </figure></li>'''


def quick_dl(i):
    label = {"inf": "five levels infographic", "lad": "AI delegation ladder"}[i["key"]]
    return f'<p class="fd-quick"><span>Download the {label}:</span> {dl_buttons(i)}</p>'


def radios(name, opts):
    return "".join(f'<label><input type="radio" name="{name}" value="{v}"> {esc(t)}</label>' for v, t in opts)


def check_fs(name, legend):
    return f'<fieldset class="fd-fs"><legend>{esc(legend)}</legend>{radios(name, [("yes", "Yes"), ("no", "No"), ("unknown", "Not sure")])}</fieldset>'


def build():
    figs = "".join(fig_card(i) for i in INFO)
    dl = "".join([
        dl_card("Executive Delegation Agreement", "Turn a decision into a shared commitment. A printable worksheet with the human level, AI level, approvals, escalation triggers and review date. This is the blank version.",
                "thumb-agreement.webp",
                [(f"PDF, A4 ({size(FILES['agr'])})", FILES["agr"])],
                f"A4 PDF, {pages(FILES['agr'])} pages"),
        dl_card("Leadership Team Workshop", "Run a 60-minute delegation workshop. A facilitator's guide with timings, prompts and a commitments sheet.",
                "thumb-workshop.webp",
                [(f"PDF, A4 ({size(FILES['ws'])})", FILES["ws"])],
                f"A4 PDF, {pages(FILES['ws'])} pages"),
    ])
    faq_items = "".join(f'<details class="fd-q"><summary>{esc(q)}</summary><p>{esc(a)}</p></details>' for q, a in FAQ)
    gov_short = "".join(f"<li>{esc(t)}</li>" for t in GOV_SHORT)
    gov_items = "".join(f'<li><h3>{esc(t)}</h3><p>{esc(d)}</p></li>' for t, d in GOV)
    src_items = "".join(f'<li><a href="{u}" target="_blank" rel="noopener noreferrer">{esc(t)}</a><span> {esc(d)}</span></li>' for t, d, u in SOURCES)
    ref_items = "".join(f'<li><a href="{u}" target="_blank" rel="noopener noreferrer">{esc(t)}</a></li>' for t, u in REFS)
    examples_main = "".join(example_card(*e) for e in EXAMPLES[:3])
    examples_more = "".join(example_card(*e) for e in EXAMPLES[3:])
    loop_steps = "".join(f'<li><span class="fd-ls-n" aria-hidden="true">{n}</span><div><h4>{esc(t)}</h4><p>{esc(d)}</p></div></li>' for n, (t, d) in enumerate(LOOP_STEPS, 1))
    prompts = "".join(f'<li><span class="fd-k">{esc(t)}</span><p>{esc(q)}</p></li>' for t, q in PROMPTS)
    loop = INFO[2]

    schema = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Article",
                "@id": URL + "#article",
                "headline": TITLE,
                "description": DESC,
                "inLanguage": "en-GB",
                "datePublished": PUBLISHED,
                "dateModified": MODIFIED,
                "mainEntityOfPage": URL,
                "url": URL,
                "image": [OG] + [URL_BASE + P + i["web"] for i in INFO],
                "keywords": "five levels of delegation, levels of delegation, AI delegation framework, what to delegate to AI, how to delegate effectively, delegation in leadership, AI delegation, executive delegation, decision-making authority, delegation loop, leadership autonomy",
                "author": {"@type": "Person", "name": "Sven Mulfinger", "honorificPrefix": "Dr", "url": "https://www.kuma.partners/partners#sven-mulfinger", "jobTitle": "Founding Partner",
                           "worksFor": {"@type": "Organization", "name": "Kuma Partners", "url": "https://www.kuma.partners/"}},
                "publisher": {"@type": "Organization", "name": "Kuma Partners", "url": "https://www.kuma.partners/",
                              "logo": {"@type": "ImageObject", "url": "https://www.kuma.partners/assets/logo-icon.png"}},
                "citation": [{"@type": "ScholarlyArticle", "name": t, "url": u} for t, u in REFS[:2]],
                "disclaimer": "A practical decision aid and a Kuma Partners adaptation of established decision-authority thinking. Not a validated assessment, not a compliance determination and not legal advice.",
                "isPartOf": {"@type": "CollectionPage", "name": "Executive resources", "url": "https://www.kuma.partners/resources/"},
            },
            *[{
                "@type": "ImageObject",
                "@id": URL + "#image-" + i["key"],
                "name": i["name"] + ": " + ("diagram" if i["key"] == "loop" else "infographic"),
                "caption": i["caption"],
                "description": i["alt"],
                "contentUrl": URL_BASE + P + FILES[i["png"]],
                "url": URL_BASE + P + FILES[i["png"]],
                "thumbnailUrl": URL_BASE + P + i["web"],
                "encodingFormat": "image/png",
                "width": i["pw"], "height": i["ph"],
                "creditText": CREDIT_LOOP if i["key"] == "loop" else CREDIT,
                "creator": {"@type": "Organization", "name": "Kuma Partners", "url": "https://www.kuma.partners/"},
                "copyrightHolder": {"@type": "Organization", "name": "Kuma Partners"},
                "acquireLicensePage": URL,
                "inLanguage": "en-GB",
                "isAccessibleForFree": True,
                "representativeOfPage": False,
            } for i in INFO],
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Kuma Partners", "item": "https://www.kuma.partners/"},
                    {"@type": "ListItem", "position": 2, "name": "Executive resources", "item": "https://www.kuma.partners/resources/"},
                    {"@type": "ListItem", "position": 3, "name": TITLE, "item": URL},
                ],
            },
            {
                "@type": "FAQPage",
                "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ],
            },
        ],
    }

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
<meta property="og:image:alt" content="Five Levels of Delegation in the Age of AI: a staircase from Direct to Delegate with AI support at each level. Kuma Partners.">
<meta property="og:site_name" content="Kuma Partners">
<meta property="og:locale" content="en_GB">
<meta property="article:published_time" content="{PUBLISHED}">
<meta property="article:modified_time" content="{MODIFIED}">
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
<link rel="stylesheet" href="/resources/delegation.css">
<script type="application/ld+json">{json.dumps(schema, indent=2, ensure_ascii=False)}</script>
</head>
'''

    main = f'''<main id="main">

<section class="st st-cream st-hero" aria-labelledby="fd-h1">
 <div class="st-in">
  <p class="ne-back"><a href="/resources/"><span aria-hidden="true">←</span> All resources</a></p>
  <div class="fd-hero">
   <div class="fd-hero-copy">
    <p class="ne-kicker">Kuma Partners Executive Resources</p>
    <h1 class="ne-h1" id="fd-h1">Five Levels of Delegation in the Age of AI</h1>
    <p class="ne-sub">Build a team that can think, decide and act without everything coming back to you.</p>
    <p class="fd-question">What should you delegate to your people, and what should you delegate to AI?</p>
    <p class="lead">A practical guide for founders, CEOs and leadership teams, with business examples, an interactive decision tool and free resources for your next leadership meeting.</p>
    <p class="fd-cta">
     <a class="b b-p" href="#decision-tool">Assess a delegation decision</a>
     <a class="b b-s" href="#five-levels">Explore the five levels</a>
     <a class="fd-tl-link" href="#downloads">Download the infographics</a>
    </p>
    <p class="ne-by">Developed by Dr Sven Mulfinger · Kuma Partners · Updated 11 December 2026</p>
   </div>
   <div class="fd-hero-art" aria-hidden="true">{hero_svg()}</div>
  </div>
 </div>
</section>

<nav class="fd-subnav" aria-label="On this page">
 <div class="fd-subnav-in">
  <a href="#five-levels">Five levels</a><a href="#ai-ladder">AI delegation</a><a href="#examples">Examples</a><a href="#decision-tool">Decision tool</a><a href="#downloads">Downloads</a><a href="#faq">FAQ</a>
 </div>
</nav>

<section class="st st-white" id="make-time" aria-labelledby="mt-h">
 <div class="st-in">
  <h2 class="h2s" id="mt-h">Make more time for the work that matters</h2>
  <p class="lead">Before deciding how to delegate a responsibility, ask whether it still needs doing at all.</p>
  <ol class="fd-sda">
   <li><p class="fd-lv">Stop</p><h3>Does this still need doing?</h3><p>Not everything deserves a more efficient way of being done. <a href="/resources/necessary-endings/">Read Necessary Endings <span aria-hidden="true">→</span></a></p></li>
   <li><p class="fd-lv">Delegate</p><h3>Who should decide?</h3><p>Give people the authority they need, not just more work.</p></li>
   <li><p class="fd-lv">Use AI</p><h3>Where could AI help?</h3><p>Use AI where it improves the work without weakening human judgement.</p></li>
  </ol>
 </div>
</section>

<section class="st st-cream" id="leadership" aria-labelledby="ld-h">
 <div class="st-in">
  <p class="fd-lv">What if the problem is how you delegate?</p>
  <h2 class="h2s fd-wide-h" id="ld-h">Before questioning someone's ability to deliver, have you questioned your ability to delegate?</h2>
  <div class="prose">
   <p>When work comes back differently from what we expected, it is tempting to conclude that the person lacked initiative, judgement or competence. Sometimes that is true. But before drawing that conclusion, we should examine the conditions we created.</p>
   <p>Did we explain why the work matters? Did we agree what a good result looks like? Did we give the person the authority, information and time to deliver? Did we make it safe to ask questions or challenge our assumptions?</p>
   <p>A request that seems perfectly clear to the person making it may mean something quite different to the person receiving it. And if we repeatedly take decisions back, we teach people to wait for our approval.</p>
   <p>AI brings this into sharp focus. An unclear brief can produce a polished but unsuitable answer. The same discipline of clarifying purpose, context and limits helps when working with people, although people are not tools: they bring judgement, experience and their own perspectives.</p>
  </div>
  <p class="fd-note fd-first">The first step towards better delegation may be changing how we lead.</p>

  <div class="fd-evidence" id="research-note">
   <h3 class="h3s">Evidence, not blame</h3>
   <p>Research links unclear roles with poorer job performance. Research on psychological safety also links a climate where people can speak up with team learning. Neither finding proves that managers are usually at fault. Both give leaders a reason to examine clarity and the conditions for speaking up before attributing failure to an individual.</p>
   <blockquote class="fd-quote"><p>"a shared belief held by members of a team that the team is safe for interpersonal risk taking"</p><footer>Amy Edmondson, defining team psychological safety (<a href="https://doi.org/10.2307/2666999" target="_blank" rel="noopener noreferrer">Administrative Science Quarterly, 1999</a>)</footer></blockquote>
   <div class="fd-rnote">
    <h4>Why clarity and trust matter</h4>
    <p>A meta-analysis by Tubre and Collins (2000) found a negative association between role ambiguity and job performance. Edmondson's study of 51 work teams (1999) found that psychological safety was associated with learning behaviour. Google's internal team research also identified clear goals, roles and plans as important features of effective teams. These findings support a practical question for leaders: have we made expectations clear and made it possible for people to speak up?</p>
    <ul class="fd-src fd-refs">{ref_items}</ul>
   </div>
  </div>

  <div class="fd-loop" id="delegation-loop">
   <h3 class="h3s">The delegation loop</h3>
   <p>One pattern that can appear when expectations stay implicit. It is a proposed coaching model, not a validated causal model, and not every failure follows it.</p>
   <figure class="fd-loop-fig">
    <a href="{P}{FILES['loop_png']}"><img src="{P}{loop['web']}" width="{loop['w']}" height="{loop['h']}" alt="{esc(loop['alt'])}" loading="lazy" decoding="async"></a>
    <figcaption>{esc(LOOP_CAPTION)} <span class="fd-fig-c">Source: {esc(CREDIT_LOOP)}</span></figcaption>
   </figure>
   <ol class="fd-loop-steps">{loop_steps}</ol>
   <p class="fd-break">After step 4 the pattern tends to return to step 1. {esc(LOOP_BREAK)}</p>
   <p class="fd-quick fd-quick-s"><span>Download the diagram:</span> {dl_buttons(loop)}</p>
  </div>

  <div class="fd-better" id="better-conversation">
   <p class="fd-lv">The conversation that changes the outcome</p>
   <h3 class="h3s">A better way to ask</h3>
   <p>Imagine asking your Head of Marketing to improve lead generation. Both of you may leave the conversation thinking you have agreed, whilst imagining very different outcomes.</p>
   <div class="fd-ask">
    <div class="fd-ask-a"><h4>Instead of this</h4><p>"Can you improve our lead generation? Keep me updated."</p></div>
    <div class="fd-ask-b"><h4>Try this</h4><p>"We need more qualified enquiries from our target customers this quarter. Let's agree what qualifies as an enquiry, the target and the budget. You can choose the channels within that budget. Come to me if the agreed limits need to change. Let's review progress in two weeks. How do you see it?"</p></div>
   </div>
   <h3 class="h3s">Before you question performance, ask yourself</h3>
   <ul class="fd-prompts">{prompts}</ul>
   <p>If any answer is no, start with a conversation rather than a judgement. If expectations and support are clear but performance remains poor, address capability, workload or conduct fairly and directly.</p>
   <p class="fd-cta"><a class="b b-p" href="#decision-tool">Assess a delegation decision</a></p>
  </div>
 </div>
</section>

<section class="st st-teal" id="five-levels" aria-labelledby="fl-h">
 <div class="st-in">
  <h2 class="h2s" id="fl-h">The five levels of delegation</h2>
  <p class="lead">Delegation means giving someone responsibility for a piece of work and agreeing how much authority they have to make decisions about it.</p>
  <ol class="fd-ovlist" aria-label="The five levels at a glance">{level_overview()}</ol>
  <p class="fd-aim">Aim for the right level for each responsibility, not for Level 5.</p>
  <p>Levels 1 to 3 retain the final decision with the leader. Level 4 shares it. Level 5 transfers it within agreed limits. The right level depends on the responsibility, the person's experience and the circumstances. Delegation does not remove the leader's accountability. The recipient is also accountable for decisions within their authority.</p>
  {quick_dl(INFO[0])}
  <h3 class="h3s fd-mt">Explore each level</h3>
  <p>One example runs through all five levels: a CEO and a Head of Marketing deciding the marketing budget.</p>
  <div class="fd-tabs" role="tablist" aria-label="Delegation level">{level_tabs()}</div>
  <div class="fd-panels">{level_panels()}
  </div>
  <p class="small">{esc(LEVELS_NOTE)}</p>
  <div class="inset fd-origin" id="origins">
   <h3 class="h3s">Where the framework comes from</h3>
   <p>Decision-authority continuums are well established. Tannenbaum and Schmidt described a range of leadership behaviour from a manager who decides alone to one who lets the group decide within limits, in Harvard Business Review. Management 3.0 uses seven levels in Delegation Poker, from Tell to Delegate.</p>
   <p>The five-level formulation on this page and its terms are a Kuma Partners adaptation of these established approaches. We do not attribute this exact formulation to Tannenbaum and Schmidt or to Management 3.0. The AI ladder below is a proposed Kuma Partners framework. The sources are listed in the references.</p>
  </div>
 </div>
</section>

<section class="st st-cream" id="ai-ladder" aria-labelledby="ai-h">
 <div class="st-in">
  <h2 class="h2s" id="ai-h">The AI Delegation Ladder</h2>
  <p class="lead">{esc(LADDER_INTRO)}</p>
  <div class="fd-ladder-wrap">
   <ol class="fd-ladder" aria-label="AI Delegation Ladder, from level 5 at the top to level 1 at the bottom">{ladder_rungs()}
   </ol>
   <div class="fd-factors">
    <h3 class="h3s">How to choose the right level</h3>
    <p>{esc(LADDER_HOW)}</p>
    <ul>{ladder_factors()}</ul>
    <p class="fd-note">{esc(LADDER_RULE)}</p>
   </div>
  </div>
  <p class="small">{esc(LADDER_STATUS)}</p>
  {quick_dl(INFO[1])}
 </div>
</section>

<section class="st st-white" id="examples" aria-labelledby="ex-h">
 <div class="st-in">
  <h2 class="h2s" id="ex-h">What this looks like in practice</h2>
  <p class="lead">These illustrative examples show how the two frameworks can be used independently.</p>
  <ul class="fd-exlist">{examples_main}
  </ul>
  <details class="fd-more">
   <summary>More examples</summary>
   <ul class="fd-exlist">{examples_more}
   </ul>
  </details>
 </div>
</section>

<section class="st st-navy" id="decision-tool" aria-labelledby="dt-h">
 <div class="st-in">
  <div class="fd-pre">
   <h3 class="h3d">What could you stop deciding?</h3>
   <p>Think about the past seven days. Identify three decisions that reached your desk unnecessarily. Choose one responsibility. Agree what success looks like, who decides and when you will review progress.</p>
  </div>
  <h2 class="h2 h2d" id="dt-h">What should you delegate, and to whom?</h2>
  <p class="lead">Think of one responsibility or decision that currently takes up your time. Answer seven questions to explore how much authority you could delegate and where AI might help.</p>
  <p class="fd-priv">Your answers stay in this browser and are not sent or stored. This is a practical starting point, not a validated assessment or compliance determination.</p>
  <form class="fd-form" id="fd-form" novalidate>
   <div class="fd-f fd-f-wide"><label for="fd-resp">Responsibility or decision (optional)</label><input type="text" id="fd-resp" autocomplete="off" maxlength="140" placeholder="For example: the marketing budget"></div>
   <fieldset class="fd-fs"><legend>1. How capable is the person of taking this on?</legend>
    {radios("competence", [("low", "Low"), ("developing", "Developing"), ("solid", "Solid"), ("strong", "Strong")])}</fieldset>
   <fieldset class="fd-fs"><legend>2. How much experience do they have?</legend>
    {radios("experience", [("none", "None yet"), ("some", "Some"), ("substantial", "Substantial")])}</fieldset>
   <fieldset class="fd-fs"><legend>3. How clear is the outcome you want?</legend>
    {radios("clarity", [("unclear", "Unclear"), ("partly", "Partly clear"), ("clear", "Clear")])}</fieldset>
   <fieldset class="fd-fs"><legend>4. What happens if the decision is wrong?</legend>
    {radios("risk", [("low", "Low consequence"), ("moderate", "Moderate"), ("high", "High"), ("severe", "Severe")])}</fieldset>
   <fieldset class="fd-fs"><legend>5. How easily could the decision be reversed?</legend>
    {radios("reversibility", [("easy", "Easily"), ("effort", "With effort"), ("hard", "Hard or impossible")])}</fieldset>
   <fieldset class="fd-fs"><legend>6. How useful could AI be here?</legend>
    {radios("ai", [("none", "Not useful"), ("some", "Somewhat useful"), ("high", "Very useful")])}</fieldset>
   <fieldset class="fd-fs fd-f-wide"><legend>7. Does this involve sensitive information or regulated decisions?</legend>
    {radios("constraints", [("none", "No"), ("confidential", "Confidential business information"), ("personal", "Personal data or a regulated activity"), ("individuals", "Decisions about individuals (hiring, evaluation, pay, access)")])}</fieldset>
   <div class="fd-checks fd-f-wide" id="fd-checks" hidden>
    <h3 class="h3s">Before AI could act</h3>
    <p>Your answers would allow AI to act on its own. Answer four more questions. "Not sure" counts as a no, so that AI does not act on an unconfirmed assumption.</p>
    {check_fs("approved", "Is the AI system approved for this use in your organisation?")}
    {check_fs("tested", "Has it been tested for this specific task?")}
    {check_fs("permissions", "Are its permissions and access defined?")}
    {check_fs("monitor", "Can people monitor it and stop it at any time?")}
   </div>
   <div class="fd-f fd-f-wide fd-ctl">
    <button type="submit" class="b b-p">Show my recommendation</button>
    <button type="reset" class="b b-s fd-reset">Clear answers</button>
   </div>
   <p class="fd-err" role="alert" data-fd-err hidden></p>
  </form>
  <div class="fd-result" id="fd-result" tabindex="-1" aria-live="polite" hidden>
   <div class="fd-r-head">
    <p class="fd-lv">Your recommendation</p>
    <p class="fd-r-resp" data-r-resp hidden></p>
    <div class="fd-r-two">
     <div><p class="fd-k">Human delegation</p><h3 class="h3d" data-r-level></h3><p data-r-line></p></div>
     <div><p class="fd-k">AI delegation</p><h3 class="h3d" data-r-ai></h3><p data-r-ai-line></p></div>
    </div>
   </div>
   <div class="fd-r-grid">
    <section class="fd-r-wide"><h4>Why this combination?</h4><ul data-r-reasons></ul></section>
    <section><h4>Your next conversation</h4><p class="fd-conv" data-r-conversation></p></section>
    <section><h4>Agree before you start</h4><ul data-r-agree></ul></section>
    <section class="fd-r-wide">
     <details class="fd-r-more"><summary>Limits, oversight, escalation and review</summary>
      <div class="fd-r-more-g">
       <div><h4>Human oversight</h4><ul data-r-oversight></ul></div>
       <div><h4>Limits</h4><ul data-r-boundaries></ul></div>
       <div><h4>Escalate when</h4><ul data-r-escalation></ul></div>
       <div><h4>Review</h4><ul data-r-review></ul></div>
       <div class="fd-r-wide"><h4>What would allow a higher level</h4><ul data-r-lifts></ul></div>
      </div>
     </details>
    </section>
   </div>
   <div class="fd-r-agree">
    <h4>Your personalised agreement</h4>
    <p>Add names if you wish. The download is generated on this page from your answers and is never uploaded. The blank worksheet is a separate PDF in the downloads below.</p>
    <div class="fd-agr-f">
     <label>Delegated by<input type="text" data-a="leader" maxlength="80" autocomplete="off"></label>
     <label>Named decision-maker<input type="text" data-a="owner" maxlength="80" autocomplete="off"></label>
     <label class="fd-wide">Why it matters<input type="text" data-a="why" maxlength="200" autocomplete="off"></label>
     <label>Agreed outcome and deadline<input type="text" data-a="outcome" maxlength="200" autocomplete="off"></label>
     <label>Success indicators<input type="text" data-a="indicators" maxlength="200" autocomplete="off"></label>
    </div>
    <p class="fd-ctl">
     <button type="button" class="b b-p" data-fd-download>Download my delegation agreement</button>
     <button type="button" class="b b-s" data-fd-copy>Copy recommendation</button>
     <button type="button" class="b b-s" data-fd-print>Print</button>
     <button type="button" class="b b-s" data-fd-again>Assess another responsibility</button>
    </p>
    <p class="ws-status" role="status" aria-live="polite" data-fd-status></p>
    <pre class="fd-print-only" data-fd-printable aria-hidden="true"></pre>
    <p class="fd-sched">Ready to hold the conversation? <button type="button" class="inv-b" data-open="scan">Schedule a conversation with us</button></p>
   </div>
   <p class="small fd-disc">This is a practical starting point, not a validated assessment or compliance determination. Not legal advice. The recommendation is the highest arrangement your answers support at present, not a target.</p>
  </div>
  <details class="fd-logic">
   <summary>How the recommendation is worked out</summary>
   <p>There is no score. Each answer sets a ceiling on the delegation level, and the recommendation is the lowest ceiling. One weak answer therefore always holds the level down.</p>
   <table>
    <caption class="fd-sr">Ceiling on the human delegation level for each answer</caption>
    <thead><tr><th scope="col">Question</th><th scope="col">Answer and highest level allowed</th></tr></thead>
    <tbody>
     <tr><th scope="row">Capability</th><td>Low 2 · Developing 3 · Solid 4 · Strong 5</td></tr>
     <tr><th scope="row">Experience</th><td>None 3 · Some 4 · Substantial 5</td></tr>
     <tr><th scope="row">Clarity of outcome</th><td>Unclear 3 · Partly 4 · Clear 5</td></tr>
     <tr><th scope="row">If the decision is wrong</th><td>Low 5 · Moderate 5 · High 4 · Severe 3</td></tr>
     <tr><th scope="row">Reversibility</th><td>Easy 5 · With effort 5 · Hard 4</td></tr>
     <tr><th scope="row">Sensitive or regulated</th><td>None 5 · Confidential 5 · Personal data or regulated 4 · Decisions about individuals 4</td></tr>
    </tbody>
   </table>
   <p>The AI level has its own ceilings and is also held to the human level. It never goes above Draft for decisions about individuals or personal data, and never above Act with approval unless the human level is 5. Act within agreed limits needs a clear, low-risk, reversible, unconstrained task. If you say AI would not be useful, the recommendation is no AI.</p>
   <p>Where AI could act (Level 4 or 5), four further checks apply: an approved system, tested for this task, permissions defined, and the ability to monitor and stop it. If the system is not approved, the recommendation is no AI for now. If any other check is a no or not known, AI is held at Level 3 or below. Level 4 means each specific action is approved by a named person.</p>
   <p>These rules are a starting point. They do not replace a legal or compliance assessment, and a vendor's product safeguards are not a legal requirement being met. The full rules and tests are in the repository at <code>tools/delegation-resource/DECISION-LOGIC.md</code>.</p>
  </details>
 </div>
</section>

<section class="st st-cream" id="downloads" aria-labelledby="dl-h">
 <div class="st-in">
  <h2 class="h2s" id="dl-h">Put delegation into practice</h2>
  <p class="lead">Use these resources in your next leadership meeting, share them with your team or run your own delegation workshop. Everything is free to download. No registration required.</p>
  <div class="fd-pack">
   <div>
    <h3>The complete toolkit</h3>
    <p>The infographics, the delegation loop, the agreement, the workshop guide and the QR code in one ZIP.</p>
    <p class="small">ZIP, {size(FILES['zip'])}</p>
   </div>
   <a class="b b-p" href="{P}{FILES['zip']}" download>Download the complete toolkit</a>
  </div>
  <ul class="fd-figs">{figs}
  </ul>
  <ul class="fd-dls">{dl}
  </ul>
  <section class="share" aria-labelledby="fd-qr-h">
   <img class="ne-qr" src="{P}{FILES['qr_png']}" width="112" height="112" alt="QR code linking to {URL}" loading="lazy" decoding="async">
   <div>
    <h3 id="fd-qr-h">Share this resource</h3>
    <p>Scan or download this QR code for a slide, a poster or a workshop. It always points to this page.</p>
    <p class="ne-links"><a href="{P}{FILES['qr_png']}" download>Download QR code (PNG)</a><span class="ne-sep" aria-hidden="true"> · </span><a href="{P}{FILES['qr_svg']}" download>Download QR code (SVG)</a></p>
    <p class="ne-url"><span id="fd-url">{URL}</span> <button type="button" class="ne-copy" data-fd-copylink aria-describedby="fd-url" hidden>Copy link</button> <span class="ne-copied" role="status" aria-live="polite" data-fd-copied></span></p>
   </div>
  </section>
 </div>
</section>

<section class="st st-white" id="governance" aria-labelledby="gov-h">
 <div class="st-in">
  <h2 class="h2s" id="gov-h">Responsible AI and governance</h2>
  <ul class="fd-govs">{gov_short}</ul>
  <details class="fd-more">
   <summary>Expand for details</summary>
   <ul class="fd-gov">{gov_items}</ul>
  </details>
  <p class="fd-note-l">Human review alone does not guarantee compliance. This is not legal advice. Check your own situation with your data protection officer, legal adviser or compliance function.</p>
  <h3 class="h3s fd-mt" id="sources">Sources and references</h3>
  <ul class="fd-src">{src_items}</ul>
  <p class="small">Links open in a new tab. The research references for the leadership section are listed under Evidence, not blame, above. The Necessary Endings resource draws on Henry Cloud's book of the same name.</p>
 </div>
</section>

<section class="st st-cream" id="faq" aria-labelledby="faq-h">
 <div class="st-in">
  <h2 class="h2s" id="faq-h">Frequently asked questions</h2>
  <div class="fd-faq">{faq_items}</div>
 </div>
</section>

<section class="st st-navy" id="work-with-us" aria-labelledby="cta-h">
 <div class="st-in">
  <h2 class="h2 h2d" id="cta-h">What would happen if fewer decisions depended on you?</h2>
  <div class="prose fd-cta-t">
   <p>We know how difficult it can be to let go. As current and former CEOs, founders and serial entrepreneurs, we have faced many of these challenges ourselves.</p>
   <p>At Kuma Partners, we combine that experience with executive coaching, leadership development and strategic advisory to help leadership teams think differently, make better decisions and build businesses that depend less on any one individual.</p>
   <p>If this resource has raised questions about how your leadership team works, we would be happy to explore them with you.</p>
  </div>
  <p class="fd-cta"><button type="button" class="b b-p fd-btn" data-open="scan">Let's have a conversation</button></p>
  <ul class="fd-links">
   <li><a href="/alignment-sprint">Executive advisory <span aria-hidden="true">→</span></a></li>
   <li><a href="/offsite/">Leadership offsites <span aria-hidden="true">→</span></a></li>
  </ul>
 </div>
</section>

</main>

'''
    tail = '''
<script src="/index-v2.js" defer></script>
<script src="/resources/delegation-logic.js" defer></script>
<script src="/resources/delegation.js" defer></script>
</body>
</html>
'''
    return head + shell_top + main + shell_bottom + tail


if __name__ == "__main__":
    OUT.parent.mkdir(parents=True, exist_ok=True)
    text = build()
    OUT.write_text(text, encoding="utf-8")
    assert "\u2014" not in text, "em dash found"
    print("wrote", OUT, len(text))
