# www.kuma.partners

The production codebase for the Kuma Partners marketing and advisory site: "When rapid scale stalls execution, we resolve the leadership friction." An elite, operator-led leadership advisory firm working with scale-stage founders, C-suite teams, and VC or PE operating partners on executive friction, decision latency, and structural bottlenecks.

Built as a static site with no build step: semantic HTML, one shared stylesheet, one shared script. Optimized for fast load times and for being read cleanly by both search crawlers and AI answer engines (GEO).

Maintainer note: this repo occasionally gets confused with `offsite.kuma.partners`, a separate joint-venture landing page project that lives in its own repository. The `assets/offsites/` folder below holds real photography for Kuma's own Executive Offsite service line and belongs here. Nothing in this repo should reference the offsite.kuma.partners sub-brand, its configurator, or its retreat logistics. If a pull request touches any of that, it does not belong in this repository.

## 1. Stack

- Semantic HTML5 across six standalone pages, no templating or SSR.
- Vanilla JavaScript in a single `site.js`, no framework and no bundler.
- One shared stylesheet, `styles.css`, using CSS custom properties for the brand palette and CSS Grid's `0fr`/`1fr` `grid-template-rows` trick for every expand and collapse interaction (FAQ, scan timeline, sprint phases).
- Hosted on Netlify. The two lead-capture forms use Netlify Forms (`data-netlify="true"`) rather than a custom backend, so there is nothing to provision beyond the static files.

## 2. Repository structure

```text
index.html              # Main firm landing page
partners.html            # Partner roster, specialist bench, governance
friction-scan.html       # Standalone landing page for Tier 1 (the 14-Day Scan)
alignment-sprint.html    # Standalone landing page for Tier 2 (the 60-90 Day Sprint)
legal.html               # Legal notice
privacy.html             # Privacy policy
site.js                  # Nav, accordions, drawers, scorecard, form wiring
styles.css               # Design tokens and every rule on the site
robots.txt                # Crawler allowlist, points to sitemap.xml and llms.txt
sitemap.xml               # Production URL list
llms.txt                  # Plain-language site summary for AI agents (GEO)
assets/
  logo-icon.png            # Favicon
  logo-lockup.png           # Header and footer wordmark
  og-image.jpg               # Social share image
  team/                       # Headshots for partners and the specialist bench
  offsites/                    # Photography for the Executive Offsites service
```

There is no `assets/brand/` or `assets/clients/` folder. The client pedigree strip on the homepage is plain text (`TikTok`, `P&G`, `IBM`, `Netflix`, and so on inside `.marquee-track`), not logo image files, so there is nothing to keep in sync there.

## 3. Page walkthrough

### index.html

1. Header and navigation. Sticky header with a mobile drawer.
2. Hero. The core positioning line above, with two CTAs: opening the scan modal and jumping to `#engagements`.
3. Proof bar. The text client marquee.
4. `#problem`. A 65 percent leadership-friction stat lockup next to a three-card diagnostic grid.
5. `#approach`, labeled "The operator difference" on the page. A comparison table contrasting Kuma against traditional consultancies and generic coaching collectives.
6. `#engagements`. A tabbed section. The default tab holds the three paid tiers (the 14-Day Friction Scan, the 60-90 Day Alignment Sprint, and Strategic Scaling Advisory); the other two tabs cover Strategic and Executive Offsites and the AI Leadership Transition offer.
7. `#case-studies`, labeled "Proof of impact." Three tabbed case studies, including the 48-hour decision-velocity benchmark.
8. `#scorecard`, the free self-assessment. A 90-second interactive diagnostic that ends in a lead-capture modal.
9. `#investors`. Addressed to VC and PE operating partners: pre-emptive diagnostics, co-founder realignment, and portfolio triage.
10. `#faq`. Ten questions total. The first four render open by default; a "View all 10 questions" toggle reveals the rest. All ten stay present in the static markup either way, so crawlers and AI agents see the full set regardless of JavaScript.
11. `#fit`, "We do not work with everyone. By design." Ideal client profile against out-of-scope mandates.
12. A client-logo strip (`.global-strip`), then `#contact`: the streamlined three-field executive intake form.
13. Footer.

### partners.html

Two full profile cards for the principal partners, Dr. Sven Mulfinger and Vincent Azé, followed by a ten-card specialist bench (Adrian Perreau de Pinninck, Tiffany Missiha, Bree Aesie, Ann Reily, Andrea Ross, Bryan Kramer, Angus Nelson, Colleen Tartow PhD, Márcio Marcos, and Daniel Pascual). Below that, "The Human Operator Moat" ("AI can model your org chart. It cannot fix executive friction.") and a governance section on Kuma's B Corp commitment.

### friction-scan.html and alignment-sprint.html

Dedicated, linkable pages for Tier 1 and Tier 2, used as the landing target for the corresponding tier CTAs on the homepage and in outbound links.

### legal.html and privacy.html

Standard compliance pages, linked from the footer.

## 4. Design tokens and background cadence

All colors are CSS custom properties defined once on `:root` in `styles.css`.

| Token | Value | Role |
|---|---|---|
| `--cream` | `#F4F1EB` | Warm stone base for narrative and diagnostic sections |
| `--navy` | `#284050` | High-conversion action strips only: `#scorecard` and `#contact` |
| (unnamed, set per section) | `#332F2A` | Executive slate, `#investors` only |
| `--teal` | `#588088` | Accent color: eyebrows, links, icons, hover states |
| `--ink` | `#1A1A1A` | Body text |

Sections alternate between the cream tier and a plain white tier (`.proof`, `#approach`, `#case-studies`, `.team-teaser`, `#fit`) so that no two adjacent sections share a background, with the two navy strips and the one slate strip breaking the rhythm deliberately at the highest-stakes points on the page. The slate tone for `#investors` was chosen specifically to stay warm and distinct from `--navy`, so it should not be merged into the navy token even though both read as dark.

## 5. Forms and lead routing

Two real forms, both Netlify Forms with an honeypot field:

- `contact` (`#contact-form`, inside `#contact`). Fields: `email`, `role_stage`, `situation`. Three hidden `select` elements (`role`, `journey`, `brought_here`) still submit with the form; they get populated by JavaScript when a visitor arrives through a specific CTA elsewhere on the page (the investor track, the executive-briefing link, or the scorecard result), so removing them would silently break those flows even though they are not visible in the default form.
- `partner-debrief` (`#debrief-form`), submitted from the Tier 3 debrief modal.

Submission is handled by `wireAjaxForm()` in `site.js`, which posts via `fetch()` and swaps in an inline success state without a page reload, falling back to a normal HTML POST if JavaScript fails. Notification routing (who gets emailed on a new submission) is configured in the Netlify dashboard under Forms, not in this codebase.

## 6. GEO and crawler optimization

`robots.txt` explicitly allows `GPTBot`, `ClaudeBot`, `PerplexityBot`, `Applebot-Extended`, and `Google-Extended`, and points to both `sitemap.xml` and `llms.txt`. `llms.txt` gives AI agents a plain-language summary of the firm, its offerings, and its positioning. `index.html` also carries JSON-LD for `ProfessionalService`, `FAQPage`, `Service`, `Offer`, `OfferCatalog`, and `Person`, all rendered directly into the static markup so nothing depends on client-side JavaScript to be readable.

Entity links (25 Oct 2026): `partners.html` and `offsite/partners.html` carry JSON-LD that links Vincent Azé (`https://vincentaze.com/#vincent-aze`, Founding Partner) and Dr. Sven Mulfinger (`https://mulfinger.com/#sven-mulfinger`) to the organisation id `https://www.kuma.partners/#organization`. Use that same www id on every Kuma site, The Round included. `llms.txt` has an Ecosystem and a Disambiguation section. The team cards link to vincentaze.com. The landing page JSON-LD still needs the same ids (landing page task, locked).

## Resources (`/resources/`)

Public executive resource library, served from folders (`resources/index.html`, `resources/necessary-endings/index.html`), so no `_redirects` rule is needed. Do not add a rule from `/resources` to `/resources/` (same loop as The Round). Not in the main navigation or homepage by design. Styles and script are `resources/resources.css` and `resources/resources.js`. Assets live in `assets/resources/<slug>/`. A new resource needs: a folder with `index.html`, an entry on `resources/index.html` (card and ItemList JSON-LD), two sitemap lines and, if it has a QR code, a locally generated one from its exact canonical URL (segno, error level Q, four-module quiet zone, PNG at 1024 px or more plus SVG).

Necessary Endings redesign (10 Dec 2026): eight full-bleed strips (hero, three reasons, diagnose, evidence, respond, act, take it with you, continue) in `resources/necessary-endings/index.html`, styled by `resources/resources.css` (everything scoped to `.res main`; hero classes are `neh-*` because `hero-*` clashes with `kuma.css`). The decision worksheet (strip 06) has four labelled textareas, is local only (no storage, no network, no analytics) and works without JS as a static form with a link to the blank PDF. `resources.js` adds Print (body class `print-ws`), Clear with inline confirmation, the infographic dialog (focus returns to the opener) and a copy-link button that announces only after the clipboard write succeeds.

Assets in `assets/resources/necessary-endings/`: infographic PNG and WebP sizes (supplied artwork, unchanged), `necessary-endings-branch.webp` (text-free crop used in the hero), `necessary-endings-infographic-kuma-partners.pdf` (single A3 page, raster at about 90 dpi, lossless, not vector, not 300 DPI), `necessary-endings-decision-worksheet-kuma-partners.pdf` (A4, one page, no user data) and the QR code as PNG and SVG (decode to the canonical URL). `_redirects` has two 301 lines from the `index.html` forms to the clean URLs.

Tests (headless Chromium, local server): 124 checks pass at 320, 375, 390, 430, 768, 1024 and 1440 px (overflow, one H1, heading sizes, anchors, dialog, copy, downloads, worksheet, no-JS, print). axe: 0 violations at 390 and 1440. Lighthouse 100/100/100/100 on mobile and desktop. Not tested: real Safari or iPhone, WebKit, a real phone scan of the QR. Open points: public distribution rights for the infographic, attribution against the book not independently verified, the worked example is a hypothetical editorial addition, the hero branch image is a small upscaled crop.

## Annual review and planning (`/resources/annual-review-and-planning/`)

Resource page served from a folder (one 301 from the `index.html` form), indexable, in `sitemap.xml` with an image entry, card and ItemList entry on `/resources/`. Page generated by `tools/annual-review-resource/build_page.py`; page CSS and JS are `resources/annual-review.css` and `resources/annual-review.js`. Documents, previews, QR codes and the toolkit ZIP are in `assets/resources/annual-review-and-planning/` and built by `tools/annual-review-resource/build.py` (then `og.py` for the social image). It is a Kuma Partners edition of the older Karisma workshop page, which stays as it was (noindex, own files in `assets/resources/karisma/`). Never edit the Karisma files for this resource. Each December: update the `EDITION` block in `build_page.py` and the edition and filenames in `build.py`, rebuild, and leave the previous edition's PDFs at their URLs.

Step 4 of the personal workbook is a one-page letter to your future self ("Dear me"). The facilitator's guide has an optional 12 to 15 minute exercise on page 6. Only page 4 previews are regenerated (`PREVIEW_PAGES` in `build.py`).

## Five Levels of Delegation (`/resources/five-levels-of-delegation/`)

Resource page served from a folder (no rewrite; one 301 from the `index.html` form), indexable, in `sitemap.xml`, card on `/resources/`. Page generated by `tools/delegation-resource/build_page.py`, downloads by `build_assets.py` (see `tools/delegation-resource/README.md`). Styles `resources/delegation.css`, script `resources/delegation.js`, rules `resources/delegation-logic.js` (documented in `tools/delegation-resource/DECISION-LOGIC.md`). Assets in `assets/resources/five-levels-of-delegation/` and `assets/og-five-levels-of-delegation.jpg`. Everything runs in the browser: no storage, no network, no analytics. The calculator was removed in WP2 and its source is archived (not served) in `tools/delegation-resource/archive/calculator/`. The page now includes the leadership self-reflection section and the delegation loop diagram (`delegation-communication-loop-kuma-partners` as SVG, PNG and A4 PDF). Tests: `test-logic.cjs` (all 5,184 answer combinations times the AI action checks, plus unsafe inputs) and `test-page.cjs` (browser checks at seven widths, brief copy, tabs and FAQ, print to PDF, axe, downloads, QR, ZIP, privacy).

## Karisma workshop toolkit V2 (`/resources/karisma/2026-review-2027-plan/`)

Current stage: V2 built and tested locally, not yet uploaded or deployed. Shareable page for the Karisma 2026 Review and 2027 Plan workshop (10 Dec 2026). It is `noindex, follow`, not in `sitemap.xml`, not in the navigation, and there is no `/resources/karisma/` index by design. It is not access-controlled. Served from a folder, so no rewrite is needed; `_redirects` only sends the `index.html` form to the clean URL. No forms, cookies, analytics or storage. The page does not load the shared site shell or `index-v2.js`, so there is no cookie notice; the footer links privacy and legal.

Files: `resources/karisma/2026-review-2027-plan/index.html` (generated), `resources/karisma/karisma.css` (scoped to `.kr`, reset rules in `:where()`) and `resources/karisma/karisma.js` (preview dialog with focus trap, copy link announced only after success, print the guide; no storage, no network).

Assets in `assets/resources/karisma/`: the original workbook byte for byte (4 pages, sha256 f628b917...7444), the logo and QR PNG/SVG as supplied, workbook page previews, three new A4 PDFs (team workbook 6 pages, facilitator's guide 6 pages, 90-day commitment sheet 1 page), their thumbnails, and `karisma-2026-review-2027-plan-toolkit.zip` (five PDFs plus QR PNG and SVG). The V1 team worksheet PDF is removed.

Rebuild (needs python3, playwright Chromium, pypdf, Pillow, poppler), from the repo root:

    python3 tools/karisma-pdfs/build.py
    python3 tools/karisma-pdfs/make_page.py

`_headers` carries `X-Robots-Tag: noindex` for `/assets/resources/karisma/*`, merged with the existing rules.

Tests run locally (Chromium): 184 checks pass at 320 to 1440px, axe 0 violations, Lighthouse mobile 99/100/100/69 and desktop 100/100/100/69 (SEO 69 is the intended noindex). Every new PDF page was rendered and inspected.

Outstanding: confirm permission for public Karisma branding and redistribution (no social image is set); scan the QR on real iOS and Android phones after deployment; Safari/WebKit and real-device tests were not run; check the production headers and canonical after deploy. PDFs are tagged with selectable text but PDF/UA is not claimed.

Next steps: upload, deploy, test the live URL, then decide whether the PDFs need further handling after the workshop.

## The Round (`round/`)

The Round by Kuma Partners lives at `https://www.kuma.partners/round/` (since 30 Oct 2026), with the City Partner page at `/round/city-partner`. It moved from theround.kuma.partners on 28 Oct and from `/the-round/` on 30 Oct; both old addresses answer with a 301 to `/round/` (`_redirects` here and in the private repo sven353/theround).

- Folder `round/`: `index.html`, `city-partner.html`, `round.css`, `round.js` and `assets/` (fonts, hero photos `hero-v3.webp` and `hero-m-v3.webp`, card photos, icons, share images in `assets/images/`). Every path is absolute (`/round/...`). Upload Round changes into this folder, never to the top level of the repo.
- Share image: `round/assets/images/og-share-v9.jpg` (6 Nov 2026), a 1200 x 630 render of the hero with its text. Give a new image a new file name so LinkedIn does not show a cached copy.
- Forms on this site: `the-round-apply` (request an introduction; the name live in the page, corrected here on 18 Dec 2026) and `city-partner-conversation`.
- Member sign in links go to `https://ledger.kuma.partners/`, a separate Netlify project (Identity, Blobs and the ledger function) whose code stays in the private repo `sven353/theround`. Never copy ledger code, functions or ledger data into this public repo.
- 6 Nov 2026: hero without the four fact boxes (they repeated the "at a glance" cards), new hero photo, soft left blur, phone menu bar fixed. Stray copies uploaded to the top level by mistake (`index.html`, `round.css`, `city-partner.html`, `assets/hero-*-v3.webp`, `assets/images/`) and the old `the-round/` folder were removed. This README was restored after the ledger README had overwritten it on 28 Oct.

- Cohort size (18 Dec 2026): 10 to 15 founders, CEOs and unconventional builders. The Nonameyet mark is not used on Round pages. Hero headline: "Built for those who carry the ultimate call."
- 18 Dec 2026: positioned as an invite-only, English-language executive decision forum for international founders and CEOs (no revenue threshold). Vocabulary: forum (not board), seat in the cohort (the contract keeps the name The Round Membership Agreement, and Founding Members keep that name), lead facilitator (not chair), immersions (a 24-hour reset and a 2.5-day offsite, each replacing that month's forum), The Ledger, cohort sign in. One FAQ answer keeps "CEO peer group" and "peer advisory board" on purpose for search. Do not describe the Hard Call protocol step by step or publish a minute-by-minute agenda.
- 20 Dec 2026: hero note under the buttons reads "A 30-minute call to check fit, industry overlap and seat availability." Say "industry overlap" there. Since 20 Dec 2026 neither Round page uses "non-compete" or "non-competing": the rule is written as "one seat per industry" (city partner page: "from different industries").

## Social sharing images

Every served page sets `og:image` and `twitter:image` (large-image card) to an existing JPG with matching `og:image:width`, `og:image:height` and alt text. Since 29 Dec 2026 the cards share one design (Sven's homepage card): ink background, wordmark, coral kicker, Source Serif 4 headline with a petrol italic line and teal waves. They are rendered from real fonts at 2400 x 1260 (1200 x 630 at 2x) and saved as JPG quality 90 with 4:4:4 chroma, so LinkedIn's recompression keeps the text sharp. Keep text large: no line under about 22 px at 1200 wide.

- Generator: `tools/og-images/render.cjs` with the card list in `tools/og-images/cards.json` (output path, kicker, headline, italic line, `"brand":"round"` for The Round logo). Fonts and the light Round logo are in the same folder (Source Serif 4 under the SIL Open Font License).
- Homepage and branded fallback: `images/og/kuma-partners-social-v2.jpg` (tool pages, legal, privacy, resources index, client debriefs, Web Summit, AI or Human, Execution Diagnostic).
- Page cards: partners, alignment sprint, friction scan, offsite, offsite partners, insights index and the eight insights (`assets/og-*-v2.jpg`, offsite `-v5`), The Round (`round/assets/images/og-share-v10.jpg`), City Partner (`og-city-partner-v1.jpg`) and the year-end workbook (`round/2026-2027/og-share-2026-2027.jpg`).
- Kept on purpose: the resource infographics (annual review, five levels of delegation, necessary endings) and the two Norrsken campaign images.
- When a card changes, give it a new file name so LinkedIn does not keep a cached copy, update every page that uses it, never delete an image a page still points to, and re-scrape the address in the LinkedIn Post Inspector after the deploy.

## The Round year-end workbook (`/round/2026-2027/`)

Download page for The Round 2026 Review and 2027 Plan workbook (19 Dec 2026). Everything is in `round/2026-2027/`: `index.html`, `workbook.css` (after `/round/round.css`), the PDF, page previews, logo and QR codes. `noindex, follow` plus an `X-Robots-Tag` rule in `_headers`; not in the sitemap, `llms.txt` or the navigation; not access-controlled. `_redirects` only sends the `index.html` form to the folder address. To replace the workbook, keep the PDF file name and regenerate the five previews (480 and 1100 px wide webp) from the new PDF. Next year, make a new folder (for example `/round/2027-2028/`) and leave this one in place.

## Founders offsite page (`/offsite/norrsken-community`)

Unlisted page (noindex) for the Norrsken Barcelona founders offsite at L'Avenc de Tavertet, rebuilt on 7 Dec 2026 from the implementation brief.

- Files: `norrsken-community-v2.html` (shown at the public address by `_redirects`), `norrsken-community.css` (route scoped, classes start with `nx-` or `jo-`), `norrsken-community.js`, `norrsken-community-config.js`, worksheet at `/offsite/norrsken-community/worksheet`.
- Two cohorts: first-time (9 to 11 February 2027) and experienced (26 to 28 January 2027). The cohort follows `?track=first-time` or `?track=experienced`; an invalid value falls back to first-time. Hero, dates, themes, programme and topic list switch together. Without JavaScript every variant stays in the HTML.
- Form `norrsken-offsite-2027` (Netlify Forms, honeypot `bot-field`), three steps in one form. Field names are unchanged from the earlier version except `Cohort`, `Priorities` (hidden, topics joined with a bar) and `Rate shown`. `netlify/functions/submission-created.mjs` and `lib/pulse-emails.mjs` send the alert and the applicant confirmation.
- Early-bird: EUR 2,700 + VAT for payment by 31 December 2026 (`earlyUntil` in the config). After that date the early price disappears from the page and the alert shows the standard rate.
- Admitted founders per cohort go in `norrsken-community-config.js` (`taken`). Leave at 0 until real.
- Images: `assets/Tavertet.jpeg` and `assets/l-avenc-de-tavertet.jpg` with WebP versions (638 and 500 px wide, low resolution), share image `assets/og-norrsken-community-v2.jpg`. Icons are inline Lucide outlines (ISC licence).
- Phase 2 (7 Dec 2026): full-bleed hero (`assets/tavertet-hero-*`, preloaded, navy gradient on the left) with the cohort headline and a two-row date selector (`data-hero-track` radios, synced with the tabs, the form and the URL). Closing strip with `assets/tavertet-close-*`. The standalone pool photo (`assets/tavertet-pool-1000.*`) is no longer used (Phase 4); confirm pool and jacuzzi access with the venue before publishing.
- Future interest (8 Dec 2026): tick box at the top of step 1 switches to a short form `norrsken-future-interest-2027` with full name, work email and an unticked required permission box ("Please keep me informed about future offsites."), plus the privacy link. Consent status, timestamp and source are stored in Netlify Forms. It creates no application and sends no organiser alert (the form was removed from `PULSE_FORMS`); read the entries in the Netlify dashboard. Withdrawal is by email to privacy@kuma.partners. There is no automated unsubscribe and no mailing tool connected. "Back to the full application" returns to the application with all entries kept.
- Application field names are kept (including `Why should you be in this room`) so alerts keep working; only the visible question changed.
- Facilitator LinkedIn links: only verified URLs are shown. Check the "No Name Yet" spelling and the experience attributions before adding more to the credibility sentence.
- Phase 3 (7 Dec 2026): compact testimonials. Three manual LinkedIn recommendation carousels per facilitator sit under each profile card (no autoplay, all slides share one grid cell so the height is the longest quote; without JavaScript all six are listed) and one inline quote (Michel Contini) inside "The quality of the room matters". Quote text is verbatim from the brief, including the authors' punctuation. Recommender LinkedIn profile URLs were not supplied, so the word LinkedIn is plain text. Before keeping them public, verify titles, dates and permission to republish for all seven quotes.
- Phase 4 (7 Dec 2026): hero with more spacing (minimum 780 px on desktop, natural height on mobile); cohorts listed chronologically (experienced 26 to 28 January, then first-time 9 to 11 February) in the hero selector, cohort tabs and application form; LinkedIn "in" icon links (44 px target) beside the facilitator names; shared credentials sentence names Kuma Partners, NoNameYet, Vistage and The Round.
- Venue carousel: six manual slides (native scroll snap, arrow buttons, dots, left and right keys, no autoplay, no dependency) replace the aerial image and the standalone pool photo. Images are `assets/tavertet-venue-*.webp` plus the existing aerial. The suite photo (500 px) and the cliff photo (640 px) are low resolution. Confirm image rights and that the dining room, suites and pool are available to the group.
- Partner credit: `.nx-partner` strip above the footer with `assets/nonameyet-logo.png`, cropped to the letters from the supplied artwork (the letters are transparent cut-outs, so the logo sits on a navy backing in CSS). Links to https://www.nonameyet.com/. No Norrsken endorsement is implied.
- Phase 5 (7 Dec 2026): testimonials moved out of the facilitator cards into a borderless two-column block "What others say about working with us" (Farid left, Sven right, Daniel and Astrid first). Six greyscale 96 px avatars in `assets/avatar-*.webp` (42 px circles). Visible dates and LinkedIn mentions are removed; each slide keeps `data-source` and `data-date` in the HTML. Note under the block: "Recommendations from previous professional engagements." Avatars of the recommenders: confirm permission to use their photos.
- Phase 5b (7 Dec 2026): cohort descriptors. Experienced founders: "Post-seed, scaling, profitable or preparing for an exit." (26 to 28 January 2027). First-time founders: "Pre-launch, friends and family funding (FFF) or pre-seed." (9 to 11 February 2027). Used in the hero rows, cohort tabs, application radios and the FAQ. The radio `value` strings sent to Netlify still carry the old wording (post-seed, Series A+ and profitable; pre-seed and seed) to keep backend values unchanged. "Your cohort" shows the six challenges per track under "What are you navigating right now?" (replaces the theme chips); the application priorities use the same six topics, stored by topic name (limit of 3 unchanged). The company stage dropdown (pre-seed, seed, Series A+, bootstrapped) is unchanged. Open eligibility question: seed-stage founders and founders who have already exited; the FAQ sends borderline cases to the admission conversation rather than excluding them.
- Year review (7 Dec 2026): `/offsite/norrsken-community/worksheet` is now the "2027 founder year review" (`norrsken-community-worksheet-v2.html`, `norrsken-community-worksheet.js`, `.nxw-*` rules in `norrsken-community.css`). Still noindex, nofollow, noarchive and unlisted (not in nav, footer, sitemap or llms.txt). Hero uses `assets/year-review-hero-*` (WebP 800, 1280, 1448 plus a JPG fallback) and share image `assets/og-norrsken-year-review.jpg`. Publication rights for the photograph are unconfirmed; it is not labelled as the upcoming event.
- Year review storage: localStorage only, nothing is sent unless the visitor opens "Send a copy" and ticks consent. Keys `nx-year-review:v2:first-time` and `nx-year-review:v2:experienced` (`{v:2, a:[9 answers], g:[5 agenda fields], t}`) and `nx-year-review:v2:ui` (journey, mode, step per journey). `jo-worksheet-sent` marks a sent copy; the old `jo-worksheet-v1` is not migrated and is removed on clear. Questions live in the `JOURNEYS` object in the JS (nine per journey, three chapters); change the copy there and bump the `v` number if the question order changes.
- Year review form: Netlify form `norrsken-community-worksheet-v1` (name kept for `pulse-emails.mjs`), honeypot `bot-field`. Fields: Full name, Email, Company, consent checkbox, Journey, Consent timestamp, Worksheet version, Question 1 to 9, Answer 1 to 9 and five `Agenda: ...` fields. Confirm in the Netlify dashboard after deploy that the new fields are listed. Print output is built from the same data (`.nxw-print`).
- Year review statistic: omitted. The Eisenmann (HBR 2021) wording could not be verified against the article, so no figure is shown.
- Final refinements (7 Dec 2026): hero cohort label now has 22 px above and 14 px below it; the hero link "Start with the free year review" is removed (the worksheet panel further down stays). The worksheet hero has a secondary "Back to the founders offsite" button (same tab, link rebuilt by `norrsken-community-worksheet.js` with `?track=` from the journey chosen on the worksheet or handed over by the offsite page, whose worksheet links now carry `?track=`). Answers live in localStorage and are untouched by the return.
- Tonal gradients are page scoped (`.nx-main .nx-sec`, `.nx-sec-stone`, `.nx-navy`, `.nxw-final`) and built from existing tokens. Reveals come from `norrsken-reveal.js` (IntersectionObserver, one time, 10 px and about 400 ms, 70 ms stagger up to five steps). It skips the hero, facts strip, application, journey, review and agenda sections, does nothing under reduced motion and adds nothing without JavaScript. Anything on screen at load is not animated.
- Facilitators: second shared paragraph added (`.nx-proof-2`). Confirm the "hundreds of companies" claim with Farid and Sven before publishing. FAQ "Is this a recruitment event for The Round?" has the supplied copy.
- Footer: the light NoNameYet strip is gone. Both Norrsken pages carry an "In collaboration" block inside the dark footer (`.nx-collab`, both logos, captions, description and "Explore NoNameYet", new tab with `rel="noopener noreferrer"`). The supplied NoNameYet file has a light tile with cut-out letters, so it is used as it is, without redrawing. The global footer on other pages is unchanged.
- FAQ and contributing expert (7 Dec 2026): FAQ "Is this an official Norrsken initiative?" sits after "Why only one founder per company?" (supplied copy, no endorsement implied). "With the contribution of Luisa Abalo Pérez" is a compact block (`.nx-guest`) between the shared facilitator paragraphs and the testimonials, with a 76 px greyscale portrait (`assets/luisa-abalo-160.webp`, from the supplied 400 px JPEG) and a LinkedIn icon link in a new tab. Confirm with the organisers before publishing: the "over 20 years" claim, permission to use the photo and her participation in each cohort.
- Launch readiness (7 Dec 2026): share cards `assets/og-norrsken-offsite-2027-v1.jpg` (supplied Tavertet sunrise card, 1200 x 630) and `assets/og-norrsken-year-review-v1.jpg` (working-together photo, navy gradient, headline and subline, built with Inter). Both are versioned names: change the number when a card changes so crawlers refetch. Image rights and brand treatment are unconfirmed; no Norrsken logo. The older `og-norrsken-community-v2.jpg` and `og-norrsken-year-review.jpg` are no longer referenced.
- Metadata: offsite title "Founder Offsite 2027 near Barcelona | Kuma Partners", social title "Not every mistake needs to be yours | Founder Offsite 2027"; worksheet title "Free 2027 Founder Year Review | Kuma Partners", social title "What are you not seeing in your own business? | Free founder year review". Static `og:*`, `twitter:*` and a clean canonical (no `track` or UTM) are in the served HTML, so previews work without JavaScript.
- Indexing decision: unchanged. Both pages stay `noindex, nofollow, noarchive`, unlisted and out of `sitemap.xml`, `llms.txt` and the navigation, until Sven approves public indexing. Noindex is not access control. No JSON-LD is added; if indexing is approved later, Event data for the two cohorts needs verified venue address, +01:00 and a decision on whether an application-based event qualifies for rich results. Testimonials are not event reviews.
- Static summary "The offsite at a glance" (organiser, venue, both cohort dates) sits under the facts strip. The H1 has a screen reader prefix "Founder offsite 2027 in Tavertet." and the experienced hook is `hidden` in the static HTML (JavaScript switches it with the cohort), so only one hook is exposed.
- Share action "Share with a fellow founder" (`norrsken-share.js`): Web Share where available, copy link otherwise, with a live status message. It shares the clean public address (offsite adds `?track=` only when the visitor is on a cohort link; the worksheet never carries anything). Answers and form state are never read.
- Touch targets: text links, facilitator name link and carousel arrows are 44 px high; carousel dots are 32 x 44.
- Lab results (Lighthouse 13.7, simulated mobile, local server without CDN): accessibility 100, best practices 100, performance 86 to 94 on the offsite page (LCP 2.9 to 4.1 s) and 95 on the worksheet (LCP 2.8 s), CLS under 0.02, TBT under 20 ms. SEO 69 is the noindex directive. LCP is above the 2.5 s target in the lab: render-blocking stylesheets and the hero image are the candidates. Field data is not available.
- Final conversion refinements (7 Dec 2026): "Your cohort" closing sentence and the two facilitator paragraphs use the full inner width. The facilitator second paragraph now ends "to help you see what you might be missing". "From reflection to commitment" has its own "Choose your cohort" selector (`name="prog-cohort"`, `data-hero-track`, so the existing track logic keeps it in sync with the hero, tabs, schedules and application form and the URL). Day one and day two summaries are per cohort (proposed copy: check against the detailed agenda).
- Jeff Weiner quotation under the venue text (`.nx-quote`): built but hidden. `showQuote: false` in `norrsken-community-config.js` keeps it out of the page, including no-JS and crawlers, until the original source and publication rights are confirmed. To publish, set `showQuote: true`. No endorsement is implied and there is no review schema.
- "What you will take home" block in "Your investment" (intended outcomes, no guarantees) and a new introduction, fact row and closing sentence in "Before you decide". New line "We are not simply filling places..." sits under the final Apply button. The optional "most valuable person in the room" statement was not added: "The quality of the room matters" and the peer quote already carry that message.
- Decision cost calculator (retired from the visible page on 9 Dec 2026; the markup is kept in `tools/norrsken-calculator-component.html`, the script and CSS stay in the repo, and the page no longer loads the script; to restore it paste the component back into the investment section and re-add `<script src="/norrsken-calculator.js" defer>`; the visible replacement is the `.nx-cost` editorial block) (7 Dec 2026, refined same day): a collapsed accordion (`details.nx-calc`, about 93 px) at the end of "Your investment", with `norrsken-calculator.js`. It follows the shared cohort state (two panels via `data-track-only`, inputs kept separately per cohort in memory). First-time: hours per week (default 20), months slider 1 to 12 (default 3), optional hourly value (blank by default); hours at risk = hours x months x 52/12, weeks = hours / 40; value of time and the fee comparison show only when an hourly value above zero is entered. Experienced: basis selector (net cash burn or operating expenditure, with an info disclosure), monthly amount (default €50,000), months slider, share slider 0 to 100% in 5% steps (default 20%); exposure = amount x months x share / 100, compared with the fixed €3,000 excl. VAT fee on two bars sharing one scale. Messages: above fee shows the percentage that would cover it, equal says 100%, below says it is below the fee, zero says no exposure is estimated. No early rate in the calculator (it stays in the investment section). Nothing is stored, sent or logged. Not on the printed page. Cohort selector (8 Dec 2026): native radios `name="calc-cohort"` (`data-calc-sel`) choose the model. They are seeded from the checked `data-hero-track` radio when the accordion first opens and never write back to the page cohort, URL or form; the panels are shown by the calculator script, not by `data-track-only`.
- No analytics events are added: the site has no analytics layer to reuse. Needs a tool decision before application starts, completions, opt-ins and worksheet clicks can be counted.

### Facilitators and testimonials
Section `#facilitators` holds the two leads (`.jo-person`), the shared paragraphs (`.nx-shared`), Luisa's panel (`.nx-lu`) and three carousels in `.nx-says-3`. Each carousel is a `[data-quotes]` block driven by the generic carousel code in norrsken-community.js. To add a recommendation, add an `li.nx-q-s` and update the "n of 3" text.

### Indexing, schema and application defaults (8 Dec 2026)
The offsite page is indexable (`index, follow`) and listed in `sitemap.xml`; use a private preview or restore `noindex` in the head to hide it. The JSON-LD block in the head must stay in step with the visible dates, fees and facilitators. The application form preselects the page cohort. The statement next to the facilitators is the existing editorial wording until both facilitators approve a direct quotation.

### International positioning (8 Dec 2026)

Kuma Partners is presented as an international executive advisory brand, not an incorporated entity. Partners carry no city on the homepage, partners page, structured data or llms.txt. Barcelona remains only where it describes the offsite services and The Round. The shared footer tag is "Kuma Partners · International Executive Advisory". Legal and privacy pages still need revision once provider identification and the controller arrangement are confirmed.


### Application form refinement (8 Dec 2026)

- Phone (`Phone or WhatsApp`) is optional with no label change. Empty or whitespace is accepted. If given: digits, spaces, brackets, dots, dashes and one leading plus, 6 to 15 digits.
- Step 2 has a seventh card, Other challenges, under both cohort lists. It counts towards the maximum of three. The textarea (`jo-other`) is kept while unticked and is sent only while ticked, as the hidden field `Other challenges detail`. `Priorities` also lists "Other challenges".
- Step 3 replaces the referral block with the "Applying together" copy. Field name `Fellow founder` (was `Referred by`). The organiser alert flags it. The 10% reduction is applied by hand after both applications are accepted for the same cohort. It is not stacked with the early rate in any copy.
- Validation: text is trimmed, whitespace-only answers count as empty, no minimum length, `maxlength` kept (1500 and 1200). Each field has an inline error (`data-err`) tied by `aria-describedby`, the first invalid field takes focus, and the consent boxes now have ids so their errors show inline. Netlify Forms cannot reject a post on the server. The notification function escapes and clips every value.
- Confirmation panel uses the approved copy, `role="status"` and focus on success. It shows only after Netlify returns 200 (the `?submitted=1` address is kept for the no-JavaScript fallback).

- Default cohort is Experienced (v01CC, 9 Dec 2026). Cohort panel (9 Dec 2026): `index-v2.js` toggles `hidden` on the panel of any `role=tablist`; because both cohort tabs share `#panel-track`, `norrsken-community.js` keeps that panel unhidden with a MutationObserver. Do not remove it. `#cohorts` and `#programme` are excluded from the reveal in `norrsken-reveal.js`. Unknown `?track=` values resolve to first-time.

## 7. Deployment

Netlify deploys straight from the `main` branch of this repository. There is no CI step and no build command: whatever is on `main` is what ships. The usual flow is to commit locally, then push to `main` once changes have been checked in a browser (both viewport ranges and the DOM tag balance, since there is no linter running on save). After a push, Netlify's edge deploy is typically live within a minute.

## Across Legal engagement poll (`/across-legal-engagement/`)

Unlisted Spanish poll for the Jungle Session on 17 Dec 2026, a second event on the PPI poll code. Own function (`netlify/functions/across.mjs`, `/api/across/*`) and own store. Facilitator guide, architecture, tests and the delete procedure are in `tools/across-legal-engagement/README.md`. No new environment variables: the admin page uses the same `POLL_ADMIN_KEY` as the PPI poll and the moderator page uses `POLL_MOD_KEY`.

### People proposition (15 Dec 2026)

The homepage team section and `/partners` carry the "People who make leaders want to call" copy. Every person has an anchor on `/partners` (for example `#luisa-abalo-perez`) and the homepage cards link to them. Portraits live in `assets/team/`; Luisa's is `assets/team/luisa-abalo-perez.jpg` (supplied as `Luisa.jpeg`). The homepage and bench show portraits in grayscale through CSS, so originals stay in colour. The optional people filter on `/partners` is not built yet.

## Workshop download pages (`/w/<client>-<token>/`)

One unlisted page per client workshop, so participants can download the slides and exercises from a QR code on the last slide. The random token in the address keeps it unguessable; the page is `noindex,nofollow` (meta tag and `X-Robots-Tag` for `/w/*` in `_headers`), not in `sitemap.xml`, IndexNow or the navigation, and has no script, forms or cookies. It is not access-controlled.

To add one: copy a config in `tools/workshop-pages/workshops/`, give it a new slug (client name plus six random characters), the texts and the file list, then run

    python3 -I tools/workshop-pages/build.py tools/workshop-pages/workshops/<name>.json --src <folder with the PDFs> --qr-out <folder outside the repo>

Rerunning keeps the address. Shared CSS is `w/workshop.css`. To take a page down, delete its folder under `w/`.

Optional config keys: `thanks` (line under the event metadata), `recap` (title, intro, numbered items), `experiment`, `explore` (text links), `next.secondary` (text link under the email button), per-file `button` label, `share_qr` (QR shown on the page with PNG and SVG download links), `host` (short paragraph and link about the client, placed last), `qr_name` (QR PNG and SVG saved in the page folder and copied as INFO-ONLY files) and `slide` (title and subtitle for a 16:9 black closing slide with the QR, rendered to PNG and PDF in the `--qr-out` folder; needs node and playwright).

Pages so far: `/w/across-legal-bs495w/` (Jungle Sessions, Across Legal, 17 Dec 2026).
