/**
 * One side of a fight, from an army's combat cards: the unit, its champions
 * and the characters with it, as the player sets them up
 */
import { buildCombatEntries } from "../../combat/rules/combat-data.js";
import { hasRuleWith } from "../../core/rules/characters.js";
import { rankRules } from "../../core/rules/ranks.js";
import { getUnitLd } from "../../core/rules/leadership.js";
import { improvesArmour } from "../../parsers/defences.js";
import { troopTypeEntry } from "../../data/troop-types.js";
import {
  isCharacter,
  mainProfile,
  troopTypeOf,
} from "../../utils/unit-profile.js";
import { effectsOf, itemEffects, rulesWritten } from "./effects.js";
import { isDiceExpr } from "./dice.js";
import { ownGame } from "./own-game.js";
import { inCombatOrder, placesOf, rankBonusesOf, squareOf } from "./ranked.js";
import { readSave, readWard } from "./saves.js";
import {
  labelOf,
  numberOf,
  strikesOf,
  weaponsOf,
  withKinds,
} from "./strikes.js";

/** @typedef {import("../../types").Unit} Unit */
/** @typedef {import("../../types").Army} Army */
/** @typedef {import("../../combat/types").CombatCard} CombatCard */
/** @typedef {import("../types").Squad} Squad */
/** @typedef {import("../types").Choice} Choice */
/** @typedef {import("../types").Situation} Situation */
/** @typedef {import("../types").NotCounted} NotCounted */
/** @typedef {import("./effects.js").Active} Active */

/** A unit on a card, and what its rules do now
 * @typedef {{ card: CombatCard, unit: Unit, active: Active[], notCounted: NotCounted[] }} Fielded */

/** A model's troop type: its mount's, when it rides one @param {Unit} u */
const modelType = (u) => u.mount?.troopType ?? troopTypeOf(u);

/**
 * The cards for a unit and its characters, each character's with what its
 * unit gives it (a banner's AP, an amulet's poison)
 * @param {Army} army
 * @param {Choice} choice
 */
function cardsOf(army, { unitId, charIds, mode, width }) {
  const units = army.units.filter((u) => [unitId, ...charIds].includes(u.id));
  const unit = units.find((u) => u.id === unitId);
  if (!unit) throw new Error(`No unit ${unitId}`);
  const only = { ...army, units };
  const formationModes = mode ? { [unitId]: mode } : {};
  const { perRank } = rankRules(unit, ownGame({ formationModes })) ?? {};
  // a big unit starts wide enough not to be a Marching Column
  const fit = squareOf((unit.strength ?? 1) + charIds.length);
  const wide = width ?? (perRank && fit > perRank ? fit : null);
  const together = ownGame({
    formations: wide ? { [unitId]: wide } : {},
    formationModes,
    characterAssignments: Object.fromEntries(charIds.map((c) => [c, unitId])),
  });
  const [host] = buildCombatEntries(only, together);
  const alone = buildCombatEntries(only, ownGame({}));
  const chars = charIds.flatMap((id) => {
    const card = alone.find((c) => c.unitId === id);
    const joined = host.assignedCharProfiles.find((c) => c.id === id);
    const char = units.find((u) => u.id === id);
    if (!card || !joined || !char) return [];
    const { apMod, tags: riderTags, crewTags } = joined;
    return [{ unit: char, card: { ...card, apMod, riderTags, crewTags } }];
  });
  return { host: { unit, card: host }, chars };
}

/** The names a rule's brackets may give @param {CombatCard} card */
const namesOn = (card) =>
  [card.unitName, card.mount, ...card.fighters.map((f) => f.name)].flatMap(
    (n) => (n ? [labelOf(n)] : []),
  );

/**
 * What a unit's own rules and items do
 * @param {{ unit: Unit, card: CombatCard }} on
 * @param {Situation} now
 * @returns {Fielded}
 */
function fielded({ unit, card }, now) {
  const rules = effectsOf(rulesWritten(unit), now, namesOn(card));
  const items = itemEffects(unit, now, "others");
  const { known } = readWard(card.ward);
  return {
    unit,
    card,
    active: [...rules.active, ...items.active],
    notCounted: [
      ...rules.notCounted,
      ...items.notCounted,
      ...(card.combatResult?.extras ?? [])
        .filter((text) => !text.startsWith("Massed Infantry"))
        .map((text) => ({ name: text.split(":")[0], ruleId: null })),
      ...(known ? [] : [{ name: `Ward save ${card.ward}`, ruleId: null }]),
      ...card.detachments.map((d) => ({ name: d.name, ruleId: null })),
    ],
  };
}

/**
 * Impact Hits or Stomp Attacks: only an effect that names them, or that
 * makes attacks magical, is theirs
 * @param {Fielded} on
 * @param {"impact" | "stomp"} which
 * @param {Situation} now
 * @returns {import("../types").Hits | null}
 */
function hitsOf({ card, active }, which, now) {
  const [text, s, typeAp] =
    which === "impact"
      ? [card.impactHits, card.impactS, card.troopHits?.impactAp]
      : [card.stomp, card.stompS, card.troopHits?.stompAp];
  const hits = text?.split(",")[0];
  if (!hits || !isDiceExpr(hits)) return null;
  // a behemoth's Stomps have no AP against other monsters
  const useless =
    which === "stomp" &&
    troopTypeEntry(modelType(now.enemy))?.group === "monster";
  const own = active.filter((a) => a.effect.on === which);
  const magical = active.some((a) => !a.effect.with && a.effect.magical);
  const typed = useless ? 0 : Math.abs(numberOf(typeAp));
  return own.reduce(withKinds, {
    hits,
    s: numberOf(s),
    // an AP a rule gives is the hits', in place of its troop type's
    ap: own.reduce((ap, a) => Math.max(ap, a.effect.ap ?? 0), typed),
    ...(magical ? { magical: /** @type {const} */ (true) } : {}),
  });
}

/** Whether a shield is part of a unit's armour value @param {Unit} unit */
function usesShield(unit) {
  if (unit.armourSaveFromMount) return false;
  const items = unit.magicItems ?? [];
  if (items.some((i) => i.armourFixed)) return false;
  const kit = [...(unit.kit ?? []), ...(mainProfile(unit)?.equipment ?? [])];
  return (
    kit.some((k) => /shield/i.test(k)) ||
    items.some((i) => improvesArmour(i) && i.effect?.startsWith("Shield."))
  );
}

/**
 * The combat result a unit brings: its standard, the Battle Standard, its
 * banners and a Lance
 * @param {Fielded} on
 */
const bonusOf = ({ unit, card }) =>
  (unit.isBSB || unit.hasStandard ? 1 : 0) +
  (card.formation?.lanceBonus ?? 0) +
  (unit.magicItems ?? []).reduce((n, i) => n + (i.combatResBonus ?? 0), 0);

/**
 * What enemies roll To Hit against: its rider's Weapon Skill, or a
 * chariot's crew's
 * @param {CombatCard} card
 */
const targetWs = ({ fighters }) =>
  numberOf(fighters.find((f) => f.role === "rider")?.ws) ||
  Math.max(0, ...fighters.map((f) => (f.role === "crew" ? numberOf(f.ws) : 0)));

/** What its own rules add to that @param {Active[]} active */
const moreWs = (active) =>
  active.reduce(
    (n, { effect, by }) =>
      n + (by === "mount" || effect.on || effect.with ? 0 : (effect.ws ?? 0)),
    0,
  );

/**
 * Its armour value: a shield is no use with a weapon for two hands, and
 * better with one it may Parry with, to 3+
 * @param {number} as
 * @param {{ unit: Unit, active: Active[], twoHands: boolean, parries: boolean }} by
 */
function armourWith(as, { unit, active, twoHands, parries }) {
  if (!usesShield(unit)) return as;
  if (twoHands) return Math.min(7, as + 1);
  const may =
    troopTypeEntry(modelType(unit))?.parry ||
    active.some((a) => a.effect.parries);
  return parries && may ? Math.min(as, Math.max(3, as - 1)) : as;
}

/**
 * Models alike, with what they all have from their card
 * @param {Fielded} on
 * @param {import("../../types").Fighter[]} fighters - who strikes, on each
 * @param {{ now: Situation, weapon: string | null }} by
 * @returns {{ squad: Omit<Squad, "name" | "kind" | "models" | "front" | "contact" | "bonus">, twoHands: boolean, magic: string | null, notCounted: NotCounted[] }}
 */
function modelsOf(on, fighters, { now, weapon }) {
  const { card, unit, active } = on;
  const type = modelType(unit);
  const by = { active, now, weapon, troopType: type };
  const made = fighters.map((f) => strikesOf(card, f, by));
  const twoHands = made.some((m) => m.twoHands);
  const parries = made.some((m) => m.parries);
  const ws = targetWs(card);
  return {
    squad: {
      t: numberOf(card.t),
      w: numberOf(card.w) || 1,
      ws: ws && Math.min(10, ws + moreWs(active)),
      ld: numberOf(card.ld),
      as: armourWith(readSave(card.as), { unit, active, twoHands, parries }),
      ward: readWard(card.ward).ward,
      regen: card.regen ? readSave(card.regen) : null,
      ...(active.some((a) => a.effect.flammable) ? { flammable: true } : {}),
      troopTypes: type ? [type] : [],
      unitStrength: (unit.unitStrength ?? 0) / (unit.strength || 1),
      strikes: made.flatMap((m) => m.strikes),
      impact: hitsOf(on, "impact", now),
      stomp: hitsOf(on, "stomp", now),
    },
    twoHands,
    magic: made.find((m) => m.magic)?.magic ?? null,
    notCounted: made.flatMap((m) => m.notCounted),
  };
}

/** Whether a fighter is a unit's champion: not a model its list counts
 * (a Packmaster) @param {import("../../types").Fighter} f */
const isChampion = (f) => f.role === "champion" && f.count == null;

/**
 * A unit's models by who fights: its rank and file, others its list counts,
 * and its champions. Its crew and mounts fight beside each of them
 * @param {CombatCard} card
 * @returns {{ kind: "unit" | "champion", name: string, models: number, fighters: import("../../types").Fighter[] }[]}
 */
function groupsOf({ fighters, strength, unitName }) {
  const beside = fighters.filter(
    (f) => f.role === "crew" || f.role === "mount",
  );
  const champions = fighters.filter(isChampion).slice(0, strength);
  let left = strength - champions.length;
  const counted = fighters
    .filter((f) => f.role === "champion" && f.count != null)
    .map((f) => {
      const models = Math.min(left, "count" in f ? (f.count ?? 0) : 0);
      left -= models;
      return {
        kind: /** @type {const} */ ("unit"),
        name: f.name ?? unitName,
        models,
        fighters: [f, ...beside],
      };
    });
  const main = {
    kind: /** @type {const} */ ("unit"),
    name: unitName,
    models: left,
    fighters: [...fighters.filter((f) => f.role === "rider"), ...beside],
  };
  return [
    ...[main, ...counted].filter((g) => g.models > 0),
    ...champions.map((f) => ({
      kind: /** @type {const} */ ("champion"),
      name: f.name ?? "Champion",
      models: 1,
      fighters: [f, ...beside],
    })),
  ];
}

/**
 * Whether a squad fights the challenge, or refused it
 * @param {string} id
 * @param {Choice} choice
 */
const inChallenge = (id, { duellist, retired }) => ({
  id,
  ...(duellist === id ? { duels: /** @type {const} */ (true) } : {}),
  ...(retired === id ? { retired: /** @type {const} */ (true) } : {}),
});

/**
 * A unit's squads in their places. Its standard is with its rank and file,
 * or whoever there is
 * @param {Fielded} on
 * @param {{ joined: Unit[], choice: Choice, now: Situation }} by
 */
function unitSquads(on, { joined, choice, now }) {
  const groups = groupsOf(on.card);
  const champions = groups.filter((g) => g.kind === "champion").length;
  const { width, contact, weapon } = choice;
  const places = placesOf(
    { card: on.card, unit: on.unit, joined },
    {
      champions,
      width,
      contact,
      press:
        !now.charged &&
        (Boolean(troopTypeEntry(modelType(on.unit))?.pressOfBattle) ||
          on.active.some((a) => a.effect.press)),
    },
  );
  const left = { ...places };
  const made = groups.map((group, k) => {
    const { squad, ...rest } = modelsOf(on, group.fighters, { now, weapon });
    const { kind, name, models } = group;
    /** @param {"front" | "contact" | "second" | "support"} which */
    const take = (which) => {
      if (kind === "champion")
        return which === "front" || which === "contact" ? 1 : 0;
      const n = Math.min(left[which], models);
      left[which] -= n;
      return n;
    };
    return {
      ...rest,
      squad: {
        ...squad,
        ...(kind === "champion" ? inChallenge(name, choice) : {}),
        name,
        kind,
        models,
        front: take("front"),
        contact: take("contact"),
        second: take("second"),
        support: take("support"),
        bonus: k === 0 ? bonusOf(on) : 0,
      },
    };
  });
  return { made, width: places.width, across: places.across };
}

/**
 * A character's squad
 * @param {Fielded} on
 * @param {{ choice: Choice, now: Situation }} by
 */
function characterSquad(on, { choice, now }) {
  const { card, unit } = on;
  const weapon = choice.charWeapons[unit.id] ?? null;
  const { squad, ...rest } = modelsOf(on, card.fighters, { now, weapon });
  return {
    ...rest,
    squad: {
      ...squad,
      ...inChallenge(unit.id, choice),
      name: unit.name,
      kind: /** @type {const} */ ("character"),
      models: 1,
      front: 1,
      contact: 1,
      bonus: bonusOf(on),
      ...(unit.isBSB ? { bsb: /** @type {const} */ (true) } : {}),
    },
  };
}

/**
 * What a unit's own rules do for its whole side
 * @param {Active[]} active
 * @param {{ shield: boolean }} has
 * @returns {Partial<import("../types").Side>}
 */
function sideRules(active, { shield }) {
  const effects = active.map((a) => a.effect);
  /** @param {keyof import("../../data/types").FightEffect} key */
  const any = (key) => effects.some((e) => e[key]);
  const holds = effects.map((e) => e.holds);
  // Fear from two rules, one of which makes it Terror
  const raised =
    any("moreFear") && effects.filter((e) => e.fear || e.moreFear).length > 1;
  const steadies = active
    .filter((a) => a.effect.steadies)
    .map((a) => numberOf(a.value));
  /** @type {(keyof import("../../data/types").FightEffect & keyof import("../types").Side)[]} */
  const flags = [
    "disrupts",
    "warband",
    "unstable",
    "instability",
    "fear",
    "terror",
    "fearless",
    "rerollFear",
  ];
  return {
    ...Object.fromEntries(flags.filter(any).map((flag) => [flag, true])),
    ...(any("moreFear") ? { fear: true } : {}),
    ...(raised ? { terror: true } : {}),
    ...(any("shieldwall") && shield ? { shieldwall: true } : {}),
    ...(holds.includes("unbreakable")
      ? { holds: "unbreakable" }
      : holds.includes("stubborn")
        ? { holds: "stubborn" }
        : {}),
    ...(steadies.length ? { steadies: Math.max(...steadies) } : {}),
  };
}

/**
 * Whether a unit has no use of the General's Leadership or the Battle
 * Standard: a rule of its own, or its troop type's
 * @param {Fielded} on
 * @param {ReturnType<typeof troopTypeEntry>} type
 */
function isLeaderless({ active }, type) {
  const effects = active.map((a) => a.effect);
  return (
    effects.some((e) => e.leaderless) ||
    Boolean(type?.undisciplined && !effects.some((e) => e.disciplined))
  );
}

/** @param {NotCounted[]} list each name once */
const once = (list) => [...new Map(list.map((r) => [r.name, r])).values()];

/**
 * A side of a fight, and the rules and items its odds leave out
 * @param {Army} army
 * @param {Choice} choice
 * @param {Situation} now
 * @returns {{ side: import("../types").Side, notCounted: NotCounted[], magicWeapons: import("../types").MagicWeapon[], width: number, across: number }}
 *   - width: the places that may be in contact; across: the models it is
 *   wide (fewer than those in a Lance)
 */
export function sideOf(army, choice, now) {
  // one who refused a challenge gives the unit nothing
  const staying = choice.charIds.filter((id) => id !== choice.retired);
  const { host } = cardsOf(army, { ...choice, charIds: staying });
  const { chars } = cardsOf(army, choice);
  const { unit } = host;
  const all = [host, ...chars].map((on) => fielded(on, now));
  const everyone = all.filter((on) => on.unit.id !== choice.retired);
  // a banner is for the whole unit, whoever carries it
  const banners = everyone.map((on) => itemEffects(on.unit, now, "banners"));
  const shared = banners.flatMap((b) => b.active);
  const [on, ...with_] = all.map((one) => ({
    ...one,
    active: [...one.active, ...shared],
  }));
  const joined = with_
    .map((c) => c.unit)
    .filter((c) => c.id !== choice.retired);
  const own = isCharacter(unit)
    ? { made: [characterSquad(on, { choice, now })], width: 1, across: 1 }
    : unitSquads(on, { joined, choice, now });
  const made = [
    ...own.made,
    ...with_.map((c) => characterSquad(c, { choice, now })),
  ];
  const type = troopTypeEntry(modelType(unit));
  const alone = isLeaderless(on, type);
  const general = army.units.find((u) => u.isGeneral);
  const bonuses = on.card.combatResult?.bonuses ?? [];
  const closeOrder =
    bonuses.includes("Close Order +1") && inCombatOrder(on.card.formation);
  const shield = closeOrder && usesShield(unit) && !own.made[0].twoHands;
  return {
    side: {
      name: unit.name,
      squads: made.map(({ squad: { bsb, ...squad } }) => ({
        ...squad,
        ...(bsb && !alone ? { bsb } : {}),
      })),
      charged: now.charged,
      rankBonus: rankBonusesOf(on.card.formation),
      closeOrder,
      massed:
        Boolean(type?.massedInfantry) || hasRuleWith(unit, "massedInfantry"),
      musician: Boolean(unit.hasMusician),
      reroll: !alone && choice.bsbNear,
      generalLd:
        !alone && choice.generalNear && general
          ? numberOf(getUnitLd(general))
          : null,
      ...sideRules(on.active, { shield }),
      ...(everyone.some((e) => sideRules(e.active, { shield }).terror)
        ? { terrifies: true }
        : {}),
    },
    notCounted: once([
      ...everyone.flatMap((e) => e.notCounted),
      ...banners.flatMap((b) => b.notCounted),
      ...made.flatMap((m) => m.notCounted),
    ]),
    magicWeapons: made.flatMap(({ magic, squad }) =>
      magic ? [{ who: squad.name, weapon: magic }] : [],
    ),
    width: own.width,
    across: own.across,
  };
}

/**
 * What the player may choose for a unit and its characters: the weapons
 * each may use, and who may fight a challenge
 * @param {Army} army
 * @param {Choice} choice
 * @param {number} charged
 */
export function optionsOf(army, choice, charged) {
  const { host, chars } = cardsOf(army, choice);
  const lone = isCharacter(host.unit) ? [host] : [];
  const champions = lone.length
    ? []
    : host.card.fighters.filter(isChampion).map((f) => f.name ?? "Champion");
  return {
    weapons: weaponsOf(host.card, charged),
    charWeapons: Object.fromEntries(
      chars.map((c) => [c.unit.id, weaponsOf(c.card, charged)]),
    ),
    duellists: [
      ...champions.map((name) => ({ id: name, name })),
      ...[...lone, ...chars].map(({ unit: u }) => ({ id: u.id, name: u.name })),
    ],
  };
}
