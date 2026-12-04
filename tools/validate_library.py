#!/usr/bin/env python3
"""Validate library/manifest.json and every book package against the schemas.

    python3 tools/validate_library.py [--root .]

Checks: required fields/types (schema rules, no extra keys), relative ./ paths,
every textPath/audioPath exists and is non-empty UTF-8, totalChapters matches,
ids match, estimatedSizeKb is close to the real size. Exit code 1 on failure.
Standard library only.
"""
import argparse
import json
import re
import sys
from pathlib import Path

MANIFEST_BOOK = {
    "id": str, "title": str, "author": str, "coverColor": str, "totalChapters": int,
    "hasAudio": bool, "path": str, "estimatedSizeKb": (int, float),
}
META = {"id": str, "title": str, "author": str, "chapters": list}
CHAPTER = {"chapterId": str, "title": str, "textPath": str, "audioPath": (str, type(None))}


def check_obj(obj, spec, where, errors):
    if not isinstance(obj, dict):
        errors.append(f"{where}: not an object")
        return
    for k, t in spec.items():
        if k not in obj:
            errors.append(f"{where}: missing '{k}'")
        elif not isinstance(obj[k], t) or (t is int and isinstance(obj[k], bool)):
            errors.append(f"{where}: '{k}' has wrong type")
    for k in obj:
        if k not in spec:
            errors.append(f"{where}: unexpected key '{k}'")


def local(root, rel):
    return root / rel[2:] if rel.startswith("./") else None


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    root = Path(ap.parse_args(argv).root)
    errors = []

    manifest = json.loads((root / "library" / "manifest.json").read_text(encoding="utf-8"))
    check_obj(manifest, {"version": str, "books": list}, "manifest", errors)
    ids = set()
    for b in manifest.get("books", []):
        where = f"manifest[{b.get('id')}]"
        check_obj(b, MANIFEST_BOOK, where, errors)
        if b.get("id") in ids:
            errors.append(f"{where}: duplicate id")
        ids.add(b.get("id"))
        if not re.fullmatch(r"#[0-9A-Fa-f]{6}", str(b.get("coverColor", ""))):
            errors.append(f"{where}: coverColor must be #RRGGBB")
        if isinstance(b.get("totalChapters"), int) and b["totalChapters"] < 1:
            errors.append(f"{where}: totalChapters < 1")
        path = b.get("path", "")
        if not path.startswith("./") or not path.endswith("/"):
            errors.append(f"{where}: path must be relative './.../'")
            continue
        meta_file = local(root, path + "meta.json")
        if not meta_file.is_file():
            errors.append(f"{where}: missing {path}meta.json")
            continue
        meta = json.loads(meta_file.read_text(encoding="utf-8"))
        check_obj(meta, META, f"{b['id']}/meta.json", errors)
        if meta.get("id") != b.get("id"):
            errors.append(f"{where}: meta id mismatch")
        chapters = meta.get("chapters", [])
        if len(chapters) != b.get("totalChapters"):
            errors.append(f"{where}: totalChapters {b.get('totalChapters')} != {len(chapters)} chapters")
        size = 0
        for c in chapters:
            cw = f"{b['id']}/{c.get('chapterId')}"
            check_obj(c, CHAPTER, cw, errors)
            for key in ("textPath", "audioPath"):
                rel = c.get(key)
                if rel is None:
                    continue
                if not str(rel).startswith("./"):
                    errors.append(f"{cw}: {key} must start with './'")
                    continue
                f = local(root, rel)
                if not f.is_file() or f.stat().st_size == 0:
                    errors.append(f"{cw}: {key} missing or empty: {rel}")
                    continue
                size += f.stat().st_size
                if key == "textPath":
                    try:
                        f.read_text(encoding="utf-8")
                    except UnicodeDecodeError:
                        errors.append(f"{cw}: not UTF-8")
        if b.get("hasAudio") is False and any(c.get("audioPath") for c in chapters):
            errors.append(f"{where}: hasAudio false but chapters have audio")
        est = b.get("estimatedSizeKb", 0)
        if size and abs(est - size / 1024) > max(1, size / 1024 * 0.25):
            errors.append(f"{where}: estimatedSizeKb {est} far from actual {size / 1024:.1f}")

    if errors:
        print("FAIL")
        for e in errors:
            print(" -", e)
        sys.exit(1)
    print(f"OK: {len(ids)} book(s) valid")


if __name__ == "__main__":
    main()
