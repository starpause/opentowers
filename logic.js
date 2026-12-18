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

  const api = { RARITY, RECIPES, FORMATIONS, formForLevel, stats, enemyStats,
    pendulumQuality, damage, captureRoll, activeFormations, formationMults, evolveCost, xpForLevel };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.Logic = api;
})(typeof window !== "undefined" ? window : globalThis);
