#!/usr/bin/env python3
"""Turn a rights-cleared plain-text book into a runtime package.

Upstream preparation step (not part of the app runtime). Standard library only.

    python3 tools/ingest_text.py SOURCE.txt --id scientific-advertising \
        --title "Scientific Advertising" --author "Claude C. Hopkins" \
        --rights-note "US public domain (published 1923); author d. 1932" \
        [--chapter-regex '^CHAPTER [IVXLC]+'] [--color '#7A4A2A'] [--out .]

Writes  library/books/<id>/meta.json  and  text/chNN.txt, adds or replaces the
book in library/manifest.json, and records provenance in
library/books/<id>/SOURCE.md. Run tools/validate_library.py afterwards.

Only use this for public-domain, open-licensed or explicitly permitted text
(see docs/decisions/ADR-002-book-rights-and-storage.md).
"""
import argparse
import hashlib
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

DEFAULT_CHAPTER = r"^\s*(CHAPTER|Chapter)\s+([IVXLC]+|\d+)\b.*$"
PG_START = re.compile(r"^\*\*\*\s*START OF (THE|THIS) PROJECT GUTENBERG.*$", re.M)
PG_END = re.compile(r"^\*\*\*\s*END OF (THE|THIS) PROJECT GUTENBERG.*$", re.M)


def strip_gutenberg(text):
    """Remove Project Gutenberg licence header/footer if present."""
    m = PG_START.search(text)
    if m:
        text = text[m.end():]
    m = PG_END.search(text)
    if m:
        text = text[: m.start()]
    return text


def normalize(text):
    text = text.replace("\r\n", "\n").replace("\r", "\n").replace("﻿", "")
    text = re.sub(r"_([^_\n]+)_", r"\1", text)          # _italics_ markers
    text = re.sub(r"\[Illustration[^\]]*\]", "", text)   # illustration placeholders
    text = re.sub(r"[ \t]+\n", "\n", text)
    paragraphs = [re.sub(r"\s*\n\s*", " ", p).strip() for p in re.split(r"\n\s*\n", text)]
    return [p for p in paragraphs if p]


def split_chapters(paragraphs, chapter_regex):
    pattern = re.compile(chapter_regex)
    chapters, current = [], None
    for p in paragraphs:
        if pattern.match(p) and len(p) < 120:
            current = {"title": p.strip(), "paras": []}
            chapters.append(current)
        elif current is None:
            continue  # front matter before the first chapter heading
        elif not current["paras"] and len(p) < 80 and not p.endswith((".", "!", "?")):
            current["title"] += ": " + p  # subtitle line right after "CHAPTER X"
        else:
            current["paras"].append(p)
    return [c for c in chapters if c["paras"]]


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("source")
    ap.add_argument("--id", required=True)
    ap.add_argument("--title", required=True)
    ap.add_argument("--author", required=True)
    ap.add_argument("--rights-note", required=True, help="why this text may be redistributed")
    ap.add_argument("--source-url", default="")
    ap.add_argument("--chapter-regex", default=DEFAULT_CHAPTER)
    ap.add_argument("--color", default="#4A5A7A")
    ap.add_argument("--out", default=".", help="repository root to write into")
    args = ap.parse_args(argv)

    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", args.id):
        sys.exit("--id must be lowercase-kebab-case")
    if not re.fullmatch(r"#[0-9A-Fa-f]{6}", args.color):
        sys.exit("--color must be #RRGGBB")

    raw = Path(args.source).read_bytes()
    text = strip_gutenberg(raw.decode("utf-8"))
    chapters = split_chapters(normalize(text), args.chapter_regex)
    if not chapters:
        sys.exit("No chapters found - adjust --chapter-regex")

    root = Path(args.out)
    book_dir = root / "library" / "books" / args.id
    text_dir = book_dir / "text"
    text_dir.mkdir(parents=True, exist_ok=True)
    for old in text_dir.glob("ch*.txt"):
        old.unlink()

    meta_chapters, total_bytes = [], 0
    for i, ch in enumerate(chapters, 1):
        name = f"ch{i:02d}.txt"
        body = "\n\n".join(ch["paras"]) + "\n"
        (text_dir / name).write_text(body, encoding="utf-8")
        total_bytes += len(body.encode("utf-8"))
        meta_chapters.append({
            "chapterId": f"ch{i:02d}",
            "title": ch["title"],
            "textPath": f"./library/books/{args.id}/text/{name}",
            "audioPath": None,
        })

    meta = {"id": args.id, "title": args.title, "author": args.author, "chapters": meta_chapters}
    (book_dir / "meta.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    (book_dir / "SOURCE.md").write_text(
        f"# Provenance — {args.title}\n\n"
        f"- Author: {args.author}\n"
        f"- Rights: {args.rights_note}\n"
        f"- Source: {args.source_url or 'see catalog record'}\n"
        f"- Source file SHA-256: {hashlib.sha256(raw).hexdigest()}\n"
        f"- Processed: {datetime.now(timezone.utc).strftime('%Y-%m-%d')} with tools/ingest_text.py\n"
        f"- Chapters: {len(meta_chapters)}\n",
        encoding="utf-8",
    )

    manifest_path = root / "library" / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    entry = {
        "id": args.id,
        "title": args.title,
        "author": args.author,
        "coverColor": args.color,
        "totalChapters": len(meta_chapters),
        "hasAudio": False,
        "path": f"./library/books/{args.id}/",
        "estimatedSizeKb": round(total_bytes / 1024, 1),
    }
    manifest["books"] = [b for b in manifest["books"] if b["id"] != args.id] + [entry]
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"{args.id}: {len(meta_chapters)} chapters, {entry['estimatedSizeKb']} KB")
    for c in meta_chapters:
        print("  ", c["chapterId"], c["title"])


if __name__ == "__main__":
    main()
