#!/usr/bin/env python3
"""Generate PWA icons (original tower art) into icons/. Requires Pillow.
Icons are generated rather than committed so the repo stays text-only."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent

def icon(size, path):
    s = size
    img = Image.new("RGB", (s, s), (20, 16, 31))
    d = ImageDraw.Draw(img)
    for y in range(s):
        d.line([(0, y), (s, y)], fill=(20 + int(30 * y / s), 16, 31 + int(50 * y / s)))
    d.ellipse([s*.62, s*.08, s*.90, s*.36], fill=(255, 214, 90))
    d.ellipse([s*.70, s*.05, s*.96, s*.33], fill=(28, 20, 48))
    d.polygon([(s*.30, s*.92), (s*.38, s*.30), (s*.62, s*.30), (s*.70, s*.92)], fill=(74, 53, 126))
    d.rectangle([s*.34, s*.22, s*.66, s*.32], fill=(109, 75, 216))
    for x in (.36, .47, .58):
        d.rectangle([s*x, s*.15, s*(x+.07), s*.23], fill=(109, 75, 216))
    d.rounded_rectangle([s*.44, s*.68, s*.56, s*.92], radius=s*.05, fill=(18, 13, 32))
    d.ellipse([s*.43, s*.40, s*.49, s*.47], fill=(255, 80, 180))
    d.ellipse([s*.52, s*.40, s*.58, s*.47], fill=(80, 220, 255))
    d.rectangle([s*.46, s*.55, s*.54, s*.62], fill=(255, 214, 90))
    img.save(path)

if __name__ == "__main__":
    (ROOT / "icons").mkdir(exist_ok=True)
    icon(192, ROOT / "icons/icon-192.png")
    icon(512, ROOT / "icons/icon-512.png")
    icon(512, ROOT / "icons/maskable-512.png")
    print("icons generated in icons/")
