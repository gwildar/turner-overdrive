/**
 * Leadership: each unit's Ld (a crewed unit's two), the rows for a Rally list or Break Test, and the Ld the General, BSB, a vow or a Troll lends
 */
import {
  isCharacter,
  joinedCharacters,
  rulesOf,
} from "../../core/rules/characters.js";
import { hasRule } from "../../utils/rules.js";

import { armyLosses } from "../../core/rules/casualties.js";
import { findRule } from "../../data/special-rules.js";
import { getCrewedLds, getUnitLd, ownRows } from "./combat-data.js";

// Large Target (own rule or from the mount) extends General/BSB range to 18".
/** @param {import("../../types").Unit} unit */
function hasLargeTarget(unit) {
  return hasRule(unit, "large target");
}

/**
 * @param {import("../../types").Army} army
 * @returns {import("../../types").LeadershipData}
 */
export function buildCombatLeadershipData(army) {
  if (army.units.length === 0) {
    return {
      rows: [],
      general: null,
      generalLd: null,
      generalRange: 12,
      bsb: null,
      bsbRange: 12,
    };
  }

  const { isJoined, joinedTo } = joinedCharacters(army);

  const entries = [];
  for (const u of army.units) {
    if (isCharacter(u) && isJoined(u.id)) continue;

    const assignedChars = joinedTo(u.id);
    const crewedLds = getCrewedLds(u);
    const allLds = [
      ...(crewedLds
        ? [parseInt(crewedLds.primary), parseInt(crewedLds.alt)]
        : [parseInt(getUnitLd(u)) || 0]),
      ...assignedChars.map((x) => parseInt(getUnitLd(x)) || 0),
    ].filter((x) => x > 0);
    const maxLd = allLds.length > 0 ? String(Math.max(...allLds)) : "?";
    const ldAlt = crewedLds && !assignedChars.length ? crewedLds.alt : null;

    entries.push({
      id: u.id,
      name: u.name,
      customName: u.customName,
      strength: u.strength,
      ld: maxLd,
      ldAlt,
      ldNum: parseInt(maxLd) || 0,
      chars: assignedChars.map((c) => c.name),
      charIds: assignedChars.map((c) => c.id),
      hasMusician: Boolean(u.hasMusician),
    });
  }

  // a row per unit (each has its own rules and losses)
  const rows = ownRows(entries).sort((a, b) => b.ldNum - a.ldNum);

  const general = army.units.find((u) => u.isGeneral) ?? null;
  const bsb = army.units.find((u) => u.isBSB) ?? null;

  const ld = general ? getUnitLd(general) : "?";
  return {
    rows,
    general,
    generalLd: ld === "?" ? null : ld,
    generalRange: general && hasLargeTarget(general) ? 18 : 12,
    bsb,
    bsbRange: bsb && hasLargeTarget(bsb) ? 18 : 12,
  };
}

/**
 * A field of a unit's rules' data, from the first rule that has it
 * @param {import("../../types").Unit} unit
 * @param {keyof import("../../types").SpecialRule} field
 * @returns {{ rule: any, value: any } | null}
 */
function ruleField(unit, field) {
  for (const r of unit.specialRules ?? []) {
    const value = r[field] ?? findRule(r.id ?? r.displayName)?.[field];
    if (value) return { rule: r, value };
  }
  return null;
}

/**
 * Worst Among Equals: a Slayer Host's Daemon Slayer or Dragon Slayer
 * General doesn't have Inspiring Presence
 * @param {import("../../types").Army} army
 * @param {import("../../types").Unit} general
 */
const worstAmongEquals = (army, general) =>
  army.composition === "slayer-host" &&
  /^(daemon|dragon)-slayer\b/.test(general.id);

/**
 * Whose Leadership units may use besides their own, from the rules' data:
 * the General's (Inspiring Presence) and the Battle Standard's re-roll,
 * which some units can't use (Levies); a Troll Hag's or Shaman's for Troll
 * units; a vow-bearer's for peasants. Nothing from a model that's dead or
 * fleeing.
 * @param {import("../../types").Army} army
 * @param {import("../../types").LeadershipData} [lead] - already built
 * @returns {import("../../types").LeadershipAids}
 */
export function buildLeadershipAids(
  army,
  lead = buildCombatLeadershipData(army),
) {
  const { general, generalLd, generalRange, bsb, bsbRange, rows } = lead;
  const down = new Set(
    armyLosses(army)
      .rows.filter(({ c }) => c.destroyed || c.fleeing)
      .map(({ unit }) => unit.id),
  );
  const ldOf = new Map(rows.map((r) => [r.id, parseInt(r.ld) || 0]));
  /** @param {import("../../types").Unit[]} units */
  const bestLd = (units) =>
    units.reduce((a, b) =>
      (ldOf.get(b.id) ?? 0) > (ldOf.get(a.id) ?? 0) ? b : a,
    );
  const ld = parseInt(generalLd ?? "") || null;

  // Peasantry: units within 6" of a vow-bearer who isn't fleeing may use
  // their Ld
  const peasantry = findRule("peasantry");
  const vows = peasantry?.ldFromRules ?? [];
  // a vow another replaces doesn't count (the Exile's Vow replaces the
  // Knight's Vow; a Grail Vow the Knight's and Questing Vows)
  /** @param {import("../../types").Unit} u */
  const vowOf = (u) =>
    rulesOf(u).find((r) => r.id && vows.includes(r.id)) ?? null;
  const vowed = army.units.filter((u) => vowOf(u));
  const hasPeasants = army.units.some((u) => ruleField(u, "ldFromRules"));
  const vowLenders = new Map(
    (hasPeasants ? vowed : [])
      .filter((u) => !down.has(u.id))
      .flatMap((u) => {
        const vow = vowOf(u);
        if (!vow) return [];
        const vowLd = ldOf.get(u.id) || null;
        return [
          [
            u.id,
            {
              key: `aid:vow:${u.id}`,
              name: vow.displayName,
              kind: /** @type {const} */ ("rule"),
              text: `Unless ${u.name} is fleeing, friendly units with the Peasantry special rule within 6" of them may use their Leadership${vowLd ? ` (${vowLd})` : ""} instead of their own. ${vow.description ?? ""}`.trim(),
              table: null,
              units: [u.name],
              inline: false,
            },
          ],
        ];
      }),
  );

  // Troll units may use the Ld of Ogdruz (Da Troll Calla); in a Troll
  // Horde (Oi! Dis Way!), of Shamans and Troll Hags too
  const lenders = army.units.flatMap((u) => {
    const lends = ruleField(u, "lendsLdTo");
    return lends ? [{ unit: u, keyword: lends.value }] : [];
  });
  const shamans = army.units
    .map((u) => ruleField(u, "ldFromUnits"))
    .find(Boolean);
  const sources = army.units.filter(
    (u) =>
      !down.has(u.id) &&
      (lenders.some((l) => l.unit === u) ||
        shamans?.value.includes(u.id.split(".")[0])),
  );
  const trollBest = sources.length ? bestLd(sources) : null;
  // a lender's own rule, or the Shamans' (one of them is why trollBest is
  // a source)
  const trollRule = trollBest
    ? (ruleField(trollBest, "lendsLdTo")?.rule ?? shamans?.rule)
    : null;
  const trollLd = trollBest ? (ldOf.get(trollBest.id) ?? 0) : 0;

  const replaced = bsb ? ruleField(bsb, "replacesHoldYourGround")?.rule : null;

  return {
    vow: { ids: new Set(vowed.map((u) => u.id)), lenders: vowLenders },
    troll:
      trollBest && trollRule
        ? {
            id: trollBest.id,
            chip: {
              key: "aid:troll",
              name: trollRule.displayName,
              kind: /** @type {const} */ ("rule"),
              text: `${findRule(trollRule.id ?? trollRule.displayName)?.description ?? ""} (${trollBest.name}: Leadership ${trollLd}.)`.trim(),
              table: null,
              units: [trollBest.name],
              inline: false,
            },
          }
        : null,
    general:
      general && !down.has(general.id) && !worstAmongEquals(army, general)
        ? {
            id: general.id,
            name: general.name,
            ld,
            range: generalRange,
            chip: {
              key: "aid:inspiring-presence",
              name: "Inspiring Presence",
              kind: /** @type {const} */ ("rule"),
              text: `Unless the General (${general.name}) is fleeing, friendly units within ${generalRange}" of them may use their Leadership${ld ? ` (${ld})` : ""} instead of their own (so rally your General first!).`,
              table: null,
              units: [general.name],
              inline: false,
            },
          }
        : null,
    bsb:
      bsb && !down.has(bsb.id)
        ? {
            id: bsb.id,
            name: bsb.name,
            range: bsbRange,
            chip: {
              key: "aid:hold-your-ground",
              // a rule that replaces Hold Your Ground (a Wight Banner)
              name: replaced ? replaced.displayName : "Hold Your Ground",
              kind: /** @type {const} */ ("rule"),
              text: replaced
                ? `${findRule(replaced.id ?? replaced.displayName)?.description ?? ""} (${bsb.name}, within ${bsbRange}".)`
                : `Unless the Battle Standard Bearer (${bsb.name}) is fleeing, friendly units within ${bsbRange}" of them may re-roll the 2D6 for a Break test (the second roll stands), and re-roll any failed Panic or Rally test.`,
              table: null,
              units: [bsb.name],
              inline: false,
            },
          }
        : null,
  };
}
