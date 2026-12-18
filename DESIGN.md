# Design and mechanics spec

## What the originals did (from public reviews and the MonTowers2 wiki)

- Party of 3 monsters, each optionally backed by a support monster
  that boosts stats (MonTowers2).
- Towers are linear sequences of floors, one enemy per floor, boss at
  the top, floors must be cleared in order and can be replayed to farm.
  MonTowers advertised 8 towers and 600+ floors; MonTowers2 towers run
  to at least floor 60-75, with event towers of 30-40 floors.
- Combat opens with a timing minigame: stop a moving pendulum/bar in
  the sweet spot to attack first. Party monsters then attack one by
  one automatically. Consecutive good hits build a damage streak
  (reported as +5% per successful click in MonTowers2).
- Winning can drop the enemy's monster coin, which unlocks that
  monster for summoning. Coin drop rate falls sharply with rarity:
  Common, Uncommon, Rare, Legend, Unique.
- Monsters have rarity, attribute (e.g. Light), species (e.g.
  Humanoid, Spirit, Ancient, Wild Beast, Immortal), a type (Normal,
  Attack, Defense, HP), abilities (Critical, Regeneration,
  Interruption, Charge, Provoke, Recovery, Blocking, Dodge, Fury,
  Soul, and more), a leader bonus, and formation bonuses for specific
  party combinations.
- Stats are ATK / DEF / HP with per-level growth, three forms
  (Normal, Elder, Master) with rising max levels (e.g. 20/35/50 for
  Common, 50/75/100 for Rare and up), and a rebirth/EX track.
- Evolution costs coins plus stones farmed from a field area.
- Mix monsters come from recipes (two ingredient monsters plus a
  recipe item earned in raids). 19 mix monsters are listed on the
  MonTowers2 wiki, e.g. Catos = Cat Woman + Dwarf Soldier.
- Monetization friction to drop: gacha tokens, summon waiting time,
  energy that recharges over minutes to hours, BP costs per floor,
  and monsters permanently dying if defeated in the tower.

## Our version

- Offline-first PWA or single-file web build. Save in IndexedDB /
  localStorage with JSON export and import. No server required ever;
  optional sync later.
- Every monster is farmable from tower floors or craftable by mix
  recipe. Capture chance is shown, and a pity counter guarantees a
  coin after a set number of wins on that floor.
- No energy, no summon timers, no permanent death. Resting is free
  or cheap; potions are a convenience, not a gate.
- Favorites stay viable: forms and rebirth scale any monster, and
  stat growth is normalized by rarity budget rather than raw power
  creep, so a Common raised to Master can clear late towers with the
  right abilities and formation.
- Contributor monsters are data plus art packs, validated by script,
  licensed CC-BY or CC0 by their artists, credited in-game.

## About extracting data from the APK

MonTowers2 for Android was package `com.buffstone.montowers2jp2`,
final version 1.0.14, about 60 MB, Android 2.3.2+, native
armeabi-v7a/x86 code. The game is no longer in operation and off
Google Play; archive sites mirror the APK (Uptodown lists SHA256
c83aa80feba217be98b15b60cb1a342866434b9c6765777ba7c4ebcadb536a75 for
1.0.14, verify any copy against that before trusting it).

Recommendation: do not build on extracted APK data.

1. Legal: mechanics and facts are fine to reimplement, but the APK,
   its code, art, text, and data tables are Buffstone copyright.
   A clean-room spec from public reviews, the fan wiki, and play
   observation keeps the open-source project publishable. Placeholder
   art stays local and out of the repo.
2. Practical: a 2014 native game with server features likely keeps
   balance tables server-side, encrypted, or baked into native code,
   so extraction is slow and yields numbers tuned for gacha and
   energy timers we are removing anyway.
3. Safety: third-party APK mirrors are a malware risk. If you inspect
   a copy for personal research, verify the hash, never install it on
   a phone with accounts, and do not redistribute extracted assets.

The fan wiki already documents per-monster stats, growth, abilities,
first-encounter floors, event tower floor lists, and all mix recipes,
which is enough to tune our own numbers against. Extracted 2026-12-18
via Special:Export: 226 monsters and 31 towers parsed into
`data/wiki_monsters.json` and `data/wiki_towers.json` (CC-BY-SA,
source URL per record). 136 of the 168 MonTowers2 roster monsters
matched by name and now use wiki rarity, attribute, species, type,
abilities, and base stats scaled by 0.4 to share a balance range with
the generated MonTowers roster; raw wiki values stay in the wiki data
file. Growth per level was not in the export (Stats subpages
transclude it), so growth is derived from base stats and marked as
such. Unmatched MonTowers2 entries are mostly MonTowers1 collab
variants and event/minion sheets with no wiki page.
