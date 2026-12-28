/**
 * Leadership: each unit's Ld (a crewed unit's two), the rows for a Rally list or Break Test, and the Ld the General, BSB, a vow or a Troll lends
 */
import { isUnit } from "../../utils/unit-key.js";
import { joinedCharacters, rulesOf } from "../../core/rules/characters.js";
import { hasRule } from "../../utils/rules.js";

import { findRule } from "../../data/special-rules.js";
import { getCrewedLds, getUnitLd } from "../../core/rules/leadership.js";
import { isCharacter } from "../../utils/unit-profile.js";
import { bannerChanges } from "../../core/rules/banners.js";
import { raised } from "../../core/rules/changes.js";
import { trackedOf } from "../../core/rules/tracked.js";
import { ldNow } from "../../core/rules/table-rolls.js";
import { armyLosses } from "../../core/rules/army-losses.js";

// Large Target (own rule or from the mount) extends General/BSB range to 18".
/** @param {import("../../types").Unit} unit */
function hasLargeTarget(unit) {
  return hasRule(unit, "large target");
}

/**
 * The unit's Command range now, with what it has gained this game (a Pledge
 * of Wrath's +3")
 * @param {import("../../types").Unit | null} unit
 * @param {import("../../state.js").GameState} game
 */
const commandRange = (unit, game) =>
  !unit
    ? 12
    : trackedOf(unit, game).reduce(
        (range, { count, tracks }) =>
          range + count * (tracks.commandRange ?? 0),
        hasLargeTarget(unit) ? 18 : 12,
      );

/**
 * A Leadership with what the unit's banners change
 * @param {string} ld
 * @param {Parameters<typeof bannerChanges>[0]} group
 * @param {import("../../state.js").GameState} game
 */
const ldWith = (ld, group, game) =>
  raised(ld, bannerChanges(group, game), "ld");

/**
 * The best Leadership in a unit
 * @param {import("../../types").Unit} unit
 * @param {import("../../types").Unit[]} joined - characters in it
 * @param {(u: import("../../types").Unit) => string} ldOf
 */
function bestLd(unit, joined, ldOf) {
  const crewed = getCrewedLds(unit);
  const lds = [
    ...(crewed ? [crewed.primary, crewed.alt] : [ldOf(unit)]),
    ...joined.map(ldOf),
  ]
    .map((ld) => parseInt(ld) || 0)
    .filter((ld) => ld > 0);
  return lds.length ? String(Math.max(...lds)) : "?";
}

/**
 * The General's Leadership, with the banners of the unit they're in
 * @param {import("../../types").Unit} general
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} game
 */
function generalLdOf(general, army, game) {
  const { joinedTo } = joinedCharacters(army, {}, game);
  const host =
    army.units.find((u) => joinedTo(u.id).includes(general)) ?? general;
  const ld = ldNow(general, game);
  return ld === "?"
    ? null
    : ldWith(ld, { host, joined: joinedTo(host.id) }, game);
}

/**
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} game
 * @returns {import("../types").LeadershipData}
 */
export function buildCombatLeadershipData(army, game) {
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

  const { isJoined, joinedTo } = joinedCharacters(army, {}, game);

  const entries = [];
  for (const u of army.units) {
    if (isCharacter(u) && isJoined(u.id)) continue;

    const assignedChars = joinedTo(u.id);
    const crewedLds = getCrewedLds(u);
    const ownLd = bestLd(u, assignedChars, getUnitLd);
    const nowLd = bestLd(u, assignedChars, (x) => ldNow(x, game));
    const maxLd = ldWith(nowLd, { host: u, joined: assignedChars }, game);
    const ldAlt = crewedLds && !assignedChars.length ? crewedLds.alt : null;

    entries.push({
      id: u.id,
      name: u.name,
      customName: u.customName,
      strength: u.strength,
      ld: maxLd,
      ...(maxLd !== ownLd ? { ldWas: ownLd } : {}),
      ldAlt,
      ldNum: parseInt(maxLd) || 0,
      chars: assignedChars.map((c) => c.name),
      charIds: assignedChars.map((c) => c.id),
      hasMusician: Boolean(u.hasMusician),
    });
  }

  // a row per unit (each has its own rules and losses)
  const rows = entries.sort((a, b) => b.ldNum - a.ldNum);

  const general = army.units.find((u) => u.isGeneral) ?? null;
  const bsb = army.units.find((u) => u.isBSB) ?? null;

  return {
    rows,
    general,
    generalLd: general && generalLdOf(general, army, game),
    generalRange: commandRange(general, game),
    bsb,
    bsbRange: commandRange(bsb, game),
  };
}

/**
 * A field of a unit's rules' data, from the first rule that has it
 * @param {import("../../types").Unit} unit
 * @param {keyof import("../../data/types").SpecialRule} field
 * @returns {{ rule: any, value: any } | null}
 */
function ruleField(unit, field) {
  for (const r of unit.specialRules ?? []) {
    const value =
      r[field] ?? findRule(r.id ?? r.displayName, unit.rulesVersion)?.[field];
    if (value) return { rule: r, value };
  }
  return null;
}

/**
 * Whether the General has a rule that takes Inspiring Presence from them
 * (Worst Among Equals: a Slayer Host's Daemon Slayer or Dragon Slayer)
 * @param {import("../../types").Unit} general
 */
const notInspiring = (general) =>
  (ruleField(general, "notInspiringFor")?.value ?? []).some(
    (/** @type {string} */ id) => isUnit(general, id),
  );

/**
 * @typedef {object} AidContext - what each aid needs to know
 * @property {Set<string>} down - units dead or fleeing (they lend nothing)
 * @property {Map<string, number>} ldOf - each unit's Leadership
 */

/**
 * Peasantry: units within 6" of a vow-bearer who isn't fleeing may use
 * their Ld. A vow another replaces doesn't count (the Exile's Vow replaces
 * the Knight's Vow; a Grail Vow the Knight's and Questing Vows)
 * @param {import("../../types").Army} army
 * @param {AidContext} ctx
 */
function vowAid(army, { down, ldOf }) {
  const vows = findRule("peasantry", army.rulesVersion)?.ldFromRules ?? [];
  /** @param {import("../../types").Unit} u */
  const vowOf = (u) =>
    rulesOf(u).find((r) => r.id && vows.includes(r.id)) ?? null;
  const vowed = army.units.filter((u) => vowOf(u));
  const hasPeasants = army.units.some((u) => ruleField(u, "ldFromRules"));
  const lenders = new Map(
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
  return { ids: new Set(vowed.map((u) => u.id)), lenders };
}

/**
 * Troll units may use the Ld of Ogdruz (Da Troll Calla); in a Troll Horde
 * (Oi! Dis Way!), of Shamans and Troll Hags too: the best of them
 * @param {import("../../types").Army} army
 * @param {AidContext} ctx
 */
function trollAid(army, { down, ldOf }) {
  const lenders = army.units.filter((u) => ruleField(u, "lendsLdTo"));
  const shamans = army.units
    .map((u) => ruleField(u, "ldFromUnits"))
    .find(Boolean);
  const sources = army.units.filter(
    (u) =>
      !down.has(u.id) &&
      (lenders.includes(u) ||
        shamans?.value.some((/** @type {string} */ id) => isUnit(u, id))),
  );
  if (!sources.length) return null;
  const best = sources.reduce((a, b) =>
    (ldOf.get(b.id) ?? 0) > (ldOf.get(a.id) ?? 0) ? b : a,
  );
  // a lender's own rule, or the Shamans' (one of them is why it's a source)
  const rule = ruleField(best, "lendsLdTo")?.rule ?? shamans?.rule;
  if (!rule) return null;
  return {
    id: best.id,
    chip: {
      key: "aid:troll",
      name: rule.displayName,
      kind: /** @type {const} */ ("rule"),
      text: `${findRule(rule.id ?? rule.displayName, army.rulesVersion)?.description ?? ""} (${best.name}: Leadership ${ldOf.get(best.id) ?? 0}.)`.trim(),
      table: null,
      units: [best.name],
      inline: false,
    },
  };
}

/**
 * The General's Inspiring Presence, unless they are dead or fleeing (or a
 * Slayer Host's Slayer General: Worst Among Equals)
 * @param {import("../types").LeadershipData} lead
 * @param {AidContext} ctx
 */
function generalAid({ general, generalLd, generalRange }, { down }) {
  if (!general || down.has(general.id) || notInspiring(general)) return null;
  const ld = parseInt(generalLd ?? "") || null;
  return {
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
  };
}

/**
 * The Battle Standard's Hold Your Ground (or a rule that replaces it: a
 * Wight Banner), unless its bearer is dead or fleeing
 * @param {import("../types").LeadershipData} lead
 * @param {AidContext} ctx
 */
function bsbAid({ bsb, bsbRange }, { down }) {
  if (!bsb || down.has(bsb.id)) return null;
  const replaced = ruleField(bsb, "replacesHoldYourGround")?.rule;
  return {
    id: bsb.id,
    name: bsb.name,
    range: bsbRange,
    chip: {
      key: "aid:hold-your-ground",
      name: replaced ? replaced.displayName : "Hold Your Ground",
      kind: /** @type {const} */ ("rule"),
      text: replaced
        ? `${findRule(replaced.id ?? replaced.displayName, bsb.rulesVersion)?.description ?? ""} (${bsb.name}, within ${bsbRange}".)`
        : `Unless the Battle Standard Bearer (${bsb.name}) is fleeing, friendly units within ${bsbRange}" of them may re-roll the 2D6 for a Break test (the second roll stands), and re-roll any failed Panic or Rally test.`,
      table: null,
      units: [bsb.name],
      inline: false,
    },
  };
}

/**
 * Whose Leadership units may use besides their own, from the rules' data:
 * the General's (Inspiring Presence) and the Battle Standard's re-roll,
 * which some units can't use (Levies); a Troll Hag's or Shaman's for Troll
 * units; a vow-bearer's for peasants. Nothing from a model that's dead or
 * fleeing.
 * @param {import("../../types").Army} army
 * @param {import("../types").LeadershipData | undefined} built - already
 *   built, else built here
 * @param {import("../../state.js").GameState} game
 * @returns {import("../types").LeadershipAids}
 */
export function buildLeadershipAids(army, built, game) {
  const lead = built ?? buildCombatLeadershipData(army, game);
  /** @type {AidContext} */
  const ctx = {
    down: new Set(
      armyLosses(army, game)
        .rows.filter(({ c }) => c.destroyed || c.fleeing)
        .map(({ unit }) => unit.id),
    ),
    ldOf: new Map(lead.rows.map((r) => [r.id, parseInt(r.ld) || 0])),
  };
  return {
    vow: vowAid(army, ctx),
    troll: trollAid(army, ctx),
    general: generalAid(lead, ctx),
    bsb: bsbAid(lead, ctx),
  };
}
