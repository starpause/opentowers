import { test } from "node:test";
import assert from "node:assert";
import Logic from "../logic.js";

const mon = { hp: 1000, atk: 200, def: 50, ghp: 30, gatk: 10, gdef: 2, rarity: "rare" };

test("stats scale with level, form, rebirth, support", () => {
  const base = Logic.stats(mon, { lvl: 1, form: 0 });
  assert.deepEqual([base.hp, base.atk, base.def], [1000, 200, 50]);
  const grown = Logic.stats(mon, { lvl: 11, form: 1, rebirth: 1 });
  assert.ok(grown.hp > base.hp * 1.8 && grown.atk > base.atk * 1.8);
  const supported = Logic.stats(mon, { lvl: 1, form: 0 }, mon, { lvl: 1, form: 0 });
  assert.equal(supported.atk, 220);
});

test("pendulum quality bands", () => {
  assert.equal(Logic.pendulumQuality(50).label, "Perfect");
  assert.equal(Logic.pendulumQuality(60).label, "Great");
  assert.equal(Logic.pendulumQuality(80).label, "Good");
  assert.equal(Logic.pendulumQuality(95).first, false);
});

test("capture pity guarantees eventually", () => {
  assert.equal(Logic.captureRoll("unique", 19, 0.99).caught, true);
  assert.equal(Logic.captureRoll("unique", 0, 0.99).caught, false);
  assert.equal(Logic.captureRoll("common", 0, 0.1).caught, true);
});

test("formations stack", () => {
  const f = Logic.activeFormations(["Fire Elemental","Water Elemental","Earth Elemental"], ["fire","water","earth"]);
  assert.equal(f[0].name, "Elemental Force");
  const mono = Logic.formationMults(["A","B","C"], ["dark","dark","dark"]);
  assert.ok(mono.atk > 1.07);
});

test("boss enemy is tankier", () => {
  const normal = Logic.enemyStats(mon, 20, false), boss = Logic.enemyStats(mon, 20, true);
  assert.equal(boss.hp, Math.round(normal.hp * 2.2));
});

test("slider zones shrink and shift with rarity, orange never touches red", () => {
  const common = Logic.sliderFor("Thief", "common", 0, false);
  const unique = Logic.sliderFor("Bahamut", "unique", 10, true);
  assert.ok(unique.green < common.green);
  assert.ok(unique.period < common.period);
  for (const s of [common, unique]) {
    const kinds = s.zones.map(z => z.kind);
    assert.ok(kinds.includes("perfect") && kinds.includes("weak"));
    for (let i = 1; i < kinds.length; i++)
      assert.ok(!(kinds[i - 1] === "good" && kinds[i] === "miss"), "orange touches red");
    assert.equal(Logic.sliderQuality(s, s.center).kind, "perfect");
    assert.equal(Logic.sliderQuality(s, 0).first, false);
  }
});

test("slider patterns move differently and stay in range", () => {
  for (const p of Logic.PATTERNS)
    for (let i = 0; i <= 20; i++) {
      const pos = Logic.patternPosition(p.id, i / 20);
      assert.ok(pos >= -0.001 && pos <= 100.001, p.id + " out of range " + pos);
    }
  assert.notEqual(Logic.patternPosition("steady", 0.125), Logic.patternPosition("pendulum", 0.125));
});
