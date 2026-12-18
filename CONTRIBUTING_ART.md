# Contribute a monster

A monster pack is a folder under `packs/`:

```text
packs/your-monster/
  monster.json
  form1.png
  form2.png
  form3.png
  LICENSE.txt
```

Art rules:
- Original art only. No traced or recolored game sprites.
- Transparent PNG, square canvas, 512x512 minimum, character centered
  with margin. Three forms should read as the same monster growing
  more powerful, the way Normal / Elder / Master did.
- Keep it suitable for a general audience unless the pack is tagged
  `mature: true`, in which case it ships in an optional pack.

`monster.json` fields: id (kebab-case, unique), name, artist, license
(CC0-1.0 or CC-BY-4.0), rarity (common/uncommon/rare/legend/unique),
attribute, species, type (normal/attack/defense/hp), abilities (up to
3, one unlocked per form), stats and growth within the rarity budget
in DESIGN.md, flavor text (one or two sentences, your own words).

Validate before submitting:

```bash
python3 tools/validate_pack.py packs/your-monster
```

By submitting you license the art under the license in your pack and
agree to be credited in-game by the name in `monster.json`.

## Claim a monster

Open an "Art" issue naming the monster you want to draw so two people do
not draw the same one, then send a pull request with your pack. Every
monster in the Collection is currently generated placeholder art, so the
whole roster is open. Girl monsters, dragons, slimes, robots: all of it
needs real art, and accepted packs ship in the game for every player.
