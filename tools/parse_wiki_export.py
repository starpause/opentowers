#!/usr/bin/env python3
"""Parse MonTowers2 wiki XML exports (Special:Export) into data/wiki_monsters.json
and data/wiki_towers.json. Wiki content is CC-BY-SA; every record carries its
source_url for attribution. Usage:
  parse_wiki_export.py monsters.xml towers.xml master.xml
Growth per level is not in the page export (Stats subpages transclude it), so
growth is derived as a percentage of base stats calibrated from wiki examples
and marked growth_source=derived."""
import json, re, sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def pages(path):
    root = ET.parse(path).getroot()
    ns = {"mw": root.tag.split("}")[0].strip("{")}
    out = {}
    for p in root.findall(".//mw:page", ns):
        title = p.find("mw:title", ns).text
        text = p.find(".//mw:text", ns)
        out[title] = text.text if text is not None and text.text else ""
    return out

def clean(cell):
    cell = re.sub(r"\[\[File:[^\]]+\]\]", "", cell)
    cell = re.sub(r"\[\[([^\]|]+)(?:\|[^\]]*)?\]\]", r"\1", cell)
    cell = re.sub(r"style=\"[^\"]*\"\|", "", cell)
    return cell.strip(" \t\r\n|")

def link_name(cell):
    m = re.search(r"\[\[(?!File:)([^\]|]+)", cell)
    if m:
        return m.group(1).strip()
    m = re.search(r"\[https?://\S+\s+([^\]]+)\]", cell)
    return m.group(1).strip() if m else clean(cell)

def file_name(cell):
    m = re.search(r"\[\[File:([^\].]+)\.png\]\]", cell)
    return m.group(1).strip() if m else clean(cell)

def parse_master(text):
    monsters = []
    for row in text.split("|-"):
        cells = [c for c in row.strip().split("\n|")]
        cells = [c.strip() for c in cells if c.strip() != "" or True]
        # first cell may carry leading pipe remnants
        cells = [c.lstrip("|").strip() for c in cells]
        while cells and cells[0] == "":
            cells.pop(0)
        if len(cells) < 14 or not cells[0].isdigit():
            continue
        name = link_name(cells[1])
        if not name or name == "Placeholder":
            continue
        def num(c):
            c = clean(c).replace(",", "")
            return int(c) if c.isdigit() else None
        monsters.append({
            "index": int(cells[0]), "name": name,
            "species": file_name(cells[2]).lower(), "rarity": file_name(cells[3]).lower(),
            "attribute": file_name(cells[4]).lower(), "type": file_name(cells[5]).lower(),
            "abilities": [link_name(c) for c in cells[6:9] if link_name(c)],
            "leader_bonus": link_name(cells[9]),
            "base_stats": {"atk": num(cells[10]), "def": num(cells[11]), "hp": num(cells[12])},
            "tower": clean(cells[13]),
            "source_url": "https://montowers2.fandom.com/wiki/" + name.replace(" ", "_"),
        })
    return monsters

def parse_monster_page(name, text):
    out = {}
    m = re.search(r"Max Levels?:\s*([0-9]+)\s*/\s*([0-9]+)\s*/\s*([0-9]+)", text)
    if m:
        out["max_levels"] = [int(m.group(i)) for i in (1, 2, 3)]
    m = re.search(r"First encountered (?:at|on) Floor (\d+) of (?:the )?\[\[([^\]|]+)", text)
    if m:
        out["first_encounter"] = {"tower": m.group(2).strip(), "floor": int(m.group(1))}
    return out

def derived_growth(base):
    return {
        "atk": max(1, round((base.get("atk") or 0) * 0.045)),
        "def": round((base.get("def") or 0) * 0.05),
        "hp": max(1, round((base.get("hp") or 0) * 0.015)),
    }

def parse_towers(tower_pages):
    towers = []
    for title, text in sorted(tower_pages.items()):
        if title == "Towers":
            continue
        floors = []
        for row in text.split("|-"):
            raw = [c for c in row.strip().split("\n|")]
            while raw and raw[0].strip() == "":
                raw.pop(0)
            cells = [clean(c).lstrip("|").strip() for c in raw]
            if len(cells) >= 2 and cells[0].isdigit():
                monster = link_name(raw[1]) if len(raw) > 1 else ""
                if monster and not monster.isdigit():
                    floors.append({"floor": int(cells[0]), "monster": monster})
        m = re.search(r"(\d+)[- ]floor", text)
        floor_count = int(m.group(1)) if m else (max((f["floor"] for f in floors), default=None))
        towers.append({
            "name": title, "floor_count": floor_count, "floors": floors,
            "source_url": "https://montowers2.fandom.com/wiki/" + title.replace(" ", "_"),
        })
    return towers

def main():
    monster_pages = pages(sys.argv[1])
    tower_pages = pages(sys.argv[2])
    master_pages = pages(sys.argv[3])
    monsters = parse_master(master_pages.get("Master Monster List", ""))
    for mon in monsters:
        page = monster_pages.get(mon["name"])
        if page:
            mon.update(parse_monster_page(mon["name"], page))
        if mon["base_stats"].get("atk") is not None:
            mon["growth"] = derived_growth(mon["base_stats"])
            mon["growth_source"] = "derived-from-base"
    towers = parse_towers(tower_pages)
    (ROOT / "data/wiki_monsters.json").write_text(json.dumps(monsters, indent=1))
    (ROOT / "data/wiki_towers.json").write_text(json.dumps(towers, indent=1))
    with_max = sum(1 for m in monsters if m.get("max_levels"))
    with_first = sum(1 for m in monsters if m.get("first_encounter"))
    print(f"monsters {len(monsters)} (max_levels {with_max}, first_encounter {with_first})")
    print(f"towers {len(towers)} (with floor lists {sum(1 for t in towers if t['floors'])})")

if __name__ == "__main__":
    main()
