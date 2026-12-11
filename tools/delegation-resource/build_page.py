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
from content import LEVELS, LADDER, LADDER_FACTORS, PRINCIPLES, URL, TITLE  # noqa: E402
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
DESC = ("The five levels of delegation, from Direct to Delegate, and where AI fits at each. Free decision tool, AI Delegation Ladder, agreement and team workshop.")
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
    "qr_png": "five-levels-of-delegation-qr-code.png",
    "qr_svg": "five-levels-of-delegation-qr-code.svg",
}
P = "/assets/resources/five-levels-of-delegation/"

# ------------------------------------------------------------------ FAQ
FAQ = [
    ("What are the five levels of delegation?",
     "Direct (I decide, you execute), Explain (I decide and explain why), Consult (you advise, I decide), Co-decide (we decide together) and Delegate (you decide and act within agreed boundaries). The levels describe how much decision authority moves from the leader to the team member."),
    ("What is the difference between delegating a task and delegating decision authority?",
     "A task is work someone carries out. Decision authority is the right to choose how the work is done and what is done next. Many leaders hand over tasks but keep every decision, which is why they still become the bottleneck."),
    ("Is Level 5 always the best level?",
     "No. The aim is appropriate autonomy, not maximum autonomy. A high-risk, hard-to-reverse or poorly defined decision often belongs at a lower level, whatever the person's seniority."),
    ("How do I choose the right delegation level?",
     "Look at the specific responsibility. Consider the person's competence and experience for it, how clear the expected outcome is, the cost of a wrong decision, whether it can be reversed and any confidentiality or regulatory limits. The decision tool on this page applies these questions with transparent rules."),
    ("Does the right level depend on the person?",
     "It depends on the person and the responsibility together. The same executive can be at Level 5 for one responsibility and Level 3 for another. Avoid labelling people permanently as beginners or experts."),
    ("Can I delegate decisions to AI?",
     "You can delegate parts of the work to AI, and in low-risk, reversible and well-monitored cases you can let it act within defined boundaries. Decisions about people, money and regulated activities need human review. The AI Delegation Ladder on this page shows five degrees of AI autonomy."),
    ("Who is accountable when AI is involved?",
     "A human is. Delegating a responsibility to a person and that person using AI are two separate decisions, and the leader who delegates stays ultimately accountable. AI can accelerate analysis and execution. It does not remove human accountability."),
    ("Which decisions should not be left to AI without human review?",
     "Recruitment, employee evaluation, financial commitments and regulated activities, among others. Keep a named person responsible, apply the relevant data protection and compliance checks and be able to explain and reverse the outcome."),
    ("Where does the framework come from?",
     "Decision-authority continuums have a long history in leadership thinking, including Tannenbaum and Schmidt and Delegation Poker. The five-level formulation, the AI contribution at each level and the AI Delegation Ladder are the Kuma Partners adaptation. We do not attribute them to those sources."),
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
     <div class="fd-box"><h4>What the leader owns</h4><p>{esc(L["leader"])}</p></div>
     <div class="fd-box"><h4>What the team member owns</h4><p>{esc(L["team"])}</p></div>
     <div class="fd-box fd-ai"><h4>How AI can contribute</h4><p>{esc(L["ai"])}</p></div>
     <div class="fd-box"><h4>Where human judgement stays</h4><p>{esc(L["judgement"])}</p></div>
     <div class="fd-box fd-warn"><h4>What can go wrong</h4><p>{esc(L["wrong"])}</p></div>
     <div class="fd-box fd-ex"><h4>Example: the quarterly marketing budget</h4><p>{esc(L["example"])}</p></div>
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


def authority_diagram():
    cols = []
    team = ["Executes", "Understands and asks", "Advises", "Decides jointly", "Decides within limits"]
    for L, t in zip(LEVELS, team):
        n = L["n"]
        steps = "".join(f'<i class="{"on" if k < n else ""}"></i>' for k in range(5))
        cols.append(f'''
    <li class="fd-col">
     <p class="fd-lv">Level {n}</p>
     <h3>{esc(L["name"])}</h3>
     <div class="fd-meter" aria-hidden="true">{steps}</div>
     <p class="fd-team"><span class="fd-k">Team member</span>{esc(t)}</p>
     <p class="fd-aic"><span class="fd-k">AI can</span>{esc(L["short_ai"])}</p>
    </li>''')
    return "".join(cols)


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
      <h4>Business example</h4><p>{esc(L["example"])}</p>
     </div>
    </li>''')
    return "".join(out)


def ladder_factors():
    return "".join(f'<li><h3>{esc(t)}</h3><p>{esc(d)}</p></li>' for t, d in LADDER_FACTORS)


EXAMPLES = [
    ("Strategic planning", "Level 3, Consult", "Recommend",
     "The CEO asks the leadership team for options and decides after hearing every view. AI prepares market summaries, builds scenarios and challenges the assumptions in the plan.",
     "Choosing the strategy and the trade-offs. These are leadership judgements.",
     "Asking AI to write the strategy and adopting it because it reads well."),
    ("Financial reporting", "Level 5, Delegate", "Draft",
     "The finance lead owns the monthly close within agreed limits and escalates exceptions. AI drafts the variance commentary and flags unusual entries.",
     "Signing off the numbers. The finance lead stays accountable for what is reported.",
     "AI posting entries or sending figures to investors with nobody reviewing them."),
    ("Recruitment", "Level 4, Co-decide", "Assist",
     "The CEO and hiring manager agree the shortlist and the hire together. AI helps draft the role description, schedule interviews and tidy notes.",
     "Judging people. Hiring decisions stay with accountable humans and need a compliance check.",
     "AI screening candidates out or ranking people with no human review. Recruitment systems can fall into the high-risk category of the EU AI Act, so check your use."),
    ("Customer operations", "Level 5, Delegate", "Execute within boundaries",
     "The support lead decides how to handle cases within a refund limit and escalation rules. AI sorts tickets, sends standard replies and flags unusual cases.",
     "Complaints, exceptions and goodwill decisions.",
     "AI promising refunds or contract changes with no limit and no escalation route."),
    ("Cross-functional project", "Level 4, Co-decide", "Draft",
     "The project lead and the functional heads agree priorities together. AI drafts status summaries, keeps the risk log and prepares meeting notes.",
     "Resolving conflicts between functions and choosing what gives way.",
     "AI re-prioritising other teams' work without the owners agreeing."),
]


def examples_rows():
    out = []
    for name, lvl, ai, how, human, bad in EXAMPLES:
        out.append(f'''
    <li class="fd-exrow">
     <h3>{esc(name)}</h3>
     <p class="fd-exlv"><span>{esc(lvl)}</span><span>AI: {esc(ai)}</span></p>
     <h4>How it works</h4><p>{esc(how)}</p>
     <h4>Where human judgement stays</h4><p>{esc(human)}</p>
     <h4>Inappropriate version</h4><p class="fd-badp">{esc(bad)}</p>
    </li>''')
    return "".join(out)


GOV = [
    ("Human accountability", "A named person owns every delegated responsibility and every AI use. Accountability cannot be delegated to a tool."),
    ("Confidentiality and data protection", "Decide which information may enter which tool. Use approved tools. Keep confidential and personal data out of tools nobody has assessed."),
    ("GDPR considerations", "Where personal data is involved, check the lawful basis, data minimisation and the rules on solely automated decisions with significant effects on people (Article 22). Ask your data protection officer or adviser."),
    ("EU AI Act", "Check whether your use falls under the high-risk rules, for example some employment uses. Organisations that use AI systems also have AI literacy duties under Article 4, and high-risk systems need effective human oversight (Article 14). This page is not legal advice."),
    ("Access permissions", "Give AI the least access it needs. Separate read, draft and act permissions, and review them on a schedule."),
    ("Reliability and verification", "Test AI on your own cases before relying on it. Check outputs against sources, especially numbers and quotations."),
    ("Bias and discrimination", "Look for unequal outcomes between groups, particularly in decisions about people. Keep a human able to explain and change the result."),
    ("Monitoring and auditability", "Keep records of what AI did, who approved it and what changed. Sample them on a fixed cycle."),
    ("Escalation and human intervention", "Agree in advance when AI output must go to a person, who that person is and how the workflow is stopped."),
]

SOURCES = [
    ("Tannenbaum and Schmidt, How to Choose a Leadership Pattern", "Harvard Business Review. First published 1958, reprinted as an HBR Classic.", "https://store.hbr.org/product/how-to-choose-a-leadership-pattern-hbr-classic/73311?searchid=0"),
    ("Management 3.0, Delegation Poker", "Seven levels of delegation: Tell, Sell, Consult, Agree, Advise, Inquire and Delegate.", "https://management30.com/product/delegation-poker"),
    ("Regulation (EU) 2024/1689, the AI Act", "Official text on EUR-Lex.", "https://eur-lex.europa.eu/eli/reg/2024/1689/en"),
    ("AI Act, Article 14: human oversight", "European Commission AI Act Service Desk.", "https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-14"),
    ("AI literacy, questions and answers (Article 4)", "European Commission.", "https://digital-strategy.ec.europa.eu/en/faqs/ai-literacy-questions-answers"),
    ("GDPR, Article 22: automated individual decision-making", "Text of Regulation (EU) 2016/679 as adopted.", "https://www.legislation.gov.uk/eur/2016/679/article/22/adopted"),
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
    {"key": "inf", "web": "five-levels-of-delegation-infographic-web.webp", "name": "Five Levels of Delegation in the Age of AI: infographic",
     "alt": "Infographic of the five levels of delegation as an isometric staircase: Level 1 Direct, Level 2 Explain, Level 3 Consult, Level 4 Co-decide and Level 5 Delegate, with what the leader owns, what the team member owns and how AI can help at each level. Kuma Partners, www.kuma.partners.",
     "caption": "The five levels of delegation, from Direct to Delegate, with the AI contribution at each level. Level 5 is the most autonomy, not the default target.",
     "text": "Each step moves decision authority from the leader to the team member. At every level the leader stays accountable and AI supports the work without owning the decision.",
     "pdf": "inf_pdf", "png": "inf_png", "svg": "inf_svg"},
    {"key": "lad", "web": "ai-delegation-ladder-infographic-web.webp", "name": "The AI Delegation Ladder: infographic",
     "alt": "Infographic of the AI Delegation Ladder with five rungs: Assist, Draft, Recommend, Execute with approval and Execute within boundaries, showing the human oversight and a business example for each rung. Kuma Partners, www.kuma.partners.",
     "caption": "The AI Delegation Ladder: five levels of AI autonomy and the human oversight each one needs. A proposed Kuma Partners framework.",
     "text": "The rung depends on the consequence of an error, reversibility, reliability, confidentiality and your ability to monitor the system. More AI autonomy needs more control, not less.",
     "pdf": "lad_pdf", "png": "lad_png", "svg": "lad_svg"},
]
CREDIT = "Kuma Partners, www.kuma.partners. Adapted from established decision-authority thinking; see the sources on this page."


def fig_card(i):
    ls = "".join(f'<a class="b b-s" href="{P}{FILES[k]}" download>{esc(lbl)} ({size(FILES[k])})</a>' for lbl, k in (("PDF, A3", i["pdf"]), ("PNG", i["png"]), ("SVG", i["svg"])))
    return f'''
    <li class="fd-fig-li"><figure class="fd-fig">
     <a href="{P}{FILES[i["png"]]}"><img src="{P}{i["web"]}" width="1188" height="1680" alt="{esc(i["alt"])}" loading="lazy" decoding="async"></a>
     <figcaption><span class="fd-fig-t">{esc(i["name"])}</span> {esc(i["caption"])} <span class="fd-fig-s">{esc(i["text"])}</span> <span class="fd-fig-c">Source: {esc(CREDIT)}</span></figcaption>
     <p class="fd-dl-b">{ls}</p>
    </figure></li>'''


def build():
    figs = "".join(fig_card(i) for i in INFO)
    dl = "".join([
        dl_card("Executive Delegation Agreement", "A printable worksheet: responsibility, decision owner, level, boundaries, AI use, approvals, escalation, success indicators and review date.",
                "thumb-agreement.webp",
                [(f"PDF, A4 ({size(FILES['agr'])})", FILES["agr"])],
                f"A4 PDF, {pages(FILES['agr'])} pages"),
        dl_card("Leadership Team Workshop", "A 60-minute facilitator's guide for executive teams, with timings, prompts and outputs.",
                "thumb-workshop.webp",
                [(f"PDF, A4 ({size(FILES['ws'])})", FILES["ws"])],
                f"A4 PDF, {pages(FILES['ws'])} pages"),
    ])
    faq_items = "".join(f'<details class="fd-q"><summary>{esc(q)}</summary><p>{esc(a)}</p></details>' for q, a in FAQ)
    gov_items = "".join(f'<li><h3>{esc(t)}</h3><p>{esc(d)}</p></li>' for t, d in GOV)
    src_items = "".join(f'<li><a href="{u}" target="_blank" rel="noopener noreferrer">{esc(t)}</a><span> {esc(d)}</span></li>' for t, d, u in SOURCES)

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
                "keywords": "five levels of delegation, levels of delegation, AI delegation framework, what to delegate to AI, delegation in leadership, AI delegation, executive delegation, decision-making authority, leadership autonomy, AI and leadership, organisational effectiveness",
                "author": {"@type": "Person", "name": "Dr. Sven Mulfinger", "url": "https://www.kuma.partners/partners#sven-mulfinger", "jobTitle": "Founding Partner",
                           "worksFor": {"@type": "Organization", "name": "Kuma Partners", "url": "https://www.kuma.partners/"}},
                "publisher": {"@type": "Organization", "name": "Kuma Partners", "url": "https://www.kuma.partners/",
                              "logo": {"@type": "ImageObject", "url": "https://www.kuma.partners/assets/logo-icon.png"}},
                "disclaimer": "A practical decision aid and a Kuma Partners adaptation of established decision-authority thinking. Not a validated assessment and not legal advice.",
                "isPartOf": {"@type": "CollectionPage", "name": "Executive resources", "url": "https://www.kuma.partners/resources/"},
            },
            *[{
                "@type": "ImageObject",
                "@id": URL + "#image-" + i["key"],
                "name": i["name"],
                "caption": i["caption"],
                "description": i["alt"],
                "contentUrl": URL_BASE + P + FILES[i["png"]],
                "url": URL_BASE + P + FILES[i["png"]],
                "thumbnailUrl": URL_BASE + P + i["web"],
                "encodingFormat": "image/png",
                "width": 3564, "height": 5040,
                "creditText": CREDIT,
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
    <p class="ne-sub">Building autonomous teams, making better decisions and creating executive capacity in an AI-enabled organisation.</p>
    <p class="fd-question">If every important decision still needs your approval, are you building a business or becoming its bottleneck?</p>
    <p class="lead">Delegation is not about handing out tasks. It is about transferring decision authority, developing people and creating the capacity to work on what needs your attention. AI adds a second question: whether a piece of work goes to a person, to an AI-enabled workflow or to both.</p>
    <p class="fd-cta">
     <a class="b b-p" href="#five-levels">Explore the five levels</a>
     <a class="b b-s" href="#decision-tool">Assess your delegation approach</a>
    </p>
    <p class="ne-by">Curated by Dr. Sven Mulfinger · Kuma Partners · Updated 11 December 2026</p>
   </div>
   <div class="fd-hero-art" aria-hidden="true">{hero_svg()}</div>
  </div>
 </div>
</section>

<nav class="fd-subnav" aria-label="On this page">
 <div class="fd-subnav-in">
  <a href="#why">Why it matters</a><a href="#five-levels">Five levels</a><a href="#ai-ladder">AI ladder</a><a href="#decision-tool">Decision tool</a><a href="#calculator">Calculator</a><a href="#examples">Examples</a><a href="#stop-delegate-automate">With Necessary Endings</a><a href="#governance">Governance</a><a href="#downloads">Downloads</a><a href="#faq">FAQ</a>
 </div>
</nav>

<section class="st st-white" id="why" aria-labelledby="why-h">
 <div class="st-in">
  <div class="prose">
   <h2 class="h2s" id="why-h">Delegation is a transfer of authority, not a list of tasks</h2>
   <p>Most leaders delegate work and keep the decisions. The team executes, then waits for approval. Speed drops, good people stop thinking for themselves and the leader becomes the place where everything queues.</p>
   <p>Delegating well means deciding, for each responsibility, how much of the decision moves to someone else. It develops people, creates organisational capacity and frees the leader for the work only the leader can do.</p>
  </div>
  <div class="fd-three">
   <div class="card"><h3>Decision authority</h3><p>Who has the right to choose. This is what the five levels describe.</p></div>
   <div class="card"><h3>Execution responsibility</h3><p>Who carries the work out. It can sit with a different person from the one who decides.</p></div>
   <div class="card"><h3>Ultimate accountability</h3><p>Who answers for the result. It stays with the leader who delegates, and with the organisation, at every level.</p></div>
  </div>
  <div class="inset">
   <p>AI adds a second delegation decision. A leader can delegate a responsibility to a person whilst that person delegates parts of the work to AI. These are two different decisions, and each needs its own boundaries.</p>
   <p>AI can accelerate analysis and execution. It does not remove human accountability.</p>
  </div>
 </div>
</section>

<section class="st st-teal" id="five-levels" aria-labelledby="fl-h">
 <div class="st-in">
  <h2 class="h2s" id="fl-h">The five levels of delegation</h2>
  <p class="lead">Choose a level to see what each side owns, how AI contributes, where human judgement stays and what can go wrong. One example runs through all five: a CEO delegating the quarterly marketing budget. The example is hypothetical.</p>
  <div class="fd-tabs" role="tablist" aria-label="Delegation level">{level_tabs()}</div>
  <div class="fd-panels">{level_panels()}
  </div>
  <h3 class="h3s fd-mt">How the levels relate</h3>
  <p>As the level rises, the team member holds more of the decision. Human accountability does not move. The AI contribution changes with the level, from structuring instructions to monitoring exceptions.</p>
  <ol class="fd-cols">{authority_diagram()}
  </ol>
  <p class="fd-acc"><span>Accountability stays with the leader at every level</span></p>
  <div class="fd-principles">
   <h3 class="h3s">Four principles to keep in mind</h3>
   <ul>{"".join(f"<li>{esc(p)}</li>" for p in PRINCIPLES)}</ul>
  </div>
  <div class="inset fd-origin" id="origins">
   <h3 class="h3s">Where the framework comes from</h3>
   <p>Decision-authority continuums are well established. Tannenbaum and Schmidt described a range of leadership behaviour from a manager who decides alone to one who lets the group decide within limits, in Harvard Business Review. Management 3.0 uses seven levels in Delegation Poker, from Tell to Delegate.</p>
   <p>The five-level formulation on this page, its terms, the AI contribution at each level and the AI Delegation Ladder are the Kuma Partners adaptation. We do not attribute this exact formulation to Tannenbaum and Schmidt or to Management 3.0. The sources are listed in the references below.</p>
  </div>
 </div>
</section>

<section class="st st-white" id="examples" aria-labelledby="ex-h">
 <div class="st-in">
  <h2 class="h2s" id="ex-h">Five more executive examples</h2>
  <p class="lead">All examples are hypothetical. Each shows where leadership, decision authority and AI support meet, and what an inappropriate version looks like.</p>
  <ul class="fd-exlist">{examples_rows()}
  </ul>
  <div class="band"><p>Where a decision affects a person's job, pay, evaluation or access to a service, or commits money, or falls under a regulated activity, keep a human reviewer and run the compliance check first.</p></div>
 </div>
</section>

<section class="st st-cream" id="ai-ladder" aria-labelledby="ai-h">
 <div class="st-in">
  <h2 class="h2s" id="ai-h">The AI Delegation Ladder</h2>
  <p class="lead">A second framework for a second question: how much autonomy should AI have for this piece of work? It is a proposed Kuma Partners practical framework. It is not a scientifically validated assessment.</p>
  <div class="fd-ladder-wrap">
   <ol class="fd-ladder" aria-label="AI Delegation Ladder, from rung 5 at the top to rung 1 at the bottom">{ladder_rungs()}
   </ol>
   <div class="fd-factors">
    <h3 class="h3s">What sets the rung</h3>
    <p>The right rung depends on the consequences of errors, how reversible the action is, how reliable the system has proved, confidentiality, regulatory requirements and your ability to monitor it.</p>
    <ul>{ladder_factors()}</ul>
    <p class="fd-note">More AI autonomy needs more control, not less.</p>
   </div>
  </div>
  <p class="small">The ladder and the five levels answer different questions. The five levels describe what a leader hands to a person. The ladder describes what that person, or the organisation, hands to AI.</p>
 </div>
</section>

<section class="st st-navy" id="decision-tool" aria-labelledby="dt-h">
 <div class="st-in">
  <h2 class="h2 h2d" id="dt-h">Delegation decision tool</h2>
  <p class="lead">Assess one responsibility or decision. Answer seven questions and get a suggested delegation level, the AI involvement that fits, oversight, boundaries, escalation conditions and a review arrangement.</p>
  <p class="fd-priv">Everything runs in your browser. Nothing you type is sent, saved or logged. This is a practical decision aid. It is not a validated psychological or organisational assessment. The rules are published in the repository and summarised below.</p>
  <form class="fd-form" id="fd-form" novalidate>
   <div class="fd-f fd-f-wide"><label for="fd-resp">Responsibility or decision (optional)</label><input type="text" id="fd-resp" autocomplete="off" maxlength="140" placeholder="For example: the quarterly marketing budget"></div>
   <fieldset class="fd-fs"><legend>Competence for this specific responsibility</legend>
    <label><input type="radio" name="competence" value="low"> Low</label><label><input type="radio" name="competence" value="developing"> Developing</label><label><input type="radio" name="competence" value="solid"> Solid</label><label><input type="radio" name="competence" value="strong"> Strong</label></fieldset>
   <fieldset class="fd-fs"><legend>Previous experience with it</legend>
    <label><input type="radio" name="experience" value="none"> None yet</label><label><input type="radio" name="experience" value="some"> Some</label><label><input type="radio" name="experience" value="substantial"> Substantial</label></fieldset>
   <fieldset class="fd-fs"><legend>Clarity of the expected outcome</legend>
    <label><input type="radio" name="clarity" value="unclear"> Unclear</label><label><input type="radio" name="clarity" value="partly"> Partly clear</label><label><input type="radio" name="clarity" value="clear"> Clear</label></fieldset>
   <fieldset class="fd-fs"><legend>Consequence of a wrong decision</legend>
    <label><input type="radio" name="risk" value="low"> Low</label><label><input type="radio" name="risk" value="moderate"> Moderate</label><label><input type="radio" name="risk" value="high"> High</label><label><input type="radio" name="risk" value="severe"> Severe</label></fieldset>
   <fieldset class="fd-fs"><legend>Can the decision be reversed?</legend>
    <label><input type="radio" name="reversibility" value="easy"> Easily</label><label><input type="radio" name="reversibility" value="effort"> With effort</label><label><input type="radio" name="reversibility" value="hard"> Hard or impossible</label></fieldset>
   <fieldset class="fd-fs"><legend>Potential for AI assistance</legend>
    <label><input type="radio" name="ai" value="none"> None</label><label><input type="radio" name="ai" value="some"> Some</label><label><input type="radio" name="ai" value="high"> High</label></fieldset>
   <fieldset class="fd-fs fd-f-wide"><legend>Confidentiality or regulatory constraints</legend>
    <label><input type="radio" name="constraints" value="none"> None</label><label><input type="radio" name="constraints" value="confidential"> Confidential business information</label><label><input type="radio" name="constraints" value="personal"> Personal data or a regulated activity</label><label><input type="radio" name="constraints" value="individuals"> Decisions about individuals (hiring, evaluation, pay, access)</label></fieldset>
   <div class="fd-f fd-f-wide fd-ctl">
    <button type="submit" class="b b-p">Show suggestion</button>
    <button type="reset" class="b b-s fd-reset">Start again</button>
   </div>
   <p class="fd-err" role="alert" data-fd-err hidden></p>
  </form>
  <div class="fd-result" id="fd-result" tabindex="-1" aria-live="polite" hidden>
   <div class="fd-r-head">
    <p class="fd-lv" data-r-kicker>Suggested human delegation level</p>
    <h3 class="h3d" data-r-level></h3>
    <p data-r-line></p>
   </div>
   <div class="fd-r-grid">
    <section><h4>Why this level</h4><ul data-r-reasons></ul><ul class="fd-r-warn" data-r-warnings></ul></section>
    <section><h4>Suggested AI involvement</h4><p class="fd-r-ai" data-r-ai></p><p data-r-ai-line></p></section>
    <section><h4>Required human oversight</h4><ul data-r-oversight></ul></section>
    <section><h4>Recommended boundaries</h4><ul data-r-boundaries></ul></section>
    <section><h4>Escalate when</h4><ul data-r-escalation></ul></section>
    <section><h4>Suggested review</h4><ul data-r-review></ul></section>
    <section class="fd-r-wide"><h4>What would allow a higher level</h4><ul data-r-lifts></ul></section>
   </div>
   <div class="fd-r-agree">
    <h4>Delegation agreement</h4>
    <p>Add names if you wish, then download or print the agreement. It is generated on this page and never uploaded.</p>
    <div class="fd-agr-f">
     <label>Delegated by<input type="text" data-a="leader" maxlength="80" autocomplete="off"></label>
     <label>Decision owner<input type="text" data-a="owner" maxlength="80" autocomplete="off"></label>
     <label class="fd-wide">Expected outcome and success indicators<input type="text" data-a="outcome" maxlength="200" autocomplete="off"></label>
    </div>
    <p class="fd-ctl">
     <button type="button" class="b b-p" data-fd-copy>Copy result</button>
     <button type="button" class="b b-s" data-fd-print>Print result</button>
     <button type="button" class="b b-s" data-fd-download>Download agreement (text)</button>
    </p>
    <p class="ws-status" role="status" aria-live="polite" data-fd-status></p>
    <pre class="fd-print-only" data-fd-printable aria-hidden="true"></pre>
   </div>
   <p class="small fd-disc">A practical decision aid by Kuma Partners. Not a validated psychological or organisational assessment and not legal advice. The suggestion is the highest level your answers support, not a target.</p>
  </div>
  <details class="fd-logic">
   <summary>How the suggestion is worked out</summary>
   <p>There is no score. Each answer sets a ceiling on the delegation level, and the suggestion is the lowest ceiling. One weak answer therefore always holds the level down.</p>
   <table>
    <caption class="fd-sr">Ceiling on the human delegation level for each answer</caption>
    <thead><tr><th scope="col">Question</th><th scope="col">Answer and highest level allowed</th></tr></thead>
    <tbody>
     <tr><th scope="row">Competence</th><td>Low 2 · Developing 3 · Solid 4 · Strong 5</td></tr>
     <tr><th scope="row">Experience</th><td>None 3 · Some 4 · Substantial 5</td></tr>
     <tr><th scope="row">Clarity of outcome</th><td>Unclear 3 · Partly 4 · Clear 5</td></tr>
     <tr><th scope="row">Consequence of error</th><td>Low 5 · Moderate 5 · High 4 · Severe 3</td></tr>
     <tr><th scope="row">Reversibility</th><td>Easy 5 · With effort 5 · Hard 4</td></tr>
     <tr><th scope="row">Constraints</th><td>None 5 · Confidential 5 · Personal data or regulated 4 · Decisions about individuals 4</td></tr>
    </tbody>
   </table>
   <p>The AI level has its own ceilings and is also held to the human level. AI never goes above Draft for decisions about individuals or personal data, never above Execute with approval unless the human level is 5, and Execute within boundaries needs a low-risk, reversible, clear, unconstrained task. If you rate the potential for AI as none, no AI use is suggested.</p>
   <p>The full rules and the tests are in the repository at <code>tools/delegation-resource/DECISION-LOGIC.md</code>.</p>
  </details>
 </div>
</section>

<section class="st st-white" id="calculator" aria-labelledby="calc-h">
 <div class="st-in">
  <h2 class="h2s" id="calc-h">Delegation opportunity calculator</h2>
  <p class="lead">Estimate how much executive capacity better delegation and appropriate AI support could release, and what that time might be worth. Use it to start a conversation about where executive time creates the most value.</p>
  <p class="fd-priv fd-priv-l">All numbers are your own assumptions, calculated in your browser. Nothing is sent or saved. The example values are hypothetical.</p>
  <div class="fd-calc">
   <form class="fd-cform" id="fd-calc" novalidate>
    <div class="fd-f"><label for="c-n">Number of executives</label><input id="c-n" inputmode="decimal" type="number" min="0" step="1" value="5"></div>
    <div class="fd-f"><label for="c-h">Potentially delegable hours per executive per week</label><input id="c-h" inputmode="decimal" type="number" min="0" max="80" step="0.5" value="4"></div>
    <div class="fd-f"><label for="c-w">Working weeks per year</label><input id="c-w" inputmode="decimal" type="number" min="0" max="52" step="1" value="46"></div>
    <div class="fd-f"><label for="c-r">Estimated hourly executive cost</label><input id="c-r" inputmode="decimal" type="number" min="0" step="5" value="150"></div>
    <div class="fd-f"><label for="c-s">Estimated share of that time you could recover (%)</label><input id="c-s" inputmode="decimal" type="number" min="0" max="100" step="5" value="30"></div>
    <div class="fd-f"><label for="c-v">Hourly cost of the people who take the work over (optional)</label><input id="c-v" inputmode="decimal" type="number" min="0" step="5" value="60"></div>
    <div class="fd-f"><label for="c-i">One-off implementation cost (optional)</label><input id="c-i" inputmode="decimal" type="number" min="0" step="500" value="5000"></div>
    <div class="fd-f"><label for="c-o">Ongoing oversight cost per year (optional)</label><input id="c-o" inputmode="decimal" type="number" min="0" step="500" value="2000"></div>
    <p class="fd-err" role="alert" data-c-err hidden></p>
   </form>
   <div class="fd-cres" aria-live="polite">
    <h3 class="h3d">Estimate for one year</h3>
    <dl>
     <div><dt>Executive hours released</dt><dd data-c-hours>0</dd></div>
     <div><dt>Equivalent working days (8 hours)</dt><dd data-c-days>0</dd></div>
     <div><dt>Value of released executive capacity</dt><dd data-c-gross>0</dd></div>
     <div><dt>Cost of the work that moves to others</dt><dd data-c-transfer>0</dd></div>
     <div class="fd-net"><dt>Estimated net capacity value, after implementation and oversight costs</dt><dd data-c-net>0</dd></div>
    </dl>
   </div>
  </div>
  <div class="inset">
   <h3 class="h3s">What this does and does not say</h3>
   <p>Released hours are capacity, not cash. They only have value if they are used on work that matters more. Delegation moves some work to other people and AI brings its own costs, so the net figure subtracts both. The result is an estimate built from your assumptions. It is not a guaranteed saving or a guaranteed return on investment.</p>
   <p>Calculation: hours released = executives × hours per week × weeks × share recovered. Value = hours × executive hourly cost. Net = value minus the cost of the work that moves to others, the implementation cost and the oversight cost. Amounts are in your own currency.</p>
  </div>
 </div>
</section>

<section class="st st-teal" id="stop-delegate-automate" aria-labelledby="sda-h">
 <div class="st-in">
  <h2 class="h2s" id="sda-h">Create capacity by stopping, delegating and automating</h2>
  <div class="prose">
   <p>Executive capacity does not come only from working more efficiently. It comes from deliberately stopping some work, transferring some of it and redesigning what is left. Three questions help, in this order.</p>
  </div>
  <ol class="fd-sda">
   <li><p class="fd-lv">Stop</p><h3>What should no longer be done?</h3><p>Some work no longer earns its place. Ending it frees time, attention and capital.</p></li>
   <li><p class="fd-lv">Delegate</p><h3>What should someone else own?</h3><p>Work that remains but does not need you. Use the five levels to decide how much authority moves.</p></li>
   <li><p class="fd-lv">Automate</p><h3>What could AI safely support?</h3><p>Work that can be supported by AI at a rung of the ladder that fits the risk. Safely is the operative word.</p></li>
  </ol>
  <p class="fd-cur">The Stop question comes from our Necessary Endings resource. <a href="/resources/necessary-endings/">Read Necessary Endings <span aria-hidden="true">→</span></a></p>
  <p class="small">This is the start of a wider Kuma Partners executive resource collection. <a href="/resources/">See all resources</a></p>
 </div>
</section>

<section class="st st-white" id="governance" aria-labelledby="gov-h">
 <div class="st-in">
  <h2 class="h2s" id="gov-h">Responsible AI and governance</h2>
  <p class="lead">Nine practical points for executives. They are not legal advice. Check your own situation with your data protection officer, legal adviser or compliance function.</p>
  <ul class="fd-gov">{gov_items}</ul>
  <h3 class="h3s fd-mt" id="sources">Sources and references</h3>
  <ul class="fd-src">{src_items}</ul>
  <p class="small">Links open in a new tab. The Necessary Endings resource draws on Henry Cloud's book of the same name and is linked above.</p>
 </div>
</section>

<section class="st st-cream" id="downloads" aria-labelledby="dl-h">
 <div class="st-in">
  <h2 class="h2s" id="dl-h">Free downloads</h2>
  <p class="lead">No registration. Print them, share them with your team or use them in your own workshop.</p>
  <h3 class="h3s">Infographics</h3>
  <ul class="fd-figs">{figs}
  </ul>
  <h3 class="h3s">Worksheets and guides</h3>
  <ul class="fd-dls">{dl}
  </ul>
  <div class="fd-pack">
   <div>
    <h3>Complete resource pack</h3>
    <p>All four resources, the QR code and a short readme in one ZIP.</p>
    <p class="small">ZIP, {size(FILES['zip'])}</p>
   </div>
   <a class="b b-p" href="{P}{FILES['zip']}" download>Download the resource pack (ZIP)</a>
  </div>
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

<section class="st st-white" id="faq" aria-labelledby="faq-h">
 <div class="st-in">
  <h2 class="h2s" id="faq-h">Frequently asked questions</h2>
  <div class="fd-faq">{faq_items}</div>
 </div>
</section>

<section class="st st-navy" id="work-with-us" aria-labelledby="cta-h">
 <div class="st-in">
  <h2 class="h2 h2d" id="cta-h">Is your leadership team creating capacity or consuming it?</h2>
  <div class="prose fd-cta-t">
   <p>Many organisations do not have a talent problem. They have a decision-making and delegation problem.</p>
   <p>Kuma Partners is made up of current and former CEOs, founders and serial entrepreneurs who have built, scaled and led businesses themselves. We combine that experience with strategic advisory, executive coaching, leadership development and facilitation.</p>
   <p>At Kuma Partners, we work alongside founders, CEOs and executive teams to clarify decision authority, strengthen leadership autonomy and integrate AI where it creates genuine organisational value.</p>
  </div>
  <ul class="fd-links">
   <li><a href="/alignment-sprint">Executive Alignment Sprint <span aria-hidden="true">→</span></a></li>
   <li><a href="/friction-scan">The 14-Day Leadership Friction Diagnostic <span aria-hidden="true">→</span></a></li>
   <li><a href="/offsite/">Executive offsites <span aria-hidden="true">→</span></a></li>
   <li><a href="/partners">Meet the partners <span aria-hidden="true">→</span></a></li>
  </ul>
  <p class="invite-l"><a class="inv-a" href="/">Discover how we work <span aria-hidden="true">→</span></a><span class="ne-sep" aria-hidden="true"> | </span><button type="button" class="inv-b" data-open="scan">Book a diagnostic call</button></p>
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
    # breadcrumb for people: the back link in the hero is the visible trail
    return head + shell_top + main + shell_bottom + tail


if __name__ == "__main__":
    OUT.parent.mkdir(parents=True, exist_ok=True)
    text = build()
    OUT.write_text(text, encoding="utf-8")
    assert "—" not in text, "em dash found"
    print("wrote", OUT, len(text))
