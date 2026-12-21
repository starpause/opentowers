/* OpenTowers pure game logic. Works in browser (window.Logic) and Node (module.exports). */
(function (root) {
  "use strict";
  const RARITY = {
    common:   { capture: 0.60, pity: 3,  maxLevel: [20, 35, 50] },
    uncommon: { capture: 0.45, pity: 5,  maxLevel: [30, 50, 70] },
    rare:     { capture: 0.30, pity: 8, maxLevel: [50, 75, 100] },
    legend:   { capture: 0.18, pity: 12, maxLevel: [50, 75, 100] },
    unique:   { capture: 0.10, pity: 20, maxLevel: [50, 75, 100] },
  };
  const RECIPES = [
    ["Catos","Cat Woman","Dwarf Soldier"],["Death Watcher","Zombie","Vampire Spawn"],
    ["Dragonewt","Thief","Fire Drake"],["Ghouleh","Ghoul","Fire Giant"],
    ["Mermaid Warrior","Mermaid","Ninja"],["Moon Rabbit","Light Elemental","Sword Angel"],
    ["Alseid","Wood-Elf Druid","Hill Giant"],["Chimera","Griffon","Black Dragon"],
    ["Gremlin","Automaton","Red Cap"],["Huldra","Werefox","Agathion"],
    ["Pirate","Ninja","Satyrus"],["Unseelie Court","Hill Giant","Ninja"],
    ["Alchemic Jelly","Cavian","Wood-Elf Ranger"],
  ];
  const FORMATIONS = [
    { name: "Elemental Force", members: ["Fire Elemental","Water Elemental","Earth Elemental"], atk: 1.15, hp: 1.0, note: "+15% ATK" },
    { name: "League of Darkness", members: ["Shadow Elemental","Black Dragon"], atk: 1.10, hp: 1.05, note: "+10% ATK, +5% HP" },
    { name: "League of Magic", members: ["Fire Elemental","Dark-Elf Mage"], atk: 1.0, hp: 1.10, note: "+10% HP" },
  ];

  function formForLevel(level, rarity) {
    const caps = (RARITY[rarity] || RARITY.common).maxLevel;
    if (level > caps[1]) return 2;
    if (level > caps[0]) return 1;
    return 0;
  }
  // owned: {lvl, form, rebirth}; support: optional roster entry + its owned record
  function stats(mon, owned, support, supportOwned) {
    const lvl = owned.lvl || 1, form = owned.form || 0, rebirth = owned.rebirth || 0;
    const formMult = 1 + form * 0.45, rebirthMult = 1 + rebirth * 0.2;
    let hp = (mon.hp + mon.ghp * (lvl - 1)) * formMult * rebirthMult;
    let atk = (mon.atk + mon.gatk * (lvl - 1)) * formMult * rebirthMult;
    let def = (mon.def + mon.gdef * (lvl - 1)) * (1 + form * 0.3) * rebirthMult;
    if (support) {
      const s = stats(support, supportOwned || { lvl: 1, form: 0 });
      hp += s.hp * 0.10; atk += s.atk * 0.10; def += s.def * 0.10;
    }
    return { hp: Math.round(hp), atk: Math.round(atk), def: Math.round(def), lvl, form };
  }
  function enemyStats(mon, level, boss) {
    const st = stats(mon, { lvl: level, form: formForLevel(level, mon.rarity) });
    if (boss) { st.hp = Math.round(st.hp * 2.2); st.atk = Math.round(st.atk * 1.3); }
    return st;
  }
  function pendulumQuality(position) { // position 0..100, sweet spot 50
    const q = Math.abs(position - 50);
    if (q < 8) return { mult: 1.6, first: true, label: "Perfect" };
    if (q < 20) return { mult: 1.25, first: true, label: "Great" };
    if (q < 35) return { mult: 1.0, first: true, label: "Good" };
    return { mult: 0.55, first: false, label: "Miss" };
  }

  /* ----- Timing slider: per-monster zones and movement patterns -----
     Like the original, the speed and placement of the critical zone vary
     from monster to monster. Crazier monsters get a smaller green zone,
     a sweet spot away from center, grey dead gaps between orange and red,
     and stranger cursor movement to learn by pattern recognition. */
  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }
  const RARITY_RANK = { common: 0, uncommon: 1, rare: 2, legend: 3, unique: 4 };
  const PATTERNS = [
    { id: "pendulum", label: "Pendulum", icon: "🕰️" },
    { id: "steady", label: "Steady", icon: "➡️" },
    { id: "surge", label: "Surge", icon: "🌊" },
    { id: "wave", label: "Double Wave", icon: "〰️" },
    { id: "stutter", label: "Stutter", icon: "⚡" },
    { id: "heartbeat", label: "Heartbeat", icon: "💓" },
  ];
  function sliderFor(seed, rarity, towerIndex, boss) {
    const h = hashStr(String(seed));
    const rank = RARITY_RANK[rarity] ?? 0;
    const center = 30 + (h % 41);                       // sweet spot 30..70, rarely dead center
    let green = [17, 14, 11, 8, 6][rank];               // crazier monster, smaller green
    if (boss) green = Math.max(4, Math.round(green * 0.8));
    const yellow = 10 - rank;                            // flanks shrink too
    const orange = 9;
    const grey = 4 + rank * 2;                           // dead gap: orange never touches red
    const zones = [];
    const seg = (from, to, kind) => { if (to > from) zones.push({ from: Math.max(0, from), to: Math.min(100, to), kind }); };
    seg(0, center - green / 2 - yellow - orange - grey, "miss");
    seg(center - green / 2 - yellow - orange - grey, center - green / 2 - yellow - orange, "weak");
    seg(center - green / 2 - yellow - orange, center - green / 2 - yellow, "good");
    seg(center - green / 2 - yellow, center - green / 2, "great");
    seg(center - green / 2, center + green / 2, "perfect");
    seg(center + green / 2, center + green / 2 + yellow, "great");
    seg(center + green / 2 + yellow, center + green / 2 + yellow + orange, "good");
    seg(center + green / 2 + yellow + orange, center + green / 2 + yellow + orange + grey, "weak");
    seg(center + green / 2 + yellow + orange + grey, 100, "miss");
    // Pattern pool widens with rarity: commons swing simple, uniques get weird.
    const pool = PATTERNS.slice(0, Math.min(PATTERNS.length, 2 + rank + (boss ? 1 : 0)));
    const pattern = pool[(h >> 5) % pool.length];
    const period = Math.max(1500, 3000 - rank * 280 - (towerIndex || 0) * 35 - (boss ? 250 : 0));
    return { center, green, zones, pattern, period, rank };
  }
  function patternPosition(patternId, phase) { // phase 0..1 over one full cycle, returns 0..100
    const t = phase % 1;
    const tri = t < 0.5 ? t * 2 : 2 - t * 2;            // 0..1..0
    switch (patternId) {
      case "steady": return tri * 100;
      case "surge": return (tri < 0.5 ? 2 * tri * tri : 1 - Math.pow(-2 * tri + 2, 2) / 2) * 100;
      case "wave": return 50 + 50 * Math.sin(t * Math.PI * 4 - Math.PI / 2) * (0.55 + 0.45 * Math.sin(t * Math.PI * 2));
      case "stutter": {
        const base = 50 + 50 * Math.sin(t * Math.PI * 2 - Math.PI / 2);
        return Math.round(base / 9) * 9;                 // jumps in steps, pauses between
      }
      case "heartbeat": {
        const s = Math.sin(t * Math.PI * 2 - Math.PI / 2);
        return 50 + 50 * Math.sign(s) * Math.pow(Math.abs(s), 0.45); // lingers at the edges, darts through center
      }
      case "pendulum":
      default: return 50 + 50 * Math.sin(t * Math.PI * 2 - Math.PI / 2);
    }
  }
  const ZONE_QUALITY = {
    perfect: { mult: 1.7, first: true, label: "PERFECT" },
    great:   { mult: 1.3, first: true, label: "Great" },
    good:    { mult: 1.0, first: true, label: "Good" },
    weak:    { mult: 0.65, first: false, label: "Weak" },
    miss:    { mult: 0.4, first: false, label: "MISS" },
  };
  function sliderQuality(slider, position) {
    const zone = slider.zones.find(z => position >= z.from && position <= z.to) || { kind: "miss" };
    return { ...ZONE_QUALITY[zone.kind], kind: zone.kind };
  }
  function damage(atk, def, mult, rand) {
    const r = rand === undefined ? Math.random() : rand;
    return Math.max(1, Math.round((atk - def * 0.6) * mult * (0.9 + r * 0.2)));
  }
  function captureRoll(rarity, pityCount, rand) {
    const cfg = RARITY[rarity] || RARITY.common;
    if (pityCount + 1 >= cfg.pity) return { caught: true, guaranteed: true, chance: 1 };
    const r = rand === undefined ? Math.random() : rand;
    return { caught: r < cfg.capture, guaranteed: false, chance: cfg.capture };
  }
  function activeFormations(partyNames, partyAttrs) {
    const out = FORMATIONS.filter(f => f.members.every(m => partyNames.includes(m)));
    if (partyAttrs.length === 3 && new Set(partyAttrs).size === 1)
      out.push({ name: "Mono-" + partyAttrs[0], atk: 1.08, hp: 1.08, note: "+8% ATK/HP" });
    return out;
  }
  function formationMults(partyNames, partyAttrs) {
    return activeFormations(partyNames, partyAttrs)
      .reduce((a, f) => ({ atk: a.atk * f.atk, hp: a.hp * f.hp }), { atk: 1, hp: 1 });
  }
  function evolveCost(form) { // form 0->1, 1->2
    return form === 0 ? { coins: 200, stones: 3, minLevel: 10 } : { coins: 800, stones: 10, minLevel: 25 };
  }
  function xpForLevel(level) { return level * 40; }

  const api = { RARITY, RECIPES, FORMATIONS, PATTERNS, formForLevel, stats, enemyStats,
    pendulumQuality, sliderFor, patternPosition, sliderQuality, damage, captureRoll, activeFormations, formationMults, evolveCost, xpForLevel };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.Logic = api;
})(typeof window !== "undefined" ? window : globalThis);
