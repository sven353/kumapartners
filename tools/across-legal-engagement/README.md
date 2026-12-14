# Across Legal engagement poll (17 December 2026)

Spanish audience poll for the Across Legal Jungle Session, built on the PPI poll code. Unlisted, noindex, not in the sitemap.

Addresses (once deployed):

- Audience: https://www.kuma.partners/across-legal-engagement/
- Big screen: https://www.kuma.partners/across-legal-engagement/screen
- Facilitator: https://www.kuma.partners/across-legal-engagement/admin
- Moderator (optional second person): https://www.kuma.partners/across-legal-engagement/moderator

## Architecture

- `netlify/functions/across.mjs` serves `/api/across/*`. It always uses the Blobs store `across-legal-2026-12-17`. The browser never sends an event id, so the PPI store `ppi-poll` cannot be reached from this event.
- `netlify/functions/lib/across-event.mjs` holds the event id, the six starting questions (editable on the admin page), the Spanish stop words and the event options.
- `netlify/functions/lib/poll-core.mjs` is shared with the PPI poll. It gained optional event options (none for PPI, so PPI behaves as before): starting questions, stop words, moderated live questions, no automatic phone push of open text, question hint, answer length, one-word clouds, whole-phrase clouds, an end-of-session state and a full delete of all responses.
- `netlify/functions/across-cleanup.mjs` is an hourly scheduled function. From 18 December 2026, 10:00 Madrid it deletes all Across Legal responses (both modes). Questions stay.
- Front end copies: `across.html`, `across-poll.js`, `across-render.js`, `across-qa.js`, `across-screen.html`, `across-screen.js`, `across-admin.html`, `across-admin.js`, `across-mod.html`, `across-mod.js`, `across.css`. The PPI files are untouched. Shared: `poll.css`, `poll-qr.js`.
- Passphrase: the same `POLL_ADMIN_KEY` as the PPI poll (a deliberate decision). The optional moderator page uses the existing `POLL_MOD_KEY`. No new environment variable. The moderator key can only moderate the live question list and cannot open, close, reset, export or delete anything. Sharing the passphrase does not share data: the two polls use separate functions, stores, questions, timers, modes, exports and deletion.

## Tests

    node tools/across-legal-engagement/test-across.mjs

Uses an in-memory store. It covers event isolation, authentication, voting rules, moderation, modes, reset, delete and the comparison with the original PPI logic.

## Facilitator guide

1. Open the admin page and enter the passphrase. The header must read Across Legal, Jungle Sessions, 17 Dec 2026.
2. Rehearsal mode is on by default. Open the big screen in a second window, scan the QR code with a phone and run every question once.
3. Before the real session press Live. Live starts empty. Nothing is deleted when you switch modes.
4. Run tab: pick any question in the list (any order, skip freely) and press Open poll. Phones switch within a few seconds. The timer closes the question by itself. Use +15 s to extend. Press Show results when you want the group result on the big screen. The switch at the top decides whether phones also see results.
5. Question 6 (live questions): new questions stay hidden. Press Approve and show on the ones you want on the big screen. Nothing from this question goes to phones unless you press Show list on phones.
6. Back to waiting screen returns phones and the big screen to the welcome screen. End session shows the thank-you screen with the My Spiky Profile button.
7. After the session export the CSV (Data and QR code tab).

## Deleting Across Legal responses

Automatic: all responses are deleted by the hourly function from 18 December 2026, 10:00 Madrid.

Manual: admin page, Data and QR code tab, Delete event data, type DELETE, press the button. It deletes rehearsal and live responses of Across Legal only. Nothing is downloaded automatically: use Download CSV first if you want a copy (it covers the current mode only). Deleting responses on the server does not delete CSV files you downloaded earlier or copies saved elsewhere. The PPI poll is never touched.

Single question: Run tab, Reset this question. All answers of one mode: Start from scratch.

## Known limits

Not load tested beyond a few simultaneous browsers. The poll reads from a key value store on each refresh, so keep the audience under about 150 people and keep the big screen to one window. Phones refresh every 3 seconds, so a new question can take that long to appear.
