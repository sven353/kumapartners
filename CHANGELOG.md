# Changelog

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
