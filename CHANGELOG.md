# Changelog

## 29 Dec 2026 (Social sharing: sharp cards in one design for every page)

- LinkedIn showed the first homepage card soft and blurred: the supplied artwork had soft lettering and a small tracked tagline, which LinkedIn's recompression smeared. The design was rebuilt as a real render (Source Serif 4, Inter, the site wordmark, vector waves) at 2400 x 1260 and saved as JPG quality 90 with 4:4:4 chroma. New file names so LinkedIn fetches them fresh.
- New generator `tools/og-images/` (`render.cjs`, `cards.json`, fonts, light Round logo).
- 18 cards in the same design: homepage and fallback `images/og/kuma-partners-social-v2.jpg`; partners, alignment sprint, friction scan, offsite (`-v5`), offsite partners, insights index and eight insight articles; The Round (`og-share-v10.jpg`, replacing v9 which still said "confidential CEO peer board"), City Partner (`og-city-partner-v1.jpg`, replacing the old purple v4) and the 2026 to 2027 workbook page.
- 31 pages point to the new cards with `og:image:width` 2400, `og:image:height` 1260 and matching alt text (head only; JSON-LD image on `/round/` updated too). AI or Human and Execution Diagnostic no longer use the old beige logo card. `index-v2.html` head only, `design-lock.json` updated.
- Unchanged on purpose: resource infographics and the Norrsken campaign images. `kuma-partners-social-v1.jpg` stays in place (no page uses it).

## 29 Dec 2026 (Social sharing preview: homepage image and fallbacks)

- Cause: the homepage `og:image` and `twitter:image` pointed to `assets/og-home-v5.jpg`, which is not in the repo and returned 404 on production, so LinkedIn fell back to a cropped page image. The same missing file was used by eight more pages, and `og-constellr-review-v3.jpg` and `og-websummit-v4.jpg` were missing too.
- New share image `images/og/kuma-partners-social-v1.jpg` (1200 x 630, JPG, 79 KB), supplied by Sven: Kuma Partners wordmark on ink, "Leadership friction advisory for scale-ups" and "Turning executive friction into execution velocity." over petrol waves (resized from his 1721 x 914 original, 6 px trimmed top and bottom).
- `index-v2.html` (head only, landing page, shipped with `design-lock.json`): new `og:description`, `og:image` with secure URL, type, size and alt, Twitter/X large-image card with the same image and alt. Title, canonical, visible content and layout unchanged. No duplicate Open Graph tags; all tags are in the static HTML.
- Branded fallback: `KOS-v2.html`, `cofounder-alignment-v2.html`, `coordination-tax-v2.html`, `leadership-friction-scan-v2.html`, `impact-pulse-v2.html`, `legal-v2.html`, `privacy-v2.html`, `resources/index.html`, `constellr-review-v2.html` and `websummit-2026-v2.html` now use the new image instead of a missing file.
- `offsite/configurator.html`: share image was a 640 x 480 photo; now `assets/og-offsite-v4.jpg` (1200 x 630) with its size tags.
- `round/2026-2027/index.html`: share image `og-share-v9.jpg` and a large-image card added (the page stays noindex).

## 20 Dec 2026 (The Round: hero note wording)

- `round/index.html`: the line under the hero buttons now reads "A 30-minute call to check fit, industry overlap and seat availability." (was "A 15-minute call to check fit, non-compete alignment and seat availability."). The rule is unchanged: no two members from the same industry in one cohort. No other text, layout or metadata changed.
- Then: "non-compete" wording removed from both Round pages, same rule (no two members from the same industry). `round/index.html`: seat-cost FAQ now "once fit and industry overlap are confirmed" (visible FAQ and JSON-LD); "Who is The Round for?" FAQ now "There is one seat per industry and the cohort is capped at 10 to 15." (visible FAQ and JSON-LD); cohort card "One seat per industry, by invitation."; forum card tag "Chatham House Rule · One seat per industry"; "By invitation" block "One seat per industry. Admission is by direct review...". `round/city-partner.html`: cohort card "Founders, CEOs and Managing Directors from different industries, admitted with the consent of sitting members." No layout or other text changed.

## 19 Dec 2026 (The Round: 2026 Review and 2027 Plan workbook page)

- New page `/round/2026-2027/` (`round/2026-2027/index.html` with `workbook.css`, loads after `round/round.css`): download page for The Round year-end workbook, modelled on the Karisma page. Hero with The Round logo and the workbook download, four steps with page previews, "Bring your first commitment to the January Round", download card and QR share. Kuma Partners appears only in small type in the footer. No script, forms, cookies or analytics.
- Files in the same folder: the workbook PDF (`the-round-2026-review-2027-plan-workbook.pdf`, A4, 5 pages, unchanged from Sven's export of the Google Doc), page previews `workbook-page-1..5-480.webp` and `-1100.webp`, `the-round-logo.png`, QR codes `the-round-2026-2027-qr-code.png` and `.svg` (black on white, four-module quiet zone, decoded and checked).
- `noindex, follow`, not in `sitemap.xml`, `llms.txt` or the navigation. `_headers`: `X-Robots-Tag: noindex` for `/round/2026-2027/*`. `_redirects`: 301 from the `index.html` form to the folder address.

## 18 Dec 2026 (The Round: executive decision forum positioning)

- `round/index.html`: repositioned from "confidential CEO peer board" to an invite-only, English-language executive decision forum for international founders and CEOs. New title and meta description, hero ("Request an introduction", "See how The Round works"), at-a-glance cards, five connected touchpoints (monthly half-day forum 09:00 to 14:00 with networking lunch and August off, The Ledger, AI Frontline and applied labs, 1:1 executive sparring, two annual immersions: a 24-hour reset and a 2.5-day offsite, each replacing that month's forum), The Ledger block (P&L impact, cost of inaction, sparring partner, review date and status, Asks & Opportunities, InfoVault), session rhythm and four operating principles (replacing the protocol steps), "Who it is for" criteria with no revenue threshold, terms, FAQ (visible and JSON-LD, one deliberate "CEO peer group" mention for search), apply section, footer and Charter dialog wording. Sven is "Lead facilitator"; "Founding Members" and "The Round Membership Agreement" keep their names. Form name and fields unchanged. Live edits merged first: mulfinger.com Person `@id`, job titles, about link and the `offsite-v2.webp` image.
- `round/round.css`: styles for the Ledger list.
- `round/city-partner.html`: positioning lines only (forum, immersions, The Ledger, cohort sign in); partner terms unchanged. Address stays `/round/city-partner`.
- `llms.txt`: The Round line updated.
- `index-v2.html` (landing page, shipped in its own zip with `design-lock.json`): The Round block wording.
- Same day, Sven's follow-up: hero headline back to "Built for those who carry the ultimate call." (also the landing page block), with "executive decision forum" moved into the lede; cohort size now 10 to 12 founders, CEOs and unconventional builders on `/round/`, the city partner page, the landing page and `llms.txt`.
- Then: hero pill "By invitation only"; "Seats are reserved for" now reads "International founders, CEOs and unconventional builders who:"; city partner card 01 now says the cohort is "international founders, CEOs and unconventional builders".
- Then: cohort size 10 to 15 everywhere (`/round/`, city partner page, landing page, `llms.txt`); meta description and FAQ audience now "founders, CEOs and unconventional builders"; at-a-glance labels "01. Cohort" to "06. Accountability"; principle cards numbered 01 to 04 only; "Who it is for" pill removed; session rhythm note "No slides. The room goes straight to the decision."; logistics line kept only in at a glance, session rhythm and the FAQ; offsite card back to `offsite.webp` (no readable Spanish text); hero line "A 15-minute call to check fit, non-compete alignment and seat availability."; "Annual investment shared on the intro call." in the seat block; "Hosted by Dr. Sven Mulfinger" block above The Ledger; Nonameyet mark removed from the footer of both Round pages.
- Then: offsite card photo replaced with Sven's picture (`round/assets/offsite-v3.webp`, 1024 x 576, from his 1671 x 941 original, centre crop to 16:9).

## 17 Dec 2026 (Across Legal workshop page: recap, experiment, QR)

- `/w/across-legal-bs495w/` content from the Across Legal implementation brief: Pau Garcia-Milà added to the facilitators, thank-you note under the event line, new download copy and button labels ("Descargar presentación (PDF)", "Descargar cuaderno (PDF)"), five-chapter recap "Lo que exploramos juntos", "Tu experimento de siete días", "Sigue explorando tu mente" with links to neurodisruptors.com and myspikyprofile.com, and "¿Seguimos conversando?" with a link to www.kuma.partners. Address, PDFs, covers, logos, footer and noindex unchanged.
- Presentation replaced with the latest deck supplied by Sven on 17 Dec 2026 (75 pages, 13.3 MB; same file name and address). Compared with the first upload: new slide 7, redesigned slides 19 to 26, 31 to 34, 50, 68, 73 and 75, and the Q&A slide now carries the QR code to this page.
- "Sobre Across Legal" section before the footer: one paragraph on Across Legal (from Sven's wording) and a link to https://acrosslegal.com/en/ (config key `host`).
- "Comparte esta página" section at the end of the page: the QR shown on the page with "Descargar QR (PNG)" and "Descargar QR (SVG)" links (config key `share_qr`).
- Mobile: compact download cards below 700 px (small cover beside the title, full-width button), tighter hero spacing.
- QR code committed as `w/across-legal-bs495w/QR_Across.png` and `QR_Across.svg` (black on white, four-module quiet zone, viewBox so the SVG scales).
- `tools/workshop-pages/build.py`: optional `thanks`, `recap`, `experiment`, `explore`, `next.secondary`, per-file `button`, `qr_name` and `slide` (renders a 16:9 closing slide with the QR, PNG and PDF, kept outside the repo).

## 17 Dec 2026 (Unlisted workshop download pages, first one: Across Legal)

- New page type at `/w/<client>-<token>/`: a short static page where workshop participants download the slides and exercises. Reached by QR code only: not in the navigation, `sitemap.xml` or IndexNow, `noindex,nofollow` meta tag plus `X-Robots-Tag` for `/w/*` in `_headers`. Not access-controlled: anyone with the link can open it.
- Shared stylesheet `w/workshop.css` (same tokens and hero as the Jungle Sessions poll). No script, forms, cookies or analytics.
- Generator `tools/workshop-pages/build.py` with one JSON config per workshop in `tools/workshop-pages/workshops/`. It copies the PDFs unchanged, makes cover thumbnails, writes the page and the QR code (QR kept outside the repo).
- First page: `/w/across-legal-bs495w/` for Jungle Sessions at Across Legal, 17 Dec 2026 (presentation 74 pages, exercise book 8 pages).
- `_redirects`: one generic 301 from `/w/<slug>/index.html` to `/w/<slug>/`.

## 15 Dec 2026 (People, iteration 02.1: experience facts, LinkedIn links, portrait framing)

- Bryan Kramer: "Former CEO" added to the homepage experience line; new biography on `/partners`. Ann Reily: "Former Senior Director at Yahoo!" on the homepage line; biography on `/partners` now starts with the same fact.
- LinkedIn links added on `/partners` for Daniel Pascual, Marc Cortés, Prof. Dr. Nicolas T. Deuschel and Gerald Heydenreich (same footer style as the other cards, `rel="noopener"`, accessible name with the person's name) and the same URLs added to their Person `sameAs` in the JSON-LD. No new LinkedIn links on the homepage cards.
- Portrait framing for Isabelle Engeler, Luisa Abalo Pérez and Colleen Connors: the subject is scaled inside the unchanged square frame (CSS only, original image files untouched, grayscale and radius unchanged) on `/partners` and on the three small homepage thumbnails. Values: Isabelle 1.35x, Luisa 1.35x, Colleen 1.65x.
- Open from the previous entry: Luisa's role label, biography, languages, "20+ years" line and portrait permission are still to be confirmed.

## 15 Dec 2026 (People: "People who make leaders want to call")

- Homepage team section (`index-v2.html`, `index-v2.css`; landing page task, design lock updated): new hero headline and body, founding partner heading, supporting sentence and taglines, "Let's talk about your business" button (same `#contact` destination and tracking), "Different challenges need different minds." heading and body, new strength line on every practitioner card, Luisa Abalo Pérez as the 15th card (row 5, column 3), and a bottom link "Meet our people. Discover their experience and superpowers". Each card name links to its profile anchor on `/partners` (one link per card, stretched over the card, visible focus). Layout, hero image, palette, portrait size and grid unchanged.
- `/partners` (`partners-v2.html`, `partners-v2.css`): new hero headline and body, "We have been on your side of the table." heading, "My superpower" and "Call me when..." blocks for all 17 people, languages and LinkedIn where supplied, bench heading "Meet our people." in a three-column grid (two below 960 px, one below 640 px), stable anchors for all 17 people, Luisa card, new closing invitation. Person nodes added to the JSON-LD. URL, title, description and canonical unchanged.
- New asset `assets/team/luisa-abalo-perez.jpg`: the supplied `Luisa.jpeg` (400 x 400), re-encoded only, no retouching. Shown in grayscale by the existing card styles.
- Not built: the optional "What are you working through?" filter (tags need confirming with each person).
- Review items before publishing: Luisa's role label, the "20+ years" line, her biography, languages and portrait permission; the editorial "Call me when..." lines for Farid, Daniel, Marc, Nicolas, Isabelle and Gerald.

## 14 Dec 2026 (SEO: one address per offsite page)

- `_redirects`: `/offsite/partners` and the eight extensionless offsite article addresses now 301 to their `.html` address, which is the canonical and sitemap address. Bing Webmaster Tools flagged these pairs as duplicate titles. The existing 200 rules for the `.html` addresses are unchanged. Rule count unchanged (117). No page content, design or wording changed.
- Not changed on purpose: `/round/index.html` (canonical already points to `/round/`).

## 12 Dec 2026 (Across Legal engagement poll, revision)

- Big screen: larger question and result type, panels use the 1920 x 1080 space, long result lists shrink to fit.
- Optional answer review for word clouds and the new text question (admin checkbox per question, "Approve all answers"). Off by default for clouds, so it can be run without a moderator.
- Phones: the full privacy notice shows on the welcome screen only. Later screens show a short reminder with a link to the full information.
- New optional question 7 (open text, 150 characters, 45 s, reviewed before it shows, never pushed to phones).
- Authentication: the admin uses the existing `POLL_ADMIN_KEY` and the moderator `POLL_MOD_KEY`. No new environment variables. The moderator key cannot perform admin actions.
- Data: the automatic CSV download on reset and delete is removed (export is explicit and optional). Notices say that deleting does not remove CSV files already downloaded. Scheduled purge unchanged: 18 Dec 2026, 10:00 Madrid.

## 12 Dec 2026 (Across Legal engagement poll, Jungle Sessions 17 Dec 2026)

- New unlisted Spanish audience poll at `/across-legal-engagement/` (screen, admin and moderator below it), built on the PPI poll. Separate function `netlify/functions/across.mjs` at `/api/across/*` with its own store, so the PPI poll and its data are not touched.
- `netlify/functions/lib/poll-core.mjs`: optional event options (starting questions, stop words, moderated live questions, no automatic phone push of open text, hint, length limits, one-word and whole-phrase clouds, end-of-session state, delete of all responses). The PPI poll passes none.
- New files: `across.html`, `across-screen.html`, `across-admin.html`, `across-mod.html`, `across-poll.js`, `across-render.js`, `across-qa.js`, `across-screen.js`, `across-admin.js`, `across-mod.js`, `across.css`, `netlify/functions/across.mjs`, `netlify/functions/across-cleanup.mjs`, `netlify/functions/lib/across-event.mjs`, `tools/across-legal-engagement/`.
- Five lines added to `_redirects`. No sitemap entry (noindex). Responses are deleted automatically from 18 Dec 2026, 10:00 Madrid.

## 12 Dec 2026 (Annual review and planning: Step 4 redesigned as a letter to your future self)

- Personal workbook page 4 is now "Dear me", a one-page letter on writing lines: what I am proud of, my promises to you (with three things I hope to celebrate), what I want you to remember, a signature and a date. Pages 1 to 3 are unchanged and the workbook stays four pages. The old "Before you go" cards and the QR block are removed from page 4.
- New Step 4 section on the page (`#future-self-letter`) with the page 4 preview, three reflection prompts, the Step 3 transition, an expandable list of six example outcomes (website only, not in the printed letter), a new FAQ item and a subnav link. The Step 4 card text and alt text are updated.
- Facilitator's guide gains an optional 12 to 15 minute personal exercise on a new page 6 and the Step 3 transition. The 120-minute agenda has no spare time, so the exercise runs after the workshop and replaces nothing. Commitments and the QR block now share page 5.
- Regenerated: workbook PDF, facilitator's guide, toolkit ZIP, page 4 preview images. Public URLs unchanged. Karisma files untouched. Print view fixed (no stray last page).
- Tests: 175 of 175. Design lock holds.

## 12 Dec 2026 (Resources: annual review and planning, Kuma Partners edition)

- New indexable resource at `/resources/annual-review-and-planning/` (permanent address without a year). A standalone Kuma Partners edition of the workshop toolkit: same structure, exercises and downloads, with no event branding. The original page at `/resources/karisma/2026-review-2027-plan/` and its files are untouched.
- New files: `resources/annual-review.css`, `resources/annual-review.js`, the page, `assets/resources/annual-review-and-planning/` and `assets/og-annual-review-and-planning.jpg`. Generated by `tools/annual-review-resource/` (`build.py`, `build_page.py`, `og.py`).
- Five documents: personal workbook (4 pages, rebuilt from scratch because the original had no editable source), leadership team workbook (6), facilitator's guide (6), 90-day commitment sheet (1) and the Necessary Endings infographic (A3, copy of the existing Kuma Partners PDF under the new name), plus a toolkit ZIP with a README and new QR codes (PNG, SVG) that point only to the new address.
- Added a related resources section (Necessary Endings, Five Levels of Delegation, Executive offsites, The Round), a short FAQ with FAQPage markup, and the commercial invitation "Who facilitates the facilitator?".
- SEO and GEO: title and description from the brief, canonical, index and follow, Open Graph and Twitter image, Article, BreadcrumbList, ImageObject and FAQPage JSON-LD, `sitemap.xml` entry with an image entry for the infographic, `_redirects` 301 from the `index.html` form, card and ItemList entry on `/resources/`, `llms.txt`.
- Yearly update: change the `EDITION` block in `tools/annual-review-resource/build_page.py`, the edition text in `build.py`, rebuild, and keep last year's files at their URLs.
- Design lock holds. No other pages changed.

## 11 Dec 2026 (Resources: Five Levels of Delegation, WP2 revision)

- Same URL, shell and palette. The page is reorganised as Understand (hero, stop / delegate / use AI, leadership self-reflection), Apply (five levels, AI ladder, examples, decision tool) and Act (downloads, governance, FAQ, closing).
- New leadership self-reflection section: "Before questioning someone's ability to deliver, have you questioned your ability to delegate?", the Edmondson quotation, the research note with three clickable references, the delegation loop diagram with real HTML text, "A better way to ask" and six prompts. The diagram is a proposed coaching model and is labelled as such.
- Removed: the opportunity calculator (page section, nav entry, script, styles and `capacity()` in `delegation-logic.js`; source archived in `tools/delegation-resource/archive/calculator/`, not served), the "why" section, the relationship diagram and the four principles on the page.
- AI rungs are now AI levels: Assist, Draft, Recommend, Act with approval, Act within agreed limits. Five levels explorer, ladder, examples and PDFs use the brief's wording and the marketing budget example. Hero, headings, FAQ (11 questions) and closing follow the brief.
- Decision tool: seven reworded questions. When AI could act (Level 4 or 5), four checks apply (approved system, tested for this task, permissions defined, monitor and stop). No approved system gives no AI. Any other answer that is not yes holds AI at Level 3 or below. Level 4 means action-specific approval. Unclear outcomes recommend clarifying the brief. New result layout, buttons (Show my recommendation, Assess another responsibility, Download my delegation agreement, Copy recommendation, Print) and privacy copy.
- Print stylesheet fixed: every level panel prints and no blank pages (checked with a real print to PDF).
- Downloads: "Put delegation into practice" with the delegation loop added (PDF A4, PNG, SVG). Agreement PDF has the 17 fields and six prompts. Workshop guide has the new 0 to 10, 10 to 20, 20 to 30, 30 to 45, 45 to 55 and 55 to 60 minute plan and the facilitator note. ZIP now has 14 files.
- SEO and GEO: meta description from the brief, Article, three ImageObject, BreadcrumbList and FAQPage JSON-LD, loop diagram in `sitemap.xml` (image entry), `llms.txt` updated, `resources/` card text updated.
- Design lock holds. No other pages changed.

## 11 Dec 2026 (Resources: Five Levels of Delegation in the Age of AI)

- New indexable resource at `/resources/five-levels-of-delegation/`, built on the Necessary Endings shell (nav, footer, dialogs, cookie notice). New files: `resources/delegation.css`, `resources/delegation.js`, `resources/delegation-logic.js`.
- Sections: hero, why delegation, five levels (tabs) with the two delegation decisions, origins and attribution, practical examples, AI Delegation Ladder, decision tool, opportunity calculator, stop / delegate / automate link to Necessary Endings, responsible AI and governance with primary sources, downloads, FAQ, closing.
- Decision tool is deterministic (ceilings, no scores), local only, documented in `tools/delegation-resource/DECISION-LOGIC.md` and covered by an exhaustive test of 5,184 combinations.
- Downloads: A3 infographic and A3 AI Delegation Ladder (PDF, PNG, SVG), A4 Executive Delegation Agreement, A4 60-minute workshop guide, QR code (PNG, SVG) and a resource pack ZIP. Generated by `tools/delegation-resource/`.
- `sitemap.xml` entry, `_redirects` 301 from the `index.html` form, card and ItemList entry on `/resources/`.
- Attribution: the five-level wording is a Kuma adaptation. Tannenbaum and Schmidt and Management 3.0 Delegation Poker are cited as related work only.
- SEO, GEO and image optimisation: both infographics are shown on the page as readable images (1188 x 1680 webp, about 150 KB each) with keyword alt text, caption, source credit, visible PDF, PNG and SVG buttons and a link to the full PNG. ImageObject JSON-LD for each, image entries in `sitemap.xml` (image namespace added), `llms.txt` lists the resource. The A3 PNGs previously had a white margin and now fill the canvas.
- Design lock holds. No other pages changed.
- Not tested: Safari/WebKit, real devices, production headers and rewrites. Open: the French infographic was not supplied; the English reference image was rebuilt as vector.

## 10 Dec 2026 (Karisma toolkit V2)

- `/resources/karisma/2026-review-2027-plan/` rebuilt as a workshop toolkit: 60/40 hero with the real workbook pages, two journeys, four-step preview dialog, five-areas diagram, facilitation guide with 120-minute agenda, Necessary Endings strip with Henry Cloud attribution, download blocks, download centre with sizes and page counts, toolkit ZIP, QR panel, leaders link and closing cards.
- Three new A4 PDFs generated from HTML (reproducible in `tools/karisma-pdfs/`): team workbook (6 pages), facilitator's guide (6 pages), 90-day commitment sheet (1 page). The V1 team worksheet is removed.
- `_headers`: `X-Robots-Tag: noindex` for `/assets/resources/karisma/*`, merged with existing rules.
- Original workbook unchanged (byte for byte). Design lock holds; no unrelated pages changed.
- Added wording beyond the brief: the Necessary Endings attribution sentence, short PDF page notes and the guide at-a-glance table. Em dashes in the brief became line breaks.
- Not tested: Safari/WebKit, real devices, real QR scan, production headers. Open: Karisma branding permission.

## 10 Dec 2026 (Resources: Necessary Endings redesign)

- `/resources/necessary-endings/` rebuilt as eight editorial strips with the brief's copy: hero with jump links, three reasons, diagnose, false hope versus credible progress (labels and symbols, plus a hypothetical worked example), invest/limit/protect, five-step framework with a 20-minute exercise and decision worksheet, downloads, and source, curator, QR and invitation.
- Decision worksheet: four labelled fields, local only, print button, blank A4 PDF, clear with confirmation. Intro line reads "Your answers stay on this page, in your browser only, and are not sent anywhere. Print the worksheet to keep them." (the brief's wording implied a download of answers, which does not exist).
- Infographic PDF is now a single A3 page without cropping (raster). New text-free hero crop. Added the line "Adapted from Henry Cloud's framework. The wording on this page is Kuma Partners' own." under the respond strip.
- `_redirects`: 301 from `/resources/index.html` and `/resources/necessary-endings/index.html` to the clean URLs. Card text on `/resources/` updated.
- No change to the landing page files, the offsite pages or any other page. Design lock holds.

## 10 Dec 2026 (Resources: Necessary Endings)

- New library index at `/resources/` and first resource at `/resources/necessary-endings/` (canonical with trailing slash), both indexable and in `sitemap.xml`. Neither is linked from the main navigation, homepage or footer. The article carries a discreet "All resources" link back to the index.
- Built from the existing shell (nav, overlay, footer, cookie notice, fonts). New files only: `resources/resources.css` and `resources/resources.js`. `kuma.css`, `index-v2.*`, all offsite pages and all other pages are untouched.
- Article copy is real text in the initial HTML (exact copy from the brief). The infographic is the final supplied artwork (1055 x 1491, replaces the first version), unaltered, shown as an image with descriptive alt text, enlargeable in an accessible dialog (button, Escape, focus return).
- Downloads: single-page PDF of the original (lossless, no crop), the original PNG, QR code PNG (1260 px) and SVG. QR generated locally from the exact canonical URL, dark navy on white with a four-module quiet zone. 112 px preview, download links and a copy-link button.
- Page title, meta description, canonical, Open Graph and Twitter tags as briefed. Article JSON-LD with author Dr. Sven Mulfinger, publisher Kuma Partners, `isBasedOn` the book (no endorsement implied), plus breadcrumb. Share image `assets/og-necessary-endings.jpg` is the top band of the final artwork.
- Open point before publishing: public distribution rights for the infographic and the book attribution. The final artwork replaced the earlier version, so the earlier wording issues (typo, "three types of people" labels) no longer apply.

## 9 Dec 2026 (Review revision v01CC, Farid's notes)

- Applied Farid's review patch (27 notes) on top of the final launch build. His package targeted the served path `offsite/norrsken-community/index.html`; in this repo the page is `norrsken-community-v2.html`, so the changes were applied there. Stylesheet and script changes carry over unchanged. Details are in his CHANGES.md (hero, call to action, page order, cohort tabs joined to the panel with the programme inside it, facilitators, price, four sourced statistics, typography, footer).
- Experienced founders is now the default cohort (link without `?track=`, unknown values, form preselection).
- Hero title is "The 2027 Clarity Offsite. Founders-Only." Page title, Open Graph and Twitter titles, share text, the meta description opening and the two Event names in the structured data follow it. Event place stays "proposed venue, subject to confirmation".
- Kept from the launch build: the cohort panel safeguard (MutationObserver in `norrsken-community.js`), the reveal exclusions, the proposed-venue labelling, admission wording, the retired calculator and the editorial cost block.
- Removed by his revision: the "You don't have to figure everything out on your own" block (replaced by "Why join"), "How to join", and the closing "Let's start with a conversation" section.
- Confirm before publishing: confidentiality wording, Farid's bio (Talkspace, twenty years), the three "At the offsite" lines, Luisa's "Guest contributor" label, "Dr. Sven Mulfinger's proven facilitation methods", the four statistics and their sources.

## 9 Dec 2026 (Final launch implementation)

- Cohort regression, root cause: the shared landing script `index-v2.js` binds a generic tab handler to every `role="tablist"`. Both cohort tabs control one panel (`#panel-track`), so every tab click or arrow key made that handler set `panel.hidden = true` for the unselected tab. The selected tab stayed highlighted over an empty area. Reproduced locally on the previous build (Experienced selected, panel hidden, 0 px high). The landing script is design-locked and was not touched. `norrsken-community.js` now holds the cohort panel open (a small MutationObserver) and unhides it before its own render check.
- Second fragility removed: `norrsken-reveal.js` could leave a section at opacity 0 when IntersectionObserver never reported. `#cohorts` and `#programme` are now excluded from the reveal.
- One cohort source of truth: `setTrack` is the only writer. Track values are trimmed, lower-cased and validated; unknown, empty or absent values resolve to first-time. Back and forward and bfcache restores re-sync. A render check falls back to showing both cohorts if the selected cohort lacks three dates, six challenges or its description.
- Hero: one H1 "The Founders' Offsite" (the cohort and place text is screen-reader text only), "Better decisions. Together.", new lede, "What do you want to have decided for 2027?", cohort picker, micro line "10 to 15 founders per cohort · One founder per company · Admission by personal conversation".
- New value proposition block opening the outcomes section. New audience headline and description for each cohort. Programme and the three detailed days open by default (collapsible). FAQs collapsed. Closing programme note added.
- Investment: calculator removed from the page (markup and script tag). `norrsken-calculator.js`, the calculator CSS and the markup (`tools/norrsken-calculator-component.html`) stay in the repo. Replaced by the editorial block "What is the cost of not acting?" with two side-by-side messages (stacked on mobile). Fee, early rate and inclusions unchanged.
- Admission wording: "personal conversation with one or both of your facilitators" and "We review applications within 48 hours ... No payment is required today." across intro, footnote, FAQ, CTAs, confirmation and the applicant and organiser emails. Co-founders of the same company do not attend together. Joint participation copy says "a different company".
- Venue is labelled "proposed, subject to confirmation" on the page, in the FAQ and in the Event structured data (Place name and description). Title, description, Open Graph and share text updated.
- Not changed: dates, prices, portraits, testimonials, venue imagery, worksheet, design system, other offsite pages, landing page files.
- Open organiser decisions are listed in the handover PDF (venue availability and reservation deadline, cancellation terms, minimum cohort, confidentiality, facilitator availability, testimonial and portrait permissions, discount stacking, Open Graph image).

## 8 Dec 2026 (Application form refinement)

- Phone number is optional (label unchanged). If supplied, international formats are accepted.
- New seventh challenge card, Other challenges, for both cohorts. Reveals a textarea ("Tell us what is on your mind..."), counts towards the three, keeps its text when deselected, and is sent in the application and organiser alert only while selected.
- Referral block replaced by "Applying together with another founder?". Field renamed `Fellow founder`. "Referral credit" wording removed from the form, the investment terms and the FAQ, now "10% reduction" for two founders accepted for the same offsite. No automatic discount and no stacking claim. The organiser alert reminds to verify both applications first.
- Confirmation: new personal welcome copy with the same success icon, dark worksheet panel and button. Announced as a status message.
- Future interest: short form with name, work email and an unticked permission box. No company, stage or cohort fields. Separate record, no organiser alert, no current-cohort application. Back link to the full application.
- Step 3 validation: trimmed text, whitespace-only rejected, specific inline errors, first invalid field focused, consent errors shown inline.
- Not changed: cohorts, dates, calculator, pricing, testimonials, canonical URL, structured data, worksheet.

## 8 Dec 2026 (International positioning)

- Shared footer tag on the 15 served pages that carry it: "Kuma Partners · International Executive Advisory" (was a list of five cities). Offsite pages and The Round keep their own Barcelona footer tag.
- Landing page: "Founding Partner" without a city for Sven and Vincent. The design lock was updated for this reason only (index-v2.html).
- Partners page: Vincent's bio reads "Executive coach and strategic advisor." Career history (London, Hong Kong) is unchanged.
- Structured data: Person description for Vincent no longer names Lisbon. ProfessionalService description is "An international executive advisory brand working with founders, CEOs, boards and leadership teams worldwide." The Barcelona foundingLocation was removed from the Organization in leadership-friction-scan-v2.html, and its visible city line now reads "Working internationally". The partners page Person description no longer names Lisbon. areaServed stays Worldwide.
- llms.txt: brand described as international, partners no longer tied to a city. Barcelona stays for offsites, The Round and the venue directory.
- Not changed: all offsite pages, insights, The Round, Norrsken pages (except the footer tag on the community and worksheet pages), legal-v2.html and privacy-v2.html bodies. Legal and privacy revisions are in a separate draft pending confirmation of the provider identification and controller arrangement. The existing Lisbon and Portugal text in those two pages is a publication blocker.

## 8 Dec 2026 (Master pre-launch implementation)

- Portraits: new square web files made from the supplied originals (portrait-farid-320, portrait-sven-320 with more shoulders, portrait-luisa-368). 160 px for Farid and Sven and 184 px for Luisa on wide screens, 128 px and 144 px on mobile. Original files untouched. Brightness is matched per portrait in CSS only. Luisa's eye line sits higher in her source photo and cannot be matched without adding picture area, so it was left.
- Hierarchy: navy 22 px bold names, turquoise medium weight titles, 16 px body, consistent underlined links, intro sentence no longer width limited. Luisa's title is turquoise and her headline is stronger.
- Shared statement: factual left column and an italic right column with a turquoise vertical rule. The proposed joint quotation and the "Farid & Sven" attribution are NOT used, pending approval from both. To adopt it, replace the paragraph text with the approved wording, add an opening quotation mark and a footer attribution.
- Indexing: robots meta changed from noindex, nofollow, noarchive to index, follow. Page added to sitemap.xml with the clean base URL. Canonical unchanged. JSON-LD added: two Event entities (26 to 28 January and 9 to 11 February 2027) with Kuma Partners, NoNameYet, Sven and Farid as organisers, Luisa as contributor, L'Avenc de Tavertet as place and the standard and early offers.
- Application: the cohort is now preselected from the page cohort and can still be changed (changing it still updates the page cohort).
- Final call to action: "Let's start with a conversation." with the approved paragraph, button "Start a conversation" (to the existing application) and "No payment. No obligation." The previous closing note was removed.
- FAQ: the early rate sentence now disappears after 31 December 2026 like the other early rate mentions.
- Accessibility: phones keep keyboard focus clear of the fixed Apply bar.

## 8 Dec 2026 (Calculator cohort selector)

- Calculator: two option selector ("First-time founders, Protect your time" and "Experienced founders, Protect your capital") under the intro, replacing the static cohort label. It starts from the page cohort on first opening, then stays independent: it never changes the page cohort, URL, programme or application form. Each model keeps its inputs while switching and while the accordion is collapsed and reopened.
- First-time model: "Months before changing direction", "Optional hourly value (€)", "Full-time working weeks". With an hourly value it shows the value of the time and the fee in hours of your time (3,000 / hourly value).
- The forced line break in the editorial statement is removed so it wraps naturally.

## 7 Dec 2026 (Pre-launch refinements)

- Facilitators: portraits beside left-aligned text on wide screens (152 px, 128 to 144 px at tablet, 120 px stacked on mobile), 22 px names, 16 px body. Shared experience is a full width two column block with a 19 px heading. The same CSS monochrome treatment applies to all three portraits.
- Luisa: 176 px portrait, wider copy, new title "Founder, experienced manager, leadership development and CEO peer group facilitation expert".
- Recommendations: 54 px portraits, 16 px quotes, 15 px names, 24 px card padding, larger quotation mark, author directly below the quote. Three columns from 1200 px, two on tablet, one on mobile. Narrow phones (under 400 px) let the label wrap so the controls never overflow.
- Facilitator portraits now use the original team-farid-bw-v2 and team-sven-bw-v2 files. The earlier fac-*-264 and luisa-abalo-308 assets are no longer used.

## 7 Dec 2026 (Calculator refinement)

- Decision cost calculator: early-rate checkbox, 0.6-month result, repeated caveats and forced line breaks removed. One disclaimer. Standard fee of €3,000 excl. VAT is always the comparison.
- Two line editorial statement, full width intro, 1 to 12 month and 0 to 100% (5% steps) sliders, calculation basis selector with an accessible info disclosure, dark results panel with exposure and fee bars on one scale.
- First-time founders: hours per week, optional hourly value (blank by default), time at risk and equivalent 40-hour weeks (52/12 weeks per month); value of time and fee comparison only when an hourly value is entered.
- Guards for equal, below and zero exposure and for very small percentages. Values stay in memory and separate per cohort.

## 7 Dec 2026 (Facilitators and testimonials redesign)

- Facilitators: borderless two column layout with circular portraits (132 px, 112 px on mobile), new intro line, role "NoNameYet" capitalised, shared "Experience from both sides of the table." paragraphs at full width.
- Luisa Abalo Pérez as a featured contributor on a neutral panel: larger portrait, new title, heading and two paragraphs.
- Testimonials: three independent manual carousels (Farid, Sven, Luisa) as white cards in a three column grid (two on tablet, one on mobile). Luisa's three recommendations (Eugenia Cusí, Miguel Angel Molinero Espadas, Daniel Posternak) are labelled "Translated from Spanish".
- New assets: luisa-abalo-308, fac-farid-264, fac-sven-264 and three avatars (WebP). luisa-abalo-160.webp and the old .nx-guest styles are now unused.
## 7 Dec 2026 (Decision cost calculator)

- Optional, collapsed "What is the cost of one wrong decision?" calculator in "Your investment", one version per cohort, values in memory only.

## 7 Dec 2026 (Final conversion refinements)

- Full width text in "Your cohort" and under the facilitators. Facilitator paragraph reworded.
- Cohort selector and per cohort day summaries in the programme.
- Quotation block prepared and switched off (`showQuote`).
- "What you will take home" in the investment section. "Before you decide" introduction, fact row and closing line. Note under the final Apply button.

## 7 Dec 2026 (Launch readiness)

- Two share cards (versioned JPEGs) and new social and search metadata for the offsite and worksheet. Canonical added. Noindex kept.
- "The offsite at a glance" summary, stable H1 context, link to NoNameYet from Farid's role.
- "Share with a fellow founder" action on both pages.
- 44 px touch targets for text links and carousel arrows. Sticky Apply bar moved inside the main landmark.

## 7 Dec 2026 (FAQ and contributing expert)

- New FAQ "Is this an official Norrsken initiative?".
- Compact "With the contribution of Luisa Abalo Pérez" block under the facilitators.

## 7 Dec 2026 (Final refinements)

- Hero: more space around the cohort label; "Start with the free year review" removed.
- Year review: "Back to the founders offsite" button that keeps the track and saved answers.
- Subtle tonal section gradients and one-time scroll reveals (new `norrsken-reveal.js`).
- Facilitators: shared experience paragraph added. FAQ answer on The Round replaced.
- Footer: NoNameYet strip replaced by an "In collaboration" block with both logos in the dark footer, Norrsken pages only.

## 7 Dec 2026 (Year review)

- Worksheet rebuilt as the 2027 founder year review: new hero and photo, opening section, journey cards, guided one question at a time review or all questions, decision agenda, print or save as PDF, optional send a copy, closing invitation.
- Separate versioned local drafts per journey. Form `norrsken-community-worksheet-v1` has a new field schema.
- Nav button on the worksheet reads "Explore the offsite". Page stays noindex and unlisted.

## 7 Dec 2026 (Phase 5b)

- New cohort descriptors in the hero, cohort tabs, application and FAQ.
- Six challenges per cohort replace the theme chips; application topics follow them.

## 7 Dec 2026 (Phase 5)

- Testimonials separated from the facilitator cards: two borderless columns, circular black and white avatars, no visible dates or LinkedIn references, new one-line note.

## 7 Dec 2026 (Phase 4)

- Hero spacing, chronological cohort order, LinkedIn icon links and new credentials sentence.
- Six-slide manual venue carousel replaces the aerial image and the standalone pool photo.
- NoNameYet collaboration credit above the footer.

## 7 Dec 2026 (Phase 3)

- Selected LinkedIn recommendations under both facilitator profiles (three each, manual previous and next) and one peer quote in the room section. Note that Farid's recommendations date from 2009 to 2013.
- LinkedIn profile link labels now start with the visible text.

## 7 Dec 2026 (Phase 2)

Targeted improvements to `/offsite/norrsken-community`.

- Full-bleed Tavertet hero with per-cohort headline, two selectable date rows, venue, price, early deadline, capacity and worksheet link.
- First-time cohort panel restored, with arrival and departure times for both cohorts. Track, date, agenda, form and CTA stay in sync with the URL, back and forward.
- 07:30 optional morning reset on both days, subject to venue availability.
- Investment copy and FAQ rewritten ("Before you decide.", four groups with icons). Worksheet panel and closing strip redesigned; promotional paragraphs removed.
- Future-interest path with its own Netlify form `norrsken-future-interest-2027`.
- Acceptance question reworded. Pool photo added as a secondary venue image.

## 7 Dec 2026

Founders offsite page (`/offsite/norrsken-community`) rebuilt for the two Tavertet cohorts.

- New split hero, cohort selector with deep links, outcomes, facilitators, collapsible day by day programme, venue, curated room, admission steps, investment, three-step application, FAQ, free worksheet panel and final invitation.
- Form `norrsken-offsite-2027` replaces `norrsken-community-v1`. The call-request form is removed.
- Alert and confirmation emails updated for applications, a one-hour conversation and the 31 December 2026 early-bird date.
- Page title and description updated, share image `og-norrsken-community-v2.jpg`.
- Nav button on this route reads "Apply for a place".
