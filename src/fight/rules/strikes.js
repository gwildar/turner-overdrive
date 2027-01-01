/**
 * What a model strikes with: its weapons' rows from the combat card, the one
 * chosen, and what its rules add
 */
import { findMagicItem } from "../../data/magic-items.js";
import { collectWeaponRows } from "../../combat/rules/weapon-rows.js";
import { isDiceExpr } from "./dice.js";
import { effectsOf, listOf, namedRules, weaponEffects } from "./effects.js";

/** @typedef {import("../types").Strike} Strike */
/** @typedef {import("../../combat/types").CombatCard} CombatCard */
/** @typedef {import("../../types").Fighter} Fighter */
/** @typedef {import("./effects.js").Active} Active */
/** @typedef {import("../../combat/rules/weapon-rows.js").WeaponRow} WeaponRow */

const HAND = "Hand Weapon";
const TWO_HANDS = "Requires Two Hands";

/** A row and the weapon it's from
 * @typedef {{ row: WeaponRow, weapon: import("../../types").ResolvedWeapon | import("../../data/types").CombatWeapon | undefined }} Line */

/**
 * @param {CombatCard} card
 * @param {Fighter} fighter
 * @returns {Line[]}
 */
function linesOf(card, fighter) {
  // a mount with no Initiative or Weapon Skill of its own has its rider's
  const rider = card.fighters.find((f) => f.role === "rider");
  const fighters =
    fighter.role === "mount" && rider
      ? [{ ...rider, weapons: [] }, fighter]
      : [fighter];
  const rows = collectWeaponRows({
    ...card,
    fighters,
    detachments: [],
    before: undefined,
  });
  return rows.map((row) => ({
    row,
    weapon: fighter.weapons?.find((w) => w.name === row.name),
  }));
}

/** Whether a weapon has attacks of its own, beside those with the weapon a
 * model picks: a tail, a bite @param {Line} line */
const isBeside = ({ weapon: w }) =>
  Boolean(
    w?.reservedAttacks ||
    w?.bonusAttacks ||
    (w && "attacksFrom" in w && w.attacksFrom),
  );

/**
 * What its data says it does in a fight, if anything
 * @param {Line["weapon"]} weapon
 * @returns {import("../../data/types").FightEffect[]}
 */
const effectsWritten = (weapon) => listOf(weapon?.fight ?? "none");

/** What of its profile counts only in a turn it charged @param {Line["weapon"]} w */
const onlyCharging = (w) =>
  effectsWritten(w).flatMap((effect) => effect.charging ?? []);

/**
 * The weapons a model may use now, best first: a lance when it charged;
 * else what the list gave it, before a hand weapon
 * @param {Line[]} lines
 * @param {number} charged
 */
function choicesOf(lines, charged) {
  /** @param {Line} line */
  const rank = ({ row, weapon }) => {
    if (weapon?.chargeOnly) return charged ? 0 : 3;
    if (row.name === HAND) return 2;
    return row.models == null ? 1 : 2.5;
  };
  return lines
    .filter((line) => !isBeside(line) && !line.weapon?.optionalAttacks)
    .filter(
      ({ weapon: w }) => !w?.chargeOnly || charged || onlyCharging(w).length,
    )
    .sort((a, b) => rank(a) - rank(b));
}

/**
 * The names of the weapons a card's rank and file may use, or a character
 * @param {CombatCard} card
 * @param {number} charged
 * @returns {string[]}
 */
export function weaponsOf(card, charged) {
  const fighter =
    card.fighters.find((f) => f.role === "rider" && f.weapons.length) ??
    card.fighters.find((f) => f.role === "crew" && !f.beast);
  if (!fighter) return [];
  return choicesOf(linesOf(card, fighter), charged).map((l) => l.row.name);
}

/**
 * How many attacks a row makes: "?" (shared out by the player) all with the
 * weapon chosen, "3/4" the full count
 * @param {Line} line
 * @param {Line[]} lines - all the fighter's
 * @param {Fighter} fighter
 */
function attacksOf({ row }, lines, fighter) {
  const shown = String(row.displayA);
  if (shown !== "?") return shown.split("/").at(-1) ?? shown;
  const reserved = lines.reduce(
    (sum, { weapon }) => sum + (weapon?.reservedAttacks ?? 0),
    0,
  );
  return String(Math.max(0, parseInt(String(fighter.a)) - reserved));
}

/** A fighter's name as a rule's brackets give it: "Skeletal Crew (x2)" is
 * the skeletal crew @param {string} name */
export const labelOf = (name) => name.replace(/ \(x\d+\)$/, "").toLowerCase();

/** How many of a crew there are: "Skeletal Crew (x2)" @param {Fighter} f */
const crewOf = ({ name }) => numberOf(name?.match(/\(x(\d+)\)$/)?.[1]) || 1;

/**
 * Who makes a strike, for the effects that are on some alone
 * @typedef {{ role: "rider" | "mount", self: boolean, label: string, magic: boolean, hand: boolean, crew: number }} Who
 */

/**
 * Whether an effect is on a strike
 * @param {Active} active
 * @param {Who} who
 */
function isOn({ effect, by }, who) {
  if (effect.on && effect.on !== who.role) return false;
  if (effect.with === "hand weapon" && !who.hand) return false;
  if (effect.with === "mundane weapon" && who.magic) return false;
  if (by === null) return true;
  if (by === "self") return who.self;
  return typeof by === "string"
    ? by === who.role
    : by.names.includes(who.label);
}

/** The better of two re-rolls
 * @param {import("../types").Reroll | undefined} a
 * @param {import("../types").Reroll | undefined} b */
const betterReroll = (a, b) =>
  a === "failed" || b === "failed" ? "failed" : (a ?? b);

/**
 * What a natural 6 does, its AP or lower roll from the brackets
 * @param {NonNullable<import("../../data/types").FightEffect["onSix"]>} six
 * @param {string | null} value
 * @returns {import("../types").OnSix}
 */
function onSixOf({ ap, noArmour, slays }, value) {
  const from = ap !== "param" && value?.endsWith("+") ? parseInt(value) : 0;
  return {
    ...(from ? { from } : {}),
    ...(ap ? { ap: ap === "param" ? parseInt(value ?? "1") : ap } : {}),
    ...(noArmour ? { noArmour } : {}),
    ...(slays ? { slays } : {}),
  };
}

/**
 * A strike with an effect's re-rolls, natural 6s and kinds of attack
 * @template {Partial<Strike>} T
 * @param {T} strike
 * @param {Active} active
 * @returns {T}
 */
export function withKinds(strike, { effect: e, value }) {
  const hits = betterReroll(strike.rerollHits, e.rerollHits);
  const wounds = betterReroll(strike.rerollWounds, e.rerollWounds);
  const woundsOn = Math.min(strike.woundsOn ?? 7, e.woundsOn ?? 7);
  return {
    ...strike,
    ...(hits ? { rerollHits: hits } : {}),
    ...(wounds ? { rerollWounds: wounds } : {}),
    ...(e.poisoned ? { poisoned: true } : {}),
    ...(e.magical ? { magical: true } : {}),
    ...(e.flaming ? { flaming: true } : {}),
    ...(e.supports ? { supports: true } : {}),
    ...(e.noSaves ? { noSaves: e.noSaves } : {}),
    ...(e.multiply && value ? { multiply: value } : {}),
    ...(woundsOn < 7 ? { woundsOn } : {}),
    ...(e.onSix
      ? { onSix: [...(strike.onSix ?? []), onSixOf(e.onSix, value)] }
      : {}),
  };
}

/**
 * A strike with its effects. Strike First and Strike Last cancel out, and
 * set the Initiative before anything adds to it
 * @param {Strike} strike
 * @param {Active[]} active
 * @returns {Strike}
 */
function withEffects(strike, active) {
  const set = new Set(active.map((a) => a.effect.setI).filter(Boolean));
  const [only] = set.size === 1 ? set : [];
  const sum = (/** @type {"i" | "ws" | "s" | "ap"} */ k) =>
    active.reduce((n, a) => n + (a.effect[k] ?? 0), 0);
  const more = active.flatMap((a) => a.effect.a ?? []);
  return active.reduce(withKinds, {
    ...strike,
    i: Math.min(10, (only ?? strike.i) + sum("i")),
    ws: strike.ws && Math.min(10, strike.ws + sum("ws")),
    s: Math.min(10, strike.s + sum("s")),
    ap: strike.ap + sum("ap"),
    attacks: [strike.attacks, ...more].join("+"),
  });
}

/** @param {any} value @returns {number} 0 for "-", "*", "?" */
export const numberOf = (value) => parseInt(String(value)) || 0;

/** The Armour Bane and Strength an item adds, shown as markers on a card
 * @param {string[]} markers @returns {Active[]} */
const markerEffects = (markers) =>
  markers.flatMap((m) => {
    const bane = m.match(/^AB\((\d+)\)$/)?.[1];
    const s = m.match(/^S([+-]\d+)$/)?.[1];
    const effect = bane
      ? { onSix: { ap: Number(bane) } }
      : s
        ? { s: Number(s) }
        : null;
    return effect ? [{ effect, value: null, by: null }] : [];
  });

/** The runes on a weapon ("Rune of Fury ×2") @param {Line["weapon"]} weapon */
const runesOn = (weapon) =>
  (weapon?.items ?? []).flatMap(
    (label) => findMagicItem(label.replace(/ ×\d+$/, "")) ?? [],
  );

/**
 * One weapon's strike, with its own rules and its wielder's
 * @param {Line} line
 * @param {{ fighter: Fighter, attacks: string, who: Who }} by
 * @param {{ active: Active[], now: import("../types").Situation, version: string | null | undefined }} with_
 * @returns {{ strike: Strike | null, notCounted: import("../types").NotCounted[] }}
 */
function strikeOf({ row, weapon }, { fighter, attacks, who }, with_) {
  const { active, now, version } = with_;
  const off = now.charged ? [] : onlyCharging(weapon);
  const written = [
    ...new Set([...(weapon?.rules ?? []), ...(row.tags?.rules ?? [])]),
  ].filter((r) => !(off.includes("bane") && r.startsWith("Armour Bane")));
  const rules = effectsOf(namedRules(written, version), now, []);
  const notes = weapon?.notes?.length && !weapon.fight && !weapon.chargeOnly;
  const runes = runesOn(weapon);
  const s = off.includes("s") ? fighter.s : row.displayS;
  const notCounted = [
    ...rules.notCounted,
    ...(notes
      ? [{ name: row.name, ruleId: null, partly: /** @type {const} */ (true) }]
      : []),
    ...runes
      .filter((r) => r.fight === "left out")
      .map((r) => ({ name: r.name, ruleId: null })),
  ];
  if (!/^\d/.test(String(s)) || !isDiceExpr(attacks))
    return { strike: null, notCounted: [{ name: row.name, ruleId: null }] };
  const times = who.crew;
  /** @type {Strike} */
  const plain = {
    name: row.name,
    i: numberOf(row.i),
    ws: row.ws === null ? null : numberOf(row.ws),
    s: numberOf(s),
    ap: off.includes("ap") ? 0 : Math.abs(numberOf(row.ap)),
    attacks,
    ...(times > 1 ? { times } : {}),
  };
  const all = [
    ...rules.active,
    ...weaponEffects(weapon?.fight, now),
    ...runes.flatMap((r) => weaponEffects(r.fight, now)),
    ...markerEffects(row.tags?.markers ?? []),
    ...active.filter((a) => isOn(a, who)),
  ];
  return { strike: withEffects(plain, all), notCounted };
}

/** @param {Line} line */
const isMagic = ({ weapon }) =>
  Boolean(weapon && "magical" in weapon && weapon.magical);

/** Whether it may Parry with this weapon and a shield
 * @param {Line | undefined} line @param {Active[]} active */
function parriesWith(line, active) {
  const name = line?.row.name.toLowerCase();
  const others = [
    ...effectsWritten(line?.weapon),
    ...active.map((a) => a.effect),
  ].flatMap((e) => e.parries ?? []);
  return Boolean(name) && [HAND.toLowerCase(), ...others].includes(name ?? "");
}

/**
 * A fighter's strikes: with the weapon it chooses, and those it uses beside
 * it, only in base contact
 * @param {CombatCard} card
 * @param {Fighter} fighter
 * @param {{ active: Active[], now: import("../types").Situation, weapon: string | null, troopType: string | null }} by
 *   - weapon: the one chosen, if it has it
 * @returns {{ strikes: Strike[], magic: string | null, twoHands: boolean, parries: boolean, notCounted: import("../types").NotCounted[] }}
 */
export function strikesOf(card, fighter, { active, now, weapon, troopType }) {
  const lines = linesOf(card, fighter);
  const choices = choicesOf(lines, now.charged);
  const main = choices.find((l) => l.row.name === weapon) ?? choices[0];
  const beside = lines.filter(isBeside);
  const isMount =
    fighter.role === "mount" ||
    (fighter.role === "crew" &&
      Boolean(fighter.beast || fighter.name === card.unitName));
  const made = [...(main ? [main] : []), ...beside].map((line) => {
    /** @type {Who} */
    const who = {
      role: isMount ? "mount" : "rider",
      self: fighter.role === "rider",
      label: labelOf(fighter.name ?? card.unitName),
      magic: isMagic(line),
      hand: line.row.name === HAND,
      // a war machine's Attacks are its whole crew's
      crew: troopType === "WM" ? 1 : crewOf(fighter),
    };
    const attacks = attacksOf(line, lines, fighter);
    const { strike, notCounted } = strikeOf(
      line,
      { fighter, attacks, who },
      { active, now, version: card.rulesVersion },
    );
    return {
      strike:
        strike && line !== main
          ? { ...strike, contactOnly: /** @type {const} */ (true) }
          : strike,
      notCounted,
    };
  });
  return {
    strikes: made.flatMap((m) => m.strike ?? []),
    magic: main && isMagic(main) ? main.row.name : null,
    parries: !isMount && parriesWith(main, active),
    twoHands: !isMount && Boolean(main?.weapon?.rules?.includes(TWO_HANDS)),
    notCounted: made.flatMap((m) => m.notCounted),
  };
}
