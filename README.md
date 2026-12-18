# OpenTowers (working title)

An offline-first, open-source monster tower game inspired by the
mechanics of early-2010s mobile monster collectors: climb towers floor
by floor, stop a pendulum in the sweet spot to strike first, capture
monster coins, evolve through three forms, and mix pairs into new
monsters. No gacha, no energy timers, no server, no account.

🎨 **The monster art is placeholder and needs you.** Every portrait in
the game right now is generated placeholder art. Pick a monster, draw
its three forms, and open a pull request: accepted art becomes the
monster every player captures. See CONTRIBUTING_ART.md.

The original MonTowers / MonTowers2 sprite sheets are copyrighted by
Buffstone, so they are not in this repo and must not be redistributed
with this project. That is exactly why contributor art matters: it is
how this game gets real monsters.

## Play it

Once GitHub Pages is enabled for this repo (Settings, Pages, Source:
GitHub Actions), the game is live at
https://starpause.github.io/opentowers/ and installable from the
browser menu or the in-game Install button. It works fully offline
after first load. The Pages workflow in `.github/workflows/pages.yml`
generates the PWA icons and deploys on every push to `main`.

Every monster shows an original generated placeholder portrait until a
contributor art pack replaces it via pull request.

## Run it locally

Serve the folder over http(s) or localhost so the service worker can
install, then open it and use "Install app":

```bash
python3 tools/make_icons.py   # once, generates PWA icons (needs Pillow)
python3 -m http.server 8765
# open http://127.0.0.1:8765/opentowers/ from the parent folder,
# or http://127.0.0.1:8765/ from inside this folder
```

Opening `index.html` as a file also works for play, without install or
offline caching. If a local reference sheet folder sits at
`../montowers-monsters/montowers-monsters/` relative to this folder, it
shows during local development only; the hosted game uses generated
placeholder portraits.

Features: 22 towers x 30 floors (660 floors, boss every 10th),
3 primary + 3 support monsters, pendulum timing with streak bonus,
10 abilities, formation bonuses, capture coins with pity guarantee,
XP/levels, evolution through 3 forms with field-harvested stones,
rebirth so early favorites stay viable, 13 mix recipes, collection
search/filter, contributor pack import, IndexedDB save with JSON
export/import, installable PWA that works fully offline after first
load. No gacha, no energy, no account, no server.

## Layout

- `index.html`, `app.js`, `styles.css` the PWA
- `logic.js` pure game logic, tested by `tests/logic.test.mjs` (`node --test tests/logic.test.mjs`)
- `manifest.webmanifest`, `sw.js`, `icons/` install and offline support
- `data/roster.js` generated roster the app loads (`tools/build_roster.py` rebuilds it, merging `data/wiki_monsters.json` when present)
- `DESIGN.md` mechanics spec and clean-room research notes
- `CONTRIBUTING_ART.md` how to contribute a monster
- `data/monsters.json` 290 placeholder roster entries; 136 MonTowers2 monsters carry wiki stats (scaled 0.4 for balance, raw values in `data/wiki_monsters.json`)
- `data/wiki_monsters.json`, `data/wiki_towers.json` parsed MonTowers2 wiki data, CC-BY-SA with per-record source URLs
- `tools/parse_wiki_export.py` rebuilds the wiki data from Special:Export XML
- `packs/example-monster/` template contributor pack
- `tools/validate_pack.py` pack validator
