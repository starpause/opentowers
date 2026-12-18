#!/usr/bin/env python3
"""Enrich data/monsters.json (attribute/species/abilities) and emit data/roster.js for the PWA.
If data/wiki_monsters.json exists (extracted MonTowers2 wiki stats), merge matching
MonTowers2 entries by name and mark stat_source=w wiki with attribution URL."""
import hashlib, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ATTRS = ["fire","water","earth","wind","light","dark"]
SPECIES = ["humanoid","wild beast","spirit","ancient","immortal","elemental"]
ABILITIES = ["critical","dodge","blocking","regeneration","charge","provoke","recovery","fury","interruption","soul"]
ABILITY_MAP = {
    "taunt": "provoke", "immune": "blocking", "iron skin": "blocking",
    "weapon guard": "blocking", "contact guard": "blocking", "disarm": "interruption",
    "weak point": "critical", "headshot": "critical", "copycat": "soul",
    "strong recovery": "recovery", "metamorphosis": "fury",
}
KEYWORDS = [
    ("fire","fire"),("flame","fire"),("water","water"),("aqua","water"),("earth","earth"),
    ("wind","wind"),("light","light"),("angel","light"),("holy","light"),("dark","dark"),
    ("shadow","dark"),("demon","dark"),("death","dark"),("ghost","dark"),("zombie","dark"),
    ("dragon","ancient"),("golem","ancient"),("elemental","elemental"),("fairy","spirit"),
    ("elf","humanoid"),("dwarf","humanoid"),("witch","humanoid"),("knight","humanoid"),
]

def enrich(m):
    h = int(hashlib.md5(m["id"].encode()).hexdigest()[:8], 16)
    name = m["name"].lower()
    attr = next((a for k,a in KEYWORDS if k in name and a in ATTRS), ATTRS[h % len(ATTRS)])
    species = next((a for k,a in KEYWORDS if k in name and a in SPECIES), SPECIES[(h//7) % len(SPECIES)])
    m.setdefault("attribute", attr)
    m.setdefault("species", species)
    m.setdefault("type", ["normal","attack","defense","hp"][h % 4])
    base = m.get("abilities") or [ABILITIES[h % len(ABILITIES)]]
    abilities = list(dict.fromkeys(base + [ABILITIES[(h//11+i*3) % len(ABILITIES)] for i in range(3)]))[:3]
    m["abilities"] = abilities
    m.setdefault("stat_source", "generated")
    return m

def main():
    data = json.loads((ROOT/"data/monsters.json").read_text())
    monsters = [enrich(m) for m in data["monsters"]]
    wiki_file = ROOT/"data/wiki_monsters.json"
    merged = 0
    if wiki_file.exists():
        wiki = {w["name"].lower(): w for w in json.loads(wiki_file.read_text())}
        for m in monsters:
            if m["source_game"] != "MonTowers2":
                continue
            w = wiki.get(m["name"].lower())
            if not w:
                continue
            for field in ("rarity","attribute","species","type","leader_bonus","max_levels","first_encounter"):
                if w.get(field):
                    m[field] = w[field] if field != "rarity" else str(w[field]).lower()
            if w.get("abilities"):
                m["wiki_abilities"] = w["abilities"]
                mapped = [ABILITY_MAP.get(a.lower(), a.lower()) for a in w["abilities"]]
                m["abilities"] = list(dict.fromkeys(mapped + m["abilities"]))[:3]
            # Wiki raw stats are preserved in data/wiki_monsters.json. In-game
            # stats scale by 0.4 so MonTowers2 monsters share a balance range
            # with the generated MonTowers roster; ratios stay wiki-true.
            if w.get("base_stats") and w["base_stats"].get("atk") is not None:
                m["stats"] = {k: max(0, round((v or 0) * 0.4)) for k, v in w["base_stats"].items()}
            if w.get("growth"):
                m["growth"] = {k: max(0, round((v or 0) * 0.4)) for k, v in w["growth"].items()}
            m["stat_source"] = "montowers2-wiki"
            m["wiki_url"] = w.get("source_url")
            merged += 1
    data["monsters"] = monsters
    data["count"] = len(monsters)
    data["wiki_merged"] = merged
    (ROOT/"data/monsters.json").write_text(json.dumps(data, indent=1))
    compact = [{
        "id": m["id"], "name": m["name"], "game": m["source_game"], "section": m["source_section"],
        "tier": m["tier"], "rarity": m["rarity"], "attribute": m.get("attribute"), "species": m.get("species"),
        "type": m.get("type"), "abilities": m["abilities"], "hp": m["stats"]["hp"], "atk": m["stats"]["atk"],
        "def": m["stats"]["def"], "ghp": m["growth"]["hp"], "gatk": m["growth"]["atk"], "gdef": m["growth"]["def"],
        "sheet": m["art"]["sheet"], "statSource": m.get("stat_source"),
    } for m in monsters]
    (ROOT/"data/roster.js").write_text("window.ROSTER=" + json.dumps(compact) + ";\n")
    print(f"roster: {len(compact)} monsters, wiki-merged {merged}")

if __name__ == "__main__":
    main()
