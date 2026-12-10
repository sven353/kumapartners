# Karisma toolkit PDFs

Sources and build scripts for the three new Karisma PDFs, the thumbnails and the toolkit ZIP.

Needs python3, playwright with Chromium, pypdf, Pillow and poppler (pdftoppm). Run from the repo root:

    python3 tools/karisma-pdfs/build.py       # PDFs, thumbnails, toolkit ZIP
    python3 tools/karisma-pdfs/make_page.py   # rewrites resources/karisma/2026-review-2027-plan/index.html

`build.py` writes editable HTML sources to `src/`, renders A4 PDFs with Chromium (tagged, fonts embedded, selectable text), sets the document title, author, subject and language (en-GB) and stops if any page overflows its frame. `make_page.py` reads the real page counts and file sizes for the download centre.

The original Karisma workbook and the Necessary Endings infographic are inputs only and are never modified. The sources are the accessible text equivalent of the PDFs. PDF/UA compliance is not claimed.
