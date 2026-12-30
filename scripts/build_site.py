"""Collect the public files into _site, list any bank logos, and fill in the site address."""
import json
import os
import pathlib
import re
import shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "_site"
FILES = ["index.html", "app.js", "config.js", "data.js", "prices.json", "history.json", "logo-on-red.png", "og.png"]
IMAGES = {".png", ".svg", ".webp", ".jpg", ".jpeg"}

shutil.rmtree(OUT, ignore_errors=True)
(OUT / "logos").mkdir(parents=True)
for name in FILES:
    shutil.copy(ROOT / name, OUT / name)
for f in ROOT.glob("google*.html"):  # ownership check for Google Search Console, must stay online
    shutil.copy(f, OUT / f.name)

logos = {}
for f in sorted((ROOT / "logos").iterdir()):
    if f.suffix.lower() in IMAGES and re.fullmatch(r"[A-Za-z0-9]+", f.stem):
        logos[f.stem.upper()] = f.name
        shutil.copy(f, OUT / "logos" / f.name)
(OUT / "logos" / "index.json").write_text(json.dumps(logos))

base = os.environ.get("BASE_URL", "").rstrip("/")
page = (OUT / "index.html").read_text()
(OUT / "index.html").write_text(page.replace("__BASE_URL__", base))
print(f"Built {len(FILES)} files and {len(logos)} logos for {base or 'local use'}.")
