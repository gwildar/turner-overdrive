/**
 * Spells in effect, as the numbers they change on a unit's card. Impact
 * Hits and Stomp Attacks stay as they are: they use the model's unmodified
 * Strength
 */
import { onWholeUnit } from "../../core/rules/effects.js";
import { spellFacts } from "../../data/spell-effects.js";
import { isBigMount } from "../../parsers/mounts.js";

/** @typedef {import("../../data/types").SpellChange} SpellChange */
/** @typedef {import("../../state.js").ActiveEffect} ActiveEffect */
/** @typedef {import("../../types").Unit} Unit */
/** @typedef {import("../types").CombatCard} CombatCard */
/** @typedef {import("../types").JoinedCharacterProfile} JoinedCharacterProfile */

/**
 * A characteristic with a spell's bonus: "4" is "5", "2+1" is "3+1", a roll
 * has it added ("D6" is "D6+1"). None ("-", "?", 0) stays as it is, and so
 * does one already at the highest it may go
 * @template T
 * @param {T} value
 * @param {number} by
 * @param {number} max
 * @returns {T | string}
 */
export function raise(value, by, max) {
  if (!by) return value;
  const text = String(value ?? "");
  if (/^\d*D\d/.test(text)) return `${text}+${by}`;
  const n = parseInt(text);
  if (!n || n >= max) return value;
  return `${Math.min(n + by, max)}${text.slice(String(n).length)}`;
}

/**
 * The better of a save and one gained; its own when they're equal (the
 * Blessing's "6+ (5+ vs S5+)")
 * @param {string | null} own
 * @param {string | undefined} gained
 * @returns {string | null}
 */
export function betterSave(own, gained) {
  if (!gained) return own;
  return own && parseInt(own) <= parseInt(gained) ? own : gained;
}

/**
 * What the spells in effect change for a unit, or for a character in it:
 * those on it, on the unit it's in, or on the whole unit from any
 * character there. The same spell twice does nothing more
 * @param {ActiveEffect[]} effects
 * @param {Unit} model
 * @param {{ host: Unit, joined: Unit[] }} group - the unit and everyone in it
 * @returns {SpellChange[]}
 */
export function spellMods(effects, model, { host, joined }) {
  const ids = [host, ...joined].map((u) => u.id);
  const names = effects
    .filter(
      (e) =>
        e.source === "spell" &&
        (e.unitId === model.id ||
          e.unitId === host.id ||
          (onWholeUnit(e) && ids.includes(e.unitId))),
    )
    .map((e) => e.name);
  return [...new Set(names)].flatMap((name) => {
    const change = spellFacts(name).change;
    if (!change || (change.notMonster && isBigMount(model.mount))) return [];
    return [change];
  });
}

/**
 * A characteristic with every spell's bonus
 * @template T
 * @param {T} value
 * @param {SpellChange[]} mods
 * @param {"s" | "a" | "i" | "t"} key
 * @returns {T | string}
 */
const raised = (value, mods, key) =>
  mods.reduce(
    (/** @type {T | string} */ v, m) => raise(v, m[key] ?? 0, m.max ?? 10),
    value,
  );

/**
 * Whoever fights with their S, A and I raised
 * @template {{ s: any, a: any, i: any }} F
 * @param {F} f
 * @param {SpellChange[]} mods
 * @returns {F}
 */
const fighterWith = (f, mods) => ({
  ...f,
  s: raised(f.s, mods, "s"),
  a: raised(f.a, mods, "a"),
  i: raised(f.i, mods, "i"),
});

/**
 * T, Ward and Regeneration with the spells, and what those they change were
 * (null: it had no such save)
 * @template {{ t: string, ward: string | null, regen: string | null }} D
 * @param {D} d
 * @param {SpellChange[]} mods
 * @returns {D & { was?: import("../types").DefencesWere }}
 */
export function defencesWithSpells(d, mods) {
  const now = {
    t: raised(d.t, mods, "t"),
    ward: mods.reduce((own, m) => betterSave(own, m.ward), d.ward),
    regen: mods.reduce((own, m) => betterSave(own, m.regen), d.regen),
  };
  const was = {
    ...(now.t !== d.t ? { t: d.t } : {}),
    ...(now.ward !== d.ward ? { ward: d.ward } : {}),
    ...(now.regen !== d.regen ? { regen: d.regen } : {}),
  };
  return Object.keys(was).length ? { ...d, ...now, was } : d;
}

/** The AP the spells add to every weapon @param {SpellChange[]} mods */
const apOf = (mods) => mods.reduce((sum, m) => sum + (m.ap ?? 0), 0);

/**
 * A joined character with the spells on them
 * @param {JoinedCharacterProfile} ch
 * @param {SpellChange[]} mods
 * @returns {JoinedCharacterProfile}
 */
function characterWith(ch, mods) {
  if (!mods.length) return ch;
  return {
    ...defencesWithSpells(fighterWith(ch, mods), mods),
    mount: ch.mount && fighterWith(ch.mount, mods),
    crew: ch.crew.map((c) => fighterWith(c, mods)),
    apMod: ch.apMod + apOf(mods),
    before: ch,
  };
}

/**
 * A unit's card with the spells on it and its characters
 * @param {CombatCard} card
 * @param {{ host: Unit, joined: Unit[] }} group
 * @param {ActiveEffect[]} effects - those in play
 * @returns {CombatCard}
 */
export function withSpells(card, group, effects) {
  const chars = card.assignedCharProfiles.map((ch, i) =>
    characterWith(ch, spellMods(effects, group.joined[i], group)),
  );
  const mods = spellMods(effects, group.host, group);
  if (!mods.length) return { ...card, assignedCharProfiles: chars };
  return {
    ...defencesWithSpells(card, mods),
    fighters: card.fighters.map((f) => fighterWith(f, mods)),
    detachments: card.detachments.map((d) => fighterWith(d, mods)),
    iNum: Number(raised(card.iNum, mods, "i")),
    apMod: card.apMod + apOf(mods),
    assignedCharProfiles: chars,
    before: card,
  };
}
