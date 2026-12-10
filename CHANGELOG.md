# Changelog

## 10 Dec 2026 (Karisma workshop resource)

- New page at `/resources/karisma/2026-review-2027-plan/`: hero with the original Karisma logo and workbook download, four clickable workbook page previews in an accessible dialog, the five life areas, a 120-minute facilitation guide with its own print button, the team worksheet, a link to Necessary Endings, downloads, a QR code with PNG and SVG downloads and a copy-link button, and links to karisma.club and kuma.partners.
- Noindex, follow. No sitemap entry, no navigation link, no public index. No forms, storage, cookies or analytics.
- New files only: the page, `resources/karisma/karisma.css`, `resources/karisma/karisma.js` and `assets/resources/karisma/*`, plus one `_redirects` line for the `index.html` form. The landing page files, the offsite pages and every other page are untouched. Design lock holds.
- The original workbook is unchanged (checked byte for byte). The team worksheet uses a nominated custodian for the letter instead of the Marc reference in the original.
- Open points: permission for public Karisma branding, real-phone QR scan after deployment, optional `X-Robots-Tag` for the PDFs.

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
