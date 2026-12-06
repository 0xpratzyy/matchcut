#!/usr/bin/env python3
# /// script
# requires-python = ">=3.9"
# dependencies = ["pillow", "numpy"]
# ///
"""OCR fallback for words that live in images (newspaper scans, screenshots of headlines).

Uses Tesseract if it is installed (brew install tesseract / apt install tesseract-ocr), otherwise Apple Vision on macOS
(built into the OS, no download). Finds a whole word and returns its pixel box. The box is only as exact as OCR: the
alignment on an OCR shot is approximate (a few px), and the check says so.

    uv run scripts/mc_ocr.py page.png film
"""
import re
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
VISION = Path.home() / ".cache" / "matchcut" / "vision-ocr"


def words_tesseract(path):
    out = subprocess.run(["tesseract", str(path), "-", "--psm", "11", "tsv"], capture_output=True, text=True).stdout
    res = []
    for line in out.splitlines()[1:]:
        p = line.split("\t")
        if len(p) >= 12 and p[11].strip() and float(p[10]) > 30:
            x, y, w, h = map(int, p[6:10])
            res.append((p[11], x, y, x + w, y + h))
    return res


def words_vision(path):
    if not VISION.exists():
        subprocess.run(["bash", str(HERE / "vision-ocr" / "build.sh")], check=True)
    out = subprocess.run([str(VISION), str(path)], capture_output=True, text=True).stdout
    res = []
    for line in out.splitlines():
        p = line.split("\t")
        if len(p) == 5:
            res.append((p[0], *map(float, p[1:])))
    return res


def ocr_words(path):
    if shutil.which("tesseract"):
        return "tesseract", words_tesseract(path)
    if sys.platform == "darwin" and shutil.which("swiftc"):
        return "apple-vision", words_vision(path)
    raise RuntimeError("No OCR available. Install Tesseract (free): brew install tesseract")


def find_word(path, word):
    """All boxes (x0, y0, x1, y1) of the whole word, biggest first."""
    engine, ws = ocr_words(path)
    hits = [(x0, y0, x1, y1) for t, x0, y0, x1, y1 in ws if re.fullmatch(re.escape(word), t.strip(".,;:!?\"'()[]“”‘’—-"), re.I)]
    hits.sort(key=lambda b: -(b[3] - b[1]))
    return engine, hits


if __name__ == "__main__":
    e, h = find_word(sys.argv[1], sys.argv[2])
    print(e, h)
