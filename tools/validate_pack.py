#!/usr/bin/env python3
"""Validate a contributor monster pack. Usage: validate_pack.py packs/<id>"""
import json, struct, sys
from pathlib import Path

BUDGET = {  # max hp+atk*4+def*8 at level 1, by rarity
    "common": 9000, "uncommon": 12000, "rare": 16000,
    "legend": 21000, "unique": 26000,
}

def png_size(p):
    data = p.read_bytes()[:24]
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    return struct.unpack(">II", data[16:24])

def main():
    pack = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if not pack or not pack.is_dir():
        sys.exit("usage: validate_pack.py packs/<monster-id>")
    errors = []
    meta_file = pack / "monster.json"
    if not meta_file.exists():
        sys.exit(f"missing {meta_file}")
    m = json.loads(meta_file.read_text())
    for field in ["id","name","artist","license","rarity","attribute",
                  "species","type","abilities","stats","growth","flavor"]:
        if field not in m:
            errors.append(f"monster.json missing field: {field}")
    if m.get("license") not in ("CC0-1.0", "CC-BY-4.0"):
        errors.append("license must be CC0-1.0 or CC-BY-4.0")
    if m.get("rarity") not in BUDGET:
        errors.append(f"rarity must be one of {sorted(BUDGET)}")
    else:
        s = m.get("stats", {})
        score = s.get("hp",0) + s.get("atk",0)*4 + s.get("def",0)*8
        if score > BUDGET[m["rarity"]]:
            errors.append(f"stat budget exceeded: {score} > {BUDGET[m['rarity']]} for {m['rarity']}")
    if len(m.get("abilities", [])) > 3:
        errors.append("at most 3 abilities, one per form")
    for form in ("form1.png", "form2.png", "form3.png"):
        p = pack / form
        if not p.exists():
            errors.append(f"missing {form} (original art, transparent PNG, 512x512+)")
        else:
            size = png_size(p)
            if not size:
                errors.append(f"{form} is not a PNG")
            elif size[0] != size[1] or size[0] < 512:
                errors.append(f"{form} should be square and at least 512x512, got {size[0]}x{size[1]}")
    if not (pack / "LICENSE.txt").exists():
        errors.append("missing LICENSE.txt")
    if errors:
        print("INVALID pack:")
        for e in errors:
            print(" -", e)
        sys.exit(1)
    print(f"OK: {m['name']} by {m['artist']} ({m['rarity']}, {m['license']})")

if __name__ == "__main__":
    main()
