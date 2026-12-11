# Five Levels of Delegation: build tools

Generates everything for `/resources/five-levels-of-delegation/`. Needs Python 3 with segno, fontTools, brotli, pypdf and Pillow, Playwright Chromium and `pdftoppm`.

1. `python3 tools/delegation-resource/build_assets.py` builds the A3 infographics (SVG, PNG, PDF), the A4 landscape delegation loop diagram (SVG, PNG, PDF), the A4 agreement and workshop guide, the QR code, the thumbnails, the Open Graph image and the resource pack ZIP into `assets/resources/five-levels-of-delegation/`. It exits non-zero if any A4 page overflows.
2. `python3 tools/delegation-resource/build_page.py` writes `resources/five-levels-of-delegation/index.html`, lifting the shell from the Necessary Endings page.
3. `node tools/delegation-resource/test-logic.cjs` runs the decision logic tests.
4. `node tools/delegation-resource/test-page.cjs` runs the browser tests against a local server (set `BASE` and `AXE`).

Content for the PDFs and the page is in `content.py`. Rules are in `DECISION-LOGIC.md`. `src/` holds the HTML the A4 PDFs are printed from.

`archive/calculator/` keeps the WP1 script and logic that contained the retired opportunity calculator. It is not served and is not part of the site.
