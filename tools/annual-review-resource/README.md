# Annual review and planning toolkit

Sources and build scripts for the Kuma Partners edition of the year-end review and planning resource.

Needs python3, playwright with Chromium, pypdf, Pillow, segno and poppler (pdftoppm). Run from the repo root:

    python3 tools/annual-review-resource/build.py        # QR codes, five PDFs, previews, thumbnails, toolkit ZIP
    python3 tools/annual-review-resource/og.py           # social sharing image
    python3 tools/annual-review-resource/build_page.py   # resources/annual-review-and-planning/index.html

`build.py` writes editable HTML sources to `src/`, renders A4 PDFs with Chromium (tagged, fonts embedded, selectable text), sets title, author, subject, keywords and language (en-GB) and stops if any page overflows its frame. The Necessary Endings infographic is copied from `assets/resources/necessary-endings/` under its new name and is never modified. Nothing here reads or changes the Karisma files.

Yearly update: change `EDITION` in `build_page.py`, the edition text, years and filenames in `build.py`, rebuild, and keep the previous edition's PDFs in place so existing links keep working. PDF/UA compliance is not claimed.
