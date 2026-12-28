/**
 * Spells in effect, its unit's banners (core/rules/banners.js), and what has
 * changed a model for the rest of the game (its own: core/rules/tracked.js), as the numbers they change on a unit's
 * card. Impact
 * Hits and Stomp Attacks stay as they are: they use the model's unmodified
 * Strength
 */
import { bannerChanges } from "../../core/rules/banners.js";
import { raised } from "../../core/rules/changes.js";
import { onWholeUnit } from "../../core/rules/effects.js";
import { warbandLd } from "../../core/rules/leadership.js";
import {
  ldOnly,
  ownChanges,
  unitChanges,
} from "../../core/rules/table-rolls.js";
import { spellFacts } from "../../data/spell-effects.js";
import { isBigMount } from "../../parsers/mounts.js";

/** @typedef {import("../../data/types").SpellChange} SpellChange */
/** @typedef {import("../../state.js").ActiveEffect} ActiveEffect */
/** @typedef {import("../../types").Unit} Unit */
/** @typedef {import("../types").CombatCard} CombatCard */
/** @typedef {import("../types").JoinedCharacterProfile} JoinedCharacterProfile */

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
 * Whoever fights with their S, A, I and WS changed
 * @template {{ s: any, a: any, i: any, ws: any }} F
 * @param {F} f
 * @param {SpellChange[]} mods
 * @returns {F}
 */
const fighterWith = (f, mods) => ({
  ...f,
  s: raised(f.s, mods, "s"),
  a: raised(f.a, mods, "a"),
  i: raised(f.i, mods, "i"),
  ws: raised(f.ws, mods, "ws"),
});

/**
 * T, Ld, Ward and Regeneration with the spells and banners, and what those they change were
 * (null: it had no such save), those a tracked item has changed already too
 * @template {{ t: string, ld: string, ward: string | null, regen: string | null, was?: import("../types").DefencesWere }} D
 * @param {D} d
 * @param {SpellChange[]} mods
 * @returns {D & { was?: import("../types").DefencesWere }}
 */
export function defencesWithSpells(d, mods) {
  const now = {
    t: raised(d.t, mods, "t"),
    ld: raised(d.ld, mods, "ld"),
    ward: mods.reduce((own, m) => betterSave(own, m.ward), d.ward),
    regen: mods.reduce((own, m) => betterSave(own, m.regen), d.regen),
  };
  const { was: own, ...rest } = d;
  const first = own?.t ?? d.t;
  const was = {
    ...(own?.as !== undefined ? { as: own.as } : {}),
    ...(now.t !== first ? { t: first } : {}),
    ...(now.ld !== d.ld ? { ld: d.ld } : {}),
    ...(now.ward !== d.ward ? { ward: d.ward } : {}),
    ...(now.regen !== d.regen ? { regen: d.regen } : {}),
  };
  return /** @type {any} */ (
    Object.keys(was).length ? { ...d, ...now, was } : { ...rest, ...now }
  );
}

/** The AP the spells add to every weapon @param {SpellChange[]} mods */
const apOf = (mods) => mods.reduce((sum, m) => sum + (m.ap ?? 0), 0);

/**
 * What changes a model: the spells on it, its unit's banners (and what the
 * unit rolled for all its models), and its own for the game
 * @typedef {{ mods: SpellChange[], banners: SpellChange[], own: SpellChange[] }} Changes
 */

/**
 * Those that change one of a card's fighters: a banner's the unit's models,
 * not their mounts or a chariot's beasts; its own, the model itself
 * @param {CombatCard["fighters"][number]} f
 * @param {Changes} changes
 * @returns {SpellChange[]}
 */
function changesTo(f, { mods, banners, own }) {
  if (f.role === "mount" || (f.role === "crew" && f.beast)) return mods;
  return [...(f.role === "rider" ? own : []), ...banners, ...mods];
}

/**
 * A joined character with the spells on them, their unit's banners, and
 * their own changes
 * @param {JoinedCharacterProfile} ch
 * @param {Changes} changes
 * @returns {JoinedCharacterProfile}
 */
function characterWith(ch, changes) {
  const { mods, banners, own } = changes;
  if (!mods.length && !banners.length && !own.length) return ch;
  return {
    ...defencesWithSpells(fighterWith(ch, [...own, ...banners, ...mods]), [
      ...ldOnly(own),
      ...banners,
      ...mods,
    ]),
    mount: ch.mount && fighterWith(ch.mount, mods),
    crew: ch.crew.map((c) => fighterWith(c, changesTo(c, changes))),
    apMod: ch.apMod + apOf(mods),
    before: ch,
  };
}

/**
 * The card's highest Initiative, to sort it by: its own changes aren't its
 * mount's
 * @param {CombatCard} card
 * @param {CombatCard["fighters"]} fighters - with every change
 * @param {SpellChange[]} mods
 * @param {SpellChange[]} own
 */
const fastest = (card, fighters, mods, own) =>
  own.some((m) => m.i)
    ? Math.max(...fighters.map((f) => parseInt(String(f.i)) || 0))
    : Number(raised(card.iNum, mods, "i"));

/**
 * A unit's card with the spells on it and its characters, its banners, and
 * what has changed each of them for the game
 * @param {CombatCard} card
 * @param {{ host: Unit, joined: Unit[] }} group
 * @param {ActiveEffect[]} effects - those in play
 * @param {import("../../state.js").GameState} game
 * @returns {CombatCard}
 */
export function withChanges(card, group, effects, game) {
  const banners = bannerChanges(group, game);
  /** @param {Unit} model @returns {Changes} */
  const changesOf = (model) => ({
    mods: spellMods(effects, model, group),
    banners: [...banners, ...unitChanges(model, game)],
    own: ownChanges(model, game),
  });
  const chars = card.assignedCharProfiles.map((ch, i) =>
    characterWith(ch, changesOf(group.joined[i])),
  );
  const changes = changesOf(group.host);
  const { mods, own } = changes;
  const onUnit = changes.banners;
  if (!mods.length && !onUnit.length && !own.length)
    return { ...card, assignedCharProfiles: chars };
  const fighters = card.fighters.map((f) =>
    fighterWith(f, changesTo(f, changes)),
  );
  const defences = defencesWithSpells(card, [
    ...ldOnly(own),
    ...onUnit,
    ...mods,
  ]);
  return {
    ...defences,
    ldWithRanks: warbandLd(group.host, defences.ld, card.formation ?? null),
    fighters,
    detachments: card.detachments.map((d) => fighterWith(d, mods)),
    iNum: fastest(card, fighters, mods, [...own, ...onUnit]),
    apMod: card.apMod + apOf(mods),
    assignedCharProfiles: chars,
    before: card,
  };
}
