"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- IndexedDB save (localStorage fallback) ---------- */
const idb = {
  db: null,
  open() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("no indexeddb"));
      const req = indexedDB.open("opentowers", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("kv");
      req.onsuccess = () => { idb.db = req.result; resolve(); };
      req.onerror = () => reject(req.error);
    });
  },
  get(key) {
    return new Promise(resolve => {
      if (!idb.db) return resolve(null);
      const req = idb.db.transaction("kv").objectStore("kv").get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  },
  set(key, value) {
    return new Promise(resolve => {
      if (!idb.db) { try { localStorage.setItem("opentowers-" + key, JSON.stringify(value)); } catch (e) {} return resolve(); }
      const tx = idb.db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(value, key);
      tx.oncomplete = resolve; tx.onerror = resolve;
    });
  },
};

/* ---------- Roster and towers ---------- */
let ROSTER = window.ROSTER.slice();
let byId = {}, byName = {};
function indexRoster() {
  byId = {}; byName = {};
  for (const m of ROSTER) { byId[m.id] = m; if (!byName[m.name]) byName[m.name] = m; }
}
indexRoster();
const TOWERS = [];
for (const m of ROSTER) {
  const key = m.game + " · " + m.section;
  let t = TOWERS.find(t => t.key === key);
  if (!t) { t = { key, name: m.section.replace(/^\d+(st|nd|rd|th) - /, "").replace(/ Monsters$/, "").replace(/ Tower$/, ""), game: m.game, pool: [] }; TOWERS.push(t); }
  t.pool.push(m.id);
}
const FLOORS = 30;

/* ---------- State ---------- */
function freshState() {
  const starterNames = ["Mermaid", "Wood-Elf Druid", "Dragonute"];
  const starters = starterNames.map(n => (ROSTER.find(m => m.name === n) || {}).id).filter(Boolean);
  while (starters.length < 3) starters.push(ROSTER[starters.length].id);
  const owned = {}, hp = {};
  for (const id of starters) { owned[id] = { lvl: 1, xp: 0, form: 0, rebirth: 0 }; hp[id] = Logic.stats(byId[id], owned[id]).hp; }
  return { v: 2, coins: 300, stones: 5, potions: 5, unlocked: 1, owned, hp,
           party: starters, support: [null, null, null], pity: {}, custom: [] };
}
let S = freshState();
function migratePrototype(old) {
  // Prototype save: owned/party keyed by roster index.
  const s = freshState(); s.owned = {}; s.hp = {}; s.party = [];
  s.coins = old.coins ?? s.coins; s.potions = old.potions ?? s.potions; s.unlocked = old.unlocked ?? 1;
  for (const [i, rec] of Object.entries(old.owned || {})) {
    const m = window.ROSTER[+i]; if (!m) continue;
    s.owned[m.id] = { lvl: rec.lvl || 1, xp: rec.xp || 0, form: Logic.formForLevel(rec.lvl || 1, m.rarity), rebirth: 0 };
    s.hp[m.id] = old.hp?.[i] ?? Logic.stats(m, s.owned[m.id]).hp;
  }
  s.party = (old.party || []).map(i => window.ROSTER[i]?.id).filter(Boolean).slice(0, 3);
  if (!s.party.length) return freshState();
  return s;
}
async function loadState() {
  try { await idb.open(); } catch (e) { /* localStorage fallback */ }
  let saved = await idb.get("save");
  if (!saved) {
    try { saved = JSON.parse(localStorage.getItem("opentowers-save") || "null"); } catch (e) {}
  }
  if (saved && saved.v === 2) S = Object.assign(freshState(), saved);
  else {
    try {
      const proto = JSON.parse(localStorage.getItem("opentowers") || "null");
      if (proto && proto.owned) S = migratePrototype(proto);
    } catch (e) {}
  }
  if (S.custom?.length) { ROSTER = window.ROSTER.concat(S.custom); indexRoster(); }
  save();
}
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => idb.set("save", S), 150);
  renderStatus();
}

/* ---------- Helpers ---------- */
function ownedRec(id) { return S.owned[id]; }
function monStats(id) {
  const slot = S.party.indexOf(id);
  const supportId = slot >= 0 ? S.support[slot] : null;
  return Logic.stats(byId[id], ownedRec(id),
    supportId ? byId[supportId] : null, supportId ? ownedRec(supportId) : null);
}
function artHTML(m, form, label) {
  // Contributor art wins, then local placeholder sheets (dev only),
  // then the original procedural placeholder portrait.
  let inner = "";
  if (m.forms && m.forms[form]) inner = `<img class="single" src="${m.forms[form]}" alt="">`;
  else if (m.sheet) inner = `<img src="${esc(encodeURI(m.sheet))}" style="left:${-form * 100}%" onerror="this.outerHTML=window.__ph(this.dataset.mid,${form})" data-mid="${esc(m.id)}" alt="">`;
  else inner = PlaceholderArt.portrait(m, form);
  return `<div class="art r-${esc(m.rarity || "common")}">${inner}<div class="label">${esc(label || m.name)}</div></div>`;
}
window.__ph = (id, form) => PlaceholderArt.portrait(byId[id], form);
function log(t) {
  $("log").textContent = t + "\n" + $("log").textContent;
  const toast = $("toast"); if (toast) toast.textContent = t;
}
const STARS = { common: 1, uncommon: 2, rare: 3, legend: 4, unique: 5 };
function stars(rarity) { return "★".repeat(STARS[rarity] || 1); }
function floater(text, cls) {
  const el = document.createElement("div");
  el.className = "floater " + (cls || ""); el.textContent = text;
  el.style.left = (38 + Math.random() * 24) + "%";
  $("floaters").appendChild(el);
  setTimeout(() => el.remove(), 1050);
}
function renderStatus() {
  $("coinPill").textContent = S.coins;
  $("stonePill").textContent = S.stones;
  $("potionPill").textContent = S.potions;
  $("status").textContent =
    `Coins ${S.coins} · Stones ${S.stones} · Potions ${S.potions} · ` +
    `Monsters ${Object.keys(S.owned).length}/${ROSTER.length} · Floors unlocked ${S.unlocked}/${TOWERS.length * FLOORS}`;
  const cc = $("collCount");
  if (cc) cc.textContent = `${Object.keys(S.owned).length}/${ROSTER.length}`;
  const pl = $("progressLine");
  if (pl) pl.textContent = `Monsters ${Object.keys(S.owned).length}/${ROSTER.length} · Floors unlocked ${S.unlocked}/${TOWERS.length * FLOORS}`;
}
function formationLine() {
  const names = S.party.map(id => byId[id].name), attrs = S.party.map(id => byId[id].attribute);
  const f = Logic.activeFormations(names, attrs);
  $("formationLine").textContent = f.length
    ? "Formation: " + f.map(x => `${x.name} (${x.note})`).join(", ") : "";
  return Logic.formationMults(names, attrs);
}

/* ---------- Battle ---------- */
let B = null, needle = 0, raf = null, needleStart = 0;
function tick(ts) {
  if (!needleStart) needleStart = ts;
  const slider = B && B.slider;
  const period = slider ? slider.period : 2600;
  const phase = ((ts - needleStart) % period) / period;
  needle = slider ? Logic.patternPosition(slider.pattern.id, phase)
                  : 50 + 50 * Math.sin(phase * Math.PI * 2 - Math.PI / 2);
  $("needle").style.left = `calc(${needle}% - 4px)`;
  if (B && B.roundStart) {
    const u = Logic.urgencyMult(ts - B.roundStart);
    const el = $("urgencyLine");
    el.textContent = `⚡ Damage x${u.toFixed(2)}${u > 1.05 ? " — strike fast!" : ""}`;
    el.classList.toggle("hot", u > 1.5);
    el.style.opacity = 0.55 + (u - 1) * 0.45;
  }
  raf = requestAnimationFrame(tick);
}
const ENV_BY_ATTR = { dark: "dungeon", holy: "sky", light: "sky", earth: "forest",
  nature: "forest", wind: "forest", fire: "volcano", water: "volcano" };
function renderSlider(slider) {
  const colors = { perfect: "#2ee66b", great: "#ffd94d", good: "#ff8a3d", weak: "#5a5470", miss: "#d93a3a" };
  $("bar").innerHTML = slider.zones.map(z =>
    `<div class="zone" style="left:${z.from}%;width:${z.to - z.from}%;background:${colors[z.kind]}"></div>`).join("") +
    `<div id="needle"></div>`;
  $("patternLine").textContent =
    `${slider.pattern.icon} ${slider.pattern.label} pattern · sweet spot ${slider.center < 42 ? "left" : slider.center > 58 ? "right" : "center"} · green ${slider.green}%`;
}
function startNeedle() { cancelAnimationFrame(raf); needleStart = 0; raf = requestAnimationFrame(tick); }
function renderTowers() {
  const sel = $("towerSel");
  if (!sel.options.length) {
    sel.innerHTML = TOWERS.map((t, i) =>
      `<option value="${i}">${i + 1}. ${esc(t.name)} (${t.game === "MonTowers" ? "MT1" : "MT2"})</option>`).join("");
    sel.onchange = renderTowers;
  }
  const ti = +sel.value;
  $("floors").innerHTML = Array.from({ length: FLOORS }, (_, f) => {
    const n = ti * FLOORS + f + 1;
    const enemy = byId[TOWERS[ti].pool[f % TOWERS[ti].pool.length]];
    const cls = n === S.unlocked ? "current" : n < S.unlocked ? "done" : "";
    const icon = (f + 1) % 10 === 0 ? "👑" : n < S.unlocked ? "✅" : n === S.unlocked ? "⚔️" : "🔒";
    return `<button class="${cls}" ${n > S.unlocked ? "disabled" : ""} data-floor="${f + 1}">${icon} Floor ${f + 1}${(f + 1) % 10 === 0 ? " BOSS" : ""}<span class="fmeta">${esc(enemy.name)} ${stars(enemy.rarity)}</span></button>`;
  }).join("");
  $("floors").querySelectorAll("button").forEach(b =>
    b.onclick = () => { showTab("battle"); startBattle(ti, +b.dataset.floor); });
}
function renderPartyArt() {
  $("partyArt").innerHTML = S.party.map(id => {
    const st = monStats(id), cur = Math.max(0, Math.round(S.hp[id] ?? st.hp));
    return `<div class="partyMon">${artHTML(byId[id], ownedRec(id).form)}
      <div class="plabel">${esc(byId[id].name)} Lv${ownedRec(id).lvl}</div>
      <div class="hpbar"><div style="width:${Math.round(cur / st.hp * 100)}%"></div><span>${cur}/${st.hp}</span></div></div>`;
  }).join("");
  formationLine();
}
function healParty() { for (const id of Object.keys(S.owned)) S.hp[id] = monStats(id).hp; }
function nextFloor() {
  const n = Math.min(S.unlocked, TOWERS.length * FLOORS);
  const ti = Math.floor((n - 1) / FLOORS), floor = ((n - 1) % FLOORS) + 1;
  $("towerSel").value = ti; renderTowers(); startBattle(ti, floor);
}
function startBattle(ti, floor) {
  if (!S.party.length) return log("Pick a party first (Party tab).");
  const tower = TOWERS[ti];
  const pool = tower.pool;
  const ei = pool[(floor - 1) % pool.length];
  const boss = floor % 10 === 0;
  const lvl = Math.max(1, ti * 3 + Math.ceil(floor / 3));
  const st = Logic.enemyStats(byId[ei], lvl, boss);
  B = { ti, floor, ei, ehp: st.hp, emax: st.hp, eatk: st.atk, edef: st.def,
        streak: 0, charged: {}, soulUsed: {},
        slider: Logic.sliderFor(byId[ei].name + ti + floor, byId[ei].rarity, ti, boss),
        roundStart: performance.now() };
  const env = ENV_BY_ATTR[byId[ei].attribute] || ["dungeon", "forest", "sky", "volcano"][ti % 4];
  $("sceneBg").style.backgroundImage =
    `linear-gradient(180deg,#120a2866,#120a2822 40%,#120a28cc),url("assets/env-${env}.webp")`;
  renderSlider(B.slider);
  $("battleTitle").textContent = `🗼 ${tower.name} · Floor ${floor}${boss ? " 👑 BOSS" : ""}`;
  $("streak").textContent = "";
  const cfg = Logic.RARITY[byId[ei].rarity];
  const em = byId[ei];
  $("enemy").className = "";
  $("enemy").innerHTML = artHTML(em, Logic.formForLevel(lvl, em.rarity)) +
    `<div class="nameplate">${esc(em.name)} <span class="stars">${stars(em.rarity)}</span> Lv ${lvl}</div>` +
    `<div class="hpbar"><div id="ehpFill" style="width:100%"></div><span><b id="ehp">${B.ehp}</b>/${B.emax}</span></div>` +
    `<div class="enemyMeta">ATK ${B.eatk} · DEF ${B.edef} · ${em.rarity} · 🪙 capture ${Math.round(cfg.capture * 100)}% (pity ${S.pity[ei] || 0}/${cfg.pity})</div>`;
  $("result").innerHTML = "";
  $("attackBtn").disabled = false;
  startNeedle();
  log(`Wild ${byId[ei].name} appeared! Stop the pendulum in the green!`);
  renderPartyArt();
}
function abilityOf(id, form) { return byId[id].abilities.slice(0, form + 1); }
function partyDamage(id, mult) {
  const m = byId[id], rec = ownedRec(id), st = monStats(id);
  const abilities = abilityOf(id, rec.form);
  let mlt = mult * formationLine().atk;
  if (abilities.includes("charge") && !B.charged[id]) { mlt *= 1.8; B.charged[id] = true; log(`${m.name} charges in!`); }
  if (abilities.includes("fury")) {
    const frac = Math.max(0, (S.hp[id] ?? st.hp) / st.hp);
    mlt *= 1 + (1 - frac) * 0.6;
  }
  let d = Logic.damage(st.atk, B.edef, mlt);
  if (abilities.includes("critical") && Math.random() < 0.2) { d = Math.round(d * 1.8); log(`${m.name} critical!`); }
  return d;
}
function enemyTurn() {
  const alive = S.party.filter(id => (S.hp[id] ?? monStats(id).hp) > 0);
  if (!alive.length) return lose();
  // Interruption: any living party member with it can cancel the enemy turn.
  for (const id of alive) {
    if (abilityOf(id, ownedRec(id).form).includes("interruption") && Math.random() < 0.25) {
      log(`${byId[id].name} interrupts the enemy attack!`); return;
    }
  }
  const provokers = alive.filter(id => abilityOf(id, ownedRec(id).form).includes("provoke"));
  const target = (provokers.length ? provokers : alive)[Math.floor(Math.random() * (provokers.length || alive.length))];
  const m = byId[target], abilities = abilityOf(target, ownedRec(target).form);
  if (abilities.includes("dodge") && Math.random() < 0.2) { log(`${m.name} dodged.`); return; }
  let d = Logic.damage(B.eatk, monStats(target).def, 1);
  if (abilities.includes("blocking")) d = Math.round(d * 0.6);
  S.hp[target] = (S.hp[target] ?? monStats(target).hp) - d;
  floater(`-${d}`, "hurt");
  log(`${byId[B.ei].name} hits ${m.name} for ${d}.`);
  if (S.hp[target] <= 0 && abilities.includes("soul") && !B.soulUsed[target]) {
    B.soulUsed[target] = true;
    S.hp[target] = Math.round(monStats(target).hp * 0.25);
    log(`${m.name}'s soul refuses to fall, back at 25% HP!`);
  }
  if (abilities.includes("regeneration") && S.hp[target] > 0)
    S.hp[target] = Math.min(monStats(target).hp, S.hp[target] + Math.round(monStats(target).hp * 0.05));
  if (S.party.every(id => (S.hp[id] ?? 1) <= 0)) lose();
}
function lose() {
  $("attackBtn").disabled = true; cancelAnimationFrame(raf);
  const ti = B.ti, floor = B.floor;
  healParty();
  log("Party wiped, but nobody is lost and everyone is healed. Try again or farm an earlier floor.");
  $("result").innerHTML = `<div class="banner lose"><h2>💀 Defeat</h2>
    <div class="rewards">Floor ${floor} wins this round.<br>Party healed, nothing lost.</div>
    <button id="retryBtn">⚔ Retry floor ${floor}</button>
    <button id="mapBtn" class="alt">🗼 Tower map</button></div>`;
  $("mapBtn").onclick = () => { $("result").innerHTML = ""; showTab("tower"); };
  $("retryBtn").onclick = () => startBattle(ti, floor);
  B = null; save(); renderAll();
}
function attack() {
  if (!B) return;
  const q = Logic.sliderQuality(B.slider, needle);
  if (!q.first) {
    log(`${q.label} timing, enemy strikes first.`);
    enemyTurn();
    if (!B) return;
  } else log(`${q.label} timing.`);
  B.streak = q.first ? B.streak + 1 : 0;
  $("streak").textContent = B.streak > 1 ? `🔥 x${B.streak} streak` : "";
  const urgency = Logic.urgencyMult(performance.now() - B.roundStart);
  const mult = q.mult * (1 + B.streak * 0.05) * urgency;
  log(`Urgency bonus x${urgency.toFixed(2)}.`);
  B.roundStart = performance.now();
  let total = 0;
  document.querySelectorAll(".partyMon").forEach((el, i) => {
    el.classList.remove("lunge"); void el.offsetWidth;
    setTimeout(() => el.classList.add("lunge"), i * 110);
  });
  for (const id of S.party) {
    if ((S.hp[id] ?? monStats(id).hp) <= 0) continue;
    const d = partyDamage(id, mult);
    B.ehp -= d; total += d;
    log(`${byId[id].name} hits for ${d}.`);
    if (B.ehp <= 0) break;
  }
  const enemyEl = $("enemy");
  enemyEl.classList.remove("hit"); void enemyEl.offsetWidth; enemyEl.classList.add("hit");
  floater(q.kind === "perfect" ? `PERFECT -${total}` : `${q.label} -${total}`, q.kind === "perfect" ? "big" : "");
  const ehpEl = $("ehp"); if (ehpEl) ehpEl.textContent = Math.max(0, B.ehp);
  const fill = $("ehpFill"); if (fill) fill.style.width = Math.max(0, B.ehp / B.emax * 100) + "%";
  if (B.ehp <= 0) return win();
  if (q.first) enemyTurn();
  save(); renderPartyArt();
}
function win() {
  $("attackBtn").disabled = true; cancelAnimationFrame(raf);
  const n = B.ti * FLOORS + B.floor;
  S.unlocked = Math.max(S.unlocked, Math.min(TOWERS.length * FLOORS, n + 1));
  const coins = 30 + B.ti * 10 + B.floor * 2;
  S.coins += coins;
  if (B.floor % 10 === 0) { S.stones += 2; log("Boss drop: 2 evolution stones."); }
  if (Math.random() < 0.25) { S.potions++; log("Found an HP potion."); }
  const xp = 35 + B.ti * 15 + B.floor * 3;
  for (const id of S.party) {
    const rec = ownedRec(id); rec.xp += xp;
    while (rec.xp >= Logic.xpForLevel(rec.lvl)) {
      rec.xp -= Logic.xpForLevel(rec.lvl); rec.lvl++;
      log(`${byId[id].name} reached level ${rec.lvl}.`);
    }
    if (abilityOf(id, rec.form).includes("recovery"))
      for (const pid of S.party)
        if ((S.hp[pid] ?? 0) > 0) S.hp[pid] = Math.min(monStats(pid).hp, S.hp[pid] + Math.round(monStats(pid).hp * 0.1));
  }
  const enemy = byId[B.ei];
  let captureMsg = "";
  if (!S.owned[B.ei]) {
    const roll = Logic.captureRoll(enemy.rarity, S.pity[B.ei] || 0);
    if (roll.caught) {
      S.owned[B.ei] = { lvl: 1, xp: 0, form: 0, rebirth: 0 };
      S.hp[B.ei] = Logic.stats(enemy, S.owned[B.ei]).hp;
      delete S.pity[B.ei];
      captureMsg = `${enemy.name} captured!`;
      log(`Capture coin${roll.guaranteed ? " (pity)" : ""}! ${enemy.name} joined your collection.`);
    } else {
      S.pity[B.ei] = (S.pity[B.ei] || 0) + 1;
      captureMsg = `No coin yet (${S.pity[B.ei]}/${Logic.RARITY[enemy.rarity].pity} pity)`;
      log(`No capture coin (${S.pity[B.ei]}/${Logic.RARITY[enemy.rarity].pity} toward pity). Replay the floor to farm it.`);
    }
  } else { S.coins += 25; log("Duplicate coin converted to 25 coins."); }
  log(`Victory on floor ${B.floor}. +${coins} coins, +${xp} XP to party.`);
  const ti = B.ti, floor = B.floor;
  const wasCaught = captureMsg.endsWith("captured!");
  healParty();
  $("result").innerHTML = `<div class="banner win"><h2>🏆 Victory!</h2>
    ${wasCaught ? `<div class="captureCard">${artHTML(enemy, 0)}</div><div class="rewards">🪙 <b>${esc(enemy.name)}</b> captured! <span class="stars">${stars(enemy.rarity)}</span></div>` : ""}
    <div class="rewards">+${coins} 🪙 · +${xp} XP${captureMsg && !wasCaught ? "<br>" + captureMsg : ""}</div>
    <button id="nextBtn">▶ Next floor</button>
    <button id="replayBtn" class="alt">Replay floor ${floor}</button></div>`;
  $("nextBtn").onclick = nextFloor;
  $("replayBtn").onclick = () => startBattle(ti, floor);
  B = null; save(); renderAll();
}

/* ---------- Party tab ---------- */
let assignMode = "primary";
function renderParty() {
  $("slots").innerHTML = [0, 1, 2].map(i => {
    const p = S.party[i], sup = S.support[i];
    return `<div class="slot card"><b>Primary ${i + 1}</b>
      ${p ? artHTML(byId[p], ownedRec(p).form) + `<button data-clear-party="${i}">Clear</button>` : "<p class=small>Empty</p>"}
      <b>Support</b>
      ${sup ? artHTML(byId[sup], ownedRec(sup).form) + `<button data-clear-support="${i}">Clear</button>` : "<p class=small>Empty</p>"}
    </div>`;
  }).join("");
  $("slots").querySelectorAll("[data-clear-party]").forEach(b => b.onclick = () => {
    S.party.splice(+b.dataset.clearParty, 1); save(); renderAll();
  });
  $("slots").querySelectorAll("[data-clear-support]").forEach(b => b.onclick = () => {
    S.support[+b.dataset.clearSupport] = null; save(); renderAll();
  });
  $("owned").innerHTML = Object.keys(S.owned).map(id => {
    const m = byId[id], rec = ownedRec(id), st = monStats(id);
    const cost = rec.form < 2 ? Logic.evolveCost(rec.form) : null;
    const canEvolve = cost && rec.lvl >= cost.minLevel && S.coins >= cost.coins && S.stones >= cost.stones;
    const canRebirth = rec.form === 2 && rec.lvl >= 30;
    return `<div class="mon">${artHTML(m, rec.form)}
      <b>${esc(m.name)}</b><br><span class="small">${m.rarity} · ${m.attribute} · ${m.species}<br>
      Lv ${rec.lvl} · Form ${rec.form + 1}/3${rec.rebirth ? " · Rebirth " + rec.rebirth : ""}<br>
      HP ${Math.max(0, Math.round(S.hp[id] ?? st.hp))}/${st.hp} ATK ${st.atk} DEF ${st.def}<br>
      Abilities: ${abilityOf(id, rec.form).join(", ")}</span><br>
      <button data-assign="${id}">Assign</button>
      ${cost ? `<button data-evolve="${id}" ${canEvolve ? "" : "disabled"}>Evolve (${cost.coins}c, ${cost.stones} stones, Lv ${cost.minLevel}+)</button>` : ""}
      ${canRebirth ? `<button data-rebirth="${id}">Rebirth</button>` : ""}
    </div>`;
  }).join("");
  $("owned").querySelectorAll("[data-assign]").forEach(b => b.onclick = () => assign(b.dataset.assign));
  $("owned").querySelectorAll("[data-evolve]").forEach(b => b.onclick = () => evolve(b.dataset.evolve));
  $("owned").querySelectorAll("[data-rebirth]").forEach(b => b.onclick = () => rebirth(b.dataset.rebirth));
}
function assign(id) {
  if (assignMode === "primary") {
    if (S.party.includes(id) || S.party.length >= 3) return;
    S.party.push(id);
  } else {
    if (S.party.includes(id) || S.support.includes(id)) return;
    const slot = S.support.indexOf(null);
    if (slot < 0 || slot >= S.party.length) return;
    S.support[slot] = id;
  }
  save(); renderAll();
}
function evolve(id) {
  const rec = ownedRec(id), cost = Logic.evolveCost(rec.form);
  if (rec.lvl < cost.minLevel || S.coins < cost.coins || S.stones < cost.stones) return;
  S.coins -= cost.coins; S.stones -= cost.stones; rec.form++;
  S.hp[id] = monStats(id).hp;
  log(`${byId[id].name} evolved to form ${rec.form + 1}!`);
  save(); renderAll();
}
function rebirth(id) {
  const rec = ownedRec(id);
  rec.lvl = 1; rec.xp = 0; rec.form = 0; rec.rebirth++;
  S.hp[id] = monStats(id).hp;
  log(`${byId[id].name} reborn (rebirth ${rec.rebirth}), stats permanently up.`);
  save(); renderAll();
}

/* ---------- Collection ---------- */
function renderCollection() {
  const q = ($("search").value || "").toLowerCase();
  const rarity = $("rarityFilter").value, ownedOnly = $("ownedOnly").checked;
  const list = ROSTER.filter(m =>
    (!rarity || m.rarity === rarity) && (!ownedOnly || S.owned[m.id]) &&
    (!q || (m.name + " " + m.species + " " + m.attribute + " " + m.section).toLowerCase().includes(q)));
  $("collection").innerHTML = `<p class="small">${list.length} shown</p>` + list.slice(0, 300).map(m => {
    const owned = S.owned[m.id], cfg = Logic.RARITY[m.rarity];
    return `<div class="mon r-${m.rarity} ${owned ? "" : "unowned"}">${artHTML(m, owned ? owned.form : 0)}
      <b>${esc(m.name)}</b><br><span class="small">${m.rarity} · ${m.attribute} · ${m.species}<br>
      ${esc(m.game)} · ${esc(m.section)}<br>
      ${owned ? `Owned · Lv ${owned.lvl} · Form ${owned.form + 1}/3`
              : `Capture ${Math.round(cfg.capture * 100)}% · pity ${S.pity[m.id] || 0}/${cfg.pity}`}</span></div>`;
  }).join("");
}

/* ---------- Mix ---------- */
function renderMix() {
  $("mixList").innerHTML = Logic.RECIPES.map(([out, a, b]) => {
    const oi = byName[out], have = byName[a] && byName[b] && S.owned[byName[a].id] && S.owned[byName[b].id];
    const done = oi && S.owned[oi.id];
    return `<div>${esc(out)} = ${esc(a)} + ${esc(b)}
      <button data-mix="${esc(out)}" ${have && !done && S.coins >= 50 ? "" : "disabled"}>
      ${done ? "Owned" : "Mix (50 coins)"}</button></div>`;
  }).join("");
  $("mixList").querySelectorAll("[data-mix]").forEach(btn => btn.onclick = () => {
    const m = byName[btn.dataset.mix];
    if (!m || S.coins < 50 || S.owned[m.id]) return;
    S.coins -= 50;
    S.owned[m.id] = { lvl: 5, xp: 0, form: 0, rebirth: 0 };
    S.hp[m.id] = Logic.stats(m, S.owned[m.id]).hp;
    log(`Mixed ${m.name}!`);
    save(); renderAll();
  });
}

/* ---------- Field, rest, potion ---------- */
$("fieldBtn").onclick = () => {
  if (S.coins < 10) { $("fieldLog").textContent = "Need 10 coins."; return; }
  S.coins -= 10;
  const stones = 1 + Math.floor(Math.random() * 3);
  S.stones += stones;
  let msg = `Harvested ${stones} evolution stone(s).`;
  if (Math.random() < 0.2) { S.potions++; msg += " Found an HP potion."; }
  $("fieldLog").textContent = msg;
  save(); renderAll();
};
$("restBtn").onclick = () => {
  healParty();
  log("Party fully rested. Free, no waiting timer.");
  save(); renderAll();
};
$("potionBtn").onclick = () => {
  if (S.potions < 1) return log("No potions left. Boss floors and the field drop more.");
  S.potions--;
  for (const id of S.party) S.hp[id] = Math.min(monStats(id).hp, (S.hp[id] ?? 0) + Math.round(monStats(id).hp * 0.5));
  log("HP potion used, party healed 50%.");
  save(); renderPartyArt();
};
$("attackBtn").onclick = attack;
$("bar").onclick = () => { if (B) attack(); };
document.addEventListener("keydown", e => {
  if (e.code === "Space" && B && !$("tab-battle").hidden) { e.preventDefault(); attack(); }
});

/* ---------- Tabs ---------- */
function showTab(name) {
  $("tabs").querySelectorAll("button").forEach(x => x.classList.toggle("sel", x.dataset.tab === name));
  document.querySelectorAll(".tab").forEach(t => t.hidden = t.id !== "tab-" + name);
  renderAll();
}
$("tabs").querySelectorAll("button").forEach(b => b.onclick = () => showTab(b.dataset.tab));
$("assignPrimary").onclick = () => { assignMode = "primary"; $("assignPrimary").classList.add("sel"); $("assignSupport").classList.remove("sel"); };
$("assignSupport").onclick = () => { assignMode = "support"; $("assignSupport").classList.add("sel"); $("assignPrimary").classList.remove("sel"); };
["search", "rarityFilter", "ownedOnly"].forEach(id => $(id).addEventListener("input", renderCollection));

/* ---------- Packs and save files ---------- */
function readFile(file, asDataURL) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result); r.onerror = reject;
    if (asDataURL) r.readAsDataURL(file); else r.readAsText(file);
  });
}
$("packInput").addEventListener("change", async e => {
  const files = [...e.target.files];
  const metaFile = files.find(f => f.name === "monster.json");
  if (!metaFile) { $("packLog").textContent = "Select monster.json plus form1/2/3 images together."; return; }
  try {
    const meta = JSON.parse(await readFile(metaFile));
    for (const field of ["id","name","artist","license","rarity","stats","growth"])
      if (!meta[field]) throw new Error("monster.json missing " + field);
    if (!["CC0-1.0","CC-BY-4.0"].includes(meta.license)) throw new Error("license must be CC0-1.0 or CC-BY-4.0");
    const forms = [];
    for (const n of ["form1", "form2", "form3"]) {
      const f = files.find(f => f.name.startsWith(n + "."));
      forms.push(f ? await readFile(f, true) : null);
    }
    if (!forms[0]) throw new Error("missing form1 image");
    const entry = {
      id: "custom-" + meta.id, name: meta.name, game: "Contributor", section: "by " + meta.artist,
      tier: 0, rarity: meta.rarity, attribute: meta.attribute || "light", species: meta.species || "spirit",
      type: meta.type || "normal", abilities: (meta.abilities || ["critical"]).slice(0, 3),
      hp: meta.stats.hp, atk: meta.stats.atk, def: meta.stats.def,
      ghp: meta.growth.hp, gatk: meta.growth.atk, gdef: meta.growth.def,
      sheet: null, forms, license: meta.license, artist: meta.artist,
    };
    S.custom = (S.custom || []).filter(c => c.id !== entry.id).concat(entry);
    ROSTER = window.ROSTER.concat(S.custom); indexRoster();
    S.owned[entry.id] = { lvl: 1, xp: 0, form: 0, rebirth: 0 };
    S.hp[entry.id] = Logic.stats(entry, S.owned[entry.id]).hp;
    $("packLog").textContent = `Imported ${meta.name} by ${meta.artist} (${meta.license}). It joined your collection.`;
    save(); renderAll();
  } catch (err) {
    $("packLog").textContent = "Pack import failed: " + err.message;
  }
});
$("exportBtn").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: "application/json" }));
  a.download = "opentowers-save.json"; a.click();
};
$("importInput").addEventListener("change", async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const data = JSON.parse(await readFile(file));
    if (data.v !== 2 || !data.owned) throw new Error("not an OpenTowers v2 save");
    S = Object.assign(freshState(), data);
    ROSTER = window.ROSTER.concat(S.custom || []); indexRoster();
    save(); renderAll();
    log("Save imported.");
  } catch (err) { log("Import failed: " + err.message); }
});
$("resetBtn").onclick = () => {
  if (confirm("Reset save? This deletes local progress.")) {
    S = freshState(); ROSTER = window.ROSTER.slice(); indexRoster();
    save(); renderAll(); log("Save reset.");
  }
};

/* ---------- PWA ---------- */
let installPrompt = null;
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault(); installPrompt = e; $("installBtn").hidden = false;
});
$("installBtn").onclick = async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null; $("installBtn").hidden = true;
};
function netBadge() { $("netBadge").textContent = navigator.onLine ? "Online" : "Offline, game still works"; }
window.addEventListener("online", netBadge);
window.addEventListener("offline", netBadge);
if ("serviceWorker" in navigator && location.protocol.startsWith("http"))
  navigator.serviceWorker.register("sw.js").catch(() => {});

/* ---------- Boot ---------- */
function renderAll() { renderStatus(); renderTowers(); renderPartyArt(); renderParty(); renderCollection(); renderMix(); }
loadState().then(() => {
  netBadge(); renderAll();
  log("Welcome to OpenTowers. Stop the pendulum in the green, capture monsters, climb!");
  nextFloor();
});
