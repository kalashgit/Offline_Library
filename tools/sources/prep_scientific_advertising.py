#!/usr/bin/env python3
"""Prepare the public-domain text of *Scientific Advertising* (Claude C. Hopkins, 1923).

Source scan: https://archive.org/details/scientific-advertising  (a 2021 retyped
PDF of the original text). Only Hopkins' 1923 text is kept: Chapter 1 through
"--- The End ---". Everything the retyper added is removed: title page, running
header/footer (name, page number, website), the product catalogue after the
text, and contact details.

    pdftotext -layout "Scientific Advertising.pdf" sa_layout.txt
    python3 tools/sources/prep_scientific_advertising.py sa_layout.txt > sa_clean.txt
    python3 tools/ingest_text.py sa_clean.txt --id scientific-advertising ...

Output format: "CHAPTER n" line, title line, then paragraphs separated by blank lines.
"""
import re
import sys

BOILERPLATE = re.compile(
    r"^(Carl Galletti|ScientificAdvertising\.com|-\s*\d+\s*-"
    r"|Carl Galletti\s+-\s*\d+\s*-\s+ScientificAdvertising\.com)$"
)
CHAPTER = re.compile(r"^Chapter (\d+)$")
END = "--- The End ---"


def main(path):
    raw = open(path, encoding="utf-8").read().replace("\f", "\n")
    lines = raw.split("\n")
    start = next(i for i, l in enumerate(lines) if l.strip() == "Chapter 1")
    end = next(i for i, l in enumerate(lines) if l.strip() == END)
    body = [l.rstrip() for l in lines[start:end] if not BOILERPLATE.match(l.strip())]

    out, para, title = [], [], []

    def flush():
        if para:
            text = para[0]
            for nxt in para[1:]:
                # every line-end hyphen in this source is a compound word
                # ("beard-" + "wearing"): keep the hyphen, drop the space
                text += nxt if re.search(r"[A-Za-z]-$", text) else " " + nxt
            out.append(re.sub(r"\s+", " ", text).strip())
            para.clear()

    # Layout rules of this scan (pdftotext -layout):
    #   centred line (8+ leading spaces) after "Chapter n" = chapter title
    #   1-7 leading spaces = first line of a paragraph
    #   blank line = page break only, never a paragraph boundary
    for l in body:
        s = l.strip()
        if not s:
            continue
        indent = len(l) - len(l.lstrip(" "))
        m = CHAPTER.match(s)
        if m:
            flush()
            out.append(f"CHAPTER {m.group(1)}")
            title = []
            continue
        if title is not None and indent >= 8:
            title.append(s)
            continue
        if title:
            out.append(" ".join(title))
        title = None
        if 1 <= indent <= 7:
            flush()
        para.append(s)
    flush()
    sys.stdout.write("\n\n".join(out) + "\n")


if __name__ == "__main__":
    main(sys.argv[1])
