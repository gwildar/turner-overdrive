/**
 * Everything Battle Builder's catalog can put in a list is known to the
 * app: each special rule a unit can have (from the unit, its options or a
 * composition), each magic item, rune or trait, and each unit's profile;
 * and an army of every unit draws on every step without errors.
 *
 * Gaps known today are listed in data-completeness-baseline.json: the test
 * fails on a new gap, or on a gap that's been filled but is still listed.
 * After filling gaps (or refreshing the catalog), rewrite the baseline:
 *   UPDATE_BASELINE=1 npx vitest run src/test/data-completeness.test.js
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import process from "node:process";
import path from "node:path";
import catalog from "../data/battle-builder-catalog.json";
import { battleBuilderToOwb } from "../parsers/from-battle-builder.js";
import { isNotARule } from "../parsers/army-from-list.js";
import { parseArmyList } from "../army.js";
import { findRule } from "../data/special-rules.js";
import { findMagicItem } from "../data/magic-items.js";
import { renderGameScreen } from "../screens/game.js";
import { renderOpponentTurnScreen } from "../screens/opponent-turn.js";
import {
  savePhaseIndex,
  saveCharacterAssignments,
  saveIsOpponentTurn,
  saveRound,
} from "../state.js";
import { getAllSubPhases, PHASES } from "../phases.js";
import { startGame } from "./helpers.js";

const BASELINE = path.join(
  path.dirname(new URL(import.meta.url).pathname),
  "data-completeness-baseline.json",
);

/** A rule's name without its parameter, footnote mark or quotes */
const base = (n) =>
  String(n)
    .replace(/\s*\(.*\)\s*$/, "")
    .replace(/^\*+|\*+$/g, "")
    .replace(/^[“"]+|[”"]+$/g, "")
    .trim();
const faction = (id) => id.split("/")[1];

/** Rules a unit can have that the app doesn't know: "faction: Rule" */
function missingRules() {
  const gaps = new Set();
  const check = (f, name) => {
    const b = base(name);
    if (b && !isNotARule(b) && !findRule(b)) gaps.add(`rule ${f}: ${b}`);
  };
  const fromUnit = (f, u) => {
    for (const r of u?.r || []) check(f, r);
    for (const g of Object.values(u?.g || {}))
      for (const o of Object.values(g?.o || {}))
        for (const r of o.r || []) check(f, r);
  };
  for (const [id, u] of Object.entries(catalog.units)) fromUnit(faction(id), u);
  for (const t of Object.values(catalog.forceTemplates || {}))
    for (const [uid, ov] of Object.entries(t.u || {}))
      fromUnit(faction(uid), ov);
  return gaps;
}

/** Magic items, runes and traits the app doesn't know: "kind: Name" */
function missingItems() {
  const gaps = new Set();
  for (const t of Object.values(catalog.traits)) {
    const n = t.n.replace(/\*+$/, "").trim();
    if (!findMagicItem(n) && !findRule(base(n)))
      gaps.add(`item ${t.k ?? "?"}: ${n}`);
  }
  return gaps;
}

/**
 * An army of every unit of a faction, as Battle Builder would export it,
 * in a composition (its Grand Army unless given)
 */
function everyUnit(f, template = `tow/${f}/grand-army`) {
  const ids = Object.keys(catalog.units).filter((id) => faction(id) === f);
  return {
    name: `Every ${f} unit`,
    factionId: `tow/${f}`,
    forceTemplateId: template,
    pointsLimit: 99999,
    units: ids.map((id, i) => ({
      id: `u${i}`,
      unitEntryId: id,
      quantity: catalog.units[id].pm ? 10 : 1,
      selectedOptions: [],
      traitIds: [],
    })),
  };
}
const FACTIONS = [...new Set(Object.keys(catalog.units).map(faction))].sort();

describe("data completeness against Battle Builder's catalog", () => {
  const gaps = new Set([...missingRules(), ...missingItems()]);
  const armies = Object.fromEntries(
    FACTIONS.map((f) => [
      f,
      parseArmyList(battleBuilderToOwb(everyUnit(f), catalog)),
    ]),
  );
  // a unit has a profile if it has one in any of its army's compositions
  // (Renegade-only units aren't in the Grand Army)
  const withProfile = new Set();
  const without = new Set();
  for (const f of FACTIONS) {
    const templates = [
      `tow/${f}/grand-army`,
      ...Object.keys(catalog.forceTemplates || {}).filter(
        (t) => t.startsWith(`tow/${f}/`) && /renegade/.test(t),
      ),
    ];
    const ids = Object.keys(catalog.units).filter((id) => faction(id) === f);
    for (const t of templates)
      for (const u of parseArmyList(
        battleBuilderToOwb(everyUnit(f, t), catalog),
      ).units) {
        // by Battle Builder's name for it ("….bb3" is the 4th unit)
        const n = Number(u.id.split(".bb")[1]);
        const name = catalog.units[ids[n]]?.n ?? u.name;
        (u.stats?.length ? withProfile : without).add(`profile ${f}: ${name}`);
      }
  }
  const noProfile = new Set([...without].filter((p) => !withProfile.has(p)));
  const found = [...gaps, ...noProfile].sort();

  it("has no new gaps, and the baseline lists no filled ones", () => {
    if (process.env.UPDATE_BASELINE) {
      fs.writeFileSync(BASELINE, JSON.stringify(found, null, 2) + "\n");
      return;
    }
    const baseline = new Set(JSON.parse(fs.readFileSync(BASELINE, "utf8")));
    expect(
      found.filter((g) => !baseline.has(g)),
      "new gaps (fill them, or update the baseline)",
    ).toEqual([]);
    expect(
      [...baseline].filter((g) => !found.includes(g)),
      "filled gaps still in the baseline (update it)",
    ).toEqual([]);
  });

  it.each(FACTIONS)(
    "%s: an army of every unit draws on every step of both turns",
    (f) => {
      const army = armies[f];
      localStorage.clear();
      saveCharacterAssignments({});
      startGame(army);
      saveRound(2);
      const errors = [];
      for (const [i, { subPhase }] of getAllSubPhases().entries()) {
        savePhaseIndex(i);
        try {
          renderGameScreen(army);
        } catch (e) {
          errors.push(`${subPhase.id}: ${e.message}`);
        }
      }
      saveIsOpponentTurn(true);
      PHASES.forEach((phase, i) => {
        savePhaseIndex(i);
        try {
          renderOpponentTurnScreen(army);
        } catch (e) {
          errors.push(`opponent ${phase.id}: ${e.message}`);
        }
      });
      expect(errors).toEqual([]);
    },
  );
});
