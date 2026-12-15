import { rulesOf } from "../utils/characters.js";
import { panel } from "./panel.js";
import { miscastBand } from "./miscast.js";
import { spellEntry } from "./combat-spells.js";
import { renderCasualtyControls, casualtyBand } from "./losses.js";
import {
  getStepInfo,
  stepUnitChips,
  cover,
  chipsForNames,
  plainChip,
  renderChip,
  registerChip,
  ruleIcon,
  takeUnitChips,
  escapeAttr,
} from "./chips.js";
import { normaliseRuleName } from "../helpers.js";
import { findRule } from "../data/special-rules.js";
import { unitLabel, plainLabel, unitNameParts } from "../utils/unit-name.js";
import { joinedRow } from "./row-view.js";
import { renderPanel } from "../widgets/render.js";
import {
  HAND_WEAPON,
  buildMountWeaponTags,
  weaponPoisonTags,
  mergeTagParts,
  buildCombatEntries,
  buildCombatLeadershipData,
  buildDefensiveStatsEntries,
  buildLeadershipAids,
} from "./combat-data.js";
import { roleTags, roleIcons } from "../utils/roles.js";
import { activeEffects, effectLines } from "./effects.js";
import { wizardryText } from "../utils/wizardry.js";
import { defenceBadges } from "../utils/defence.js";
import {
  FORMATION_NAMES,
  FORMATION_RULE,
  FORMATION_RULES,
} from "../utils/formations.js";

/**
 * @param {string} ap
 * @param {number} mod
 * @returns {string}
 */
function applyApMod(ap, mod) {
  if (!mod) return ap;
  if (!ap || ap === "—") return `${mod}`;
  const result = parseInt(ap, 10) + mod;
  return result >= 0 ? "—" : `${result}`;
}

/**
 * @param {string} baseS
 * @param {string} weaponS
 * @returns {string}
 */
function mergeStrength(baseS, weaponS) {
  if (!weaponS || weaponS === "S") return `${baseS}`;
  const mod = weaponS.match(/^S([+-]\d+)$/);
  if (mod) return `${parseInt(baseS) + parseInt(mod[1])}`;
  // a dice bonus (a Daemonsword's S+D3): the model's S, plus the dice
  const dice = weaponS.match(/^S(\+D\d+)$/);
  if (dice && /^\d+$/.test(`${baseS}`)) return `${baseS}${dice[1]}`;
  return weaponS;
}

/**
 * A plain descriptor for one weapon row — no HTML yet
 * @param {{ i?: any, ws?: any, s?: any }} f - the fighter's I, WS and S
 * @param {any} attacks
 * @param {any} weapon
 * @param {string | null | undefined} label
 * @param {any} tags
 * @param {number} [apMod]
 * @param {number | null} [woundsLeft] - the model's Wounds left: a War
 *   Hydra's Serrated Maws attack once per Wound
 */
function buildWeaponRow(
  f,
  attacks,
  weapon,
  label,
  tags,
  apMod = 0,
  woundsLeft = null,
) {
  return {
    i: f.i,
    // a weapon that hits automatically needs no WS
    ws: weapon.autoHit ? null : f.ws,
    displayS: mergeStrength(f.s, weapon.s),
    displayA:
      weapon.attacksFrom === "wounds" && woundsLeft != null
        ? `${woundsLeft}`
        : weapon.bonusAttacks
          ? `${weapon.bonusAttacks}`
          : weapon.attacks
            ? `${attacks}${weapon.attacks}`
            : `${attacks}`,
    label: label || null,
    name: weapon.name,
    ap: applyApMod(weapon.ap, apMod),
    rules: weapon.rulesText,
    tags,
  };
}

/** A weapon's row on a combat card, before it's HTML */
/** @typedef {ReturnType<typeof buildWeaponRow>} WeaponRow */

/**
 * Rows for weapons sharing a model's Attacks: a reserved weapon (a tail's
 * one attack each turn) takes its own; the rest take what's left
 * @param {any[]} weapons
 * @param {string | number} totalA
 * @param {(freeA: number, remaining: number, reserved: number) => string | number} mainA
 *   - the attacks shown for the unreserved weapons
 * @param {(w: any, attacks: string | number) => any} row
 */
function budgetRows(weapons, totalA, mainA, row) {
  const reserved = weapons.filter((w) => w.reservedAttacks);
  // a weapon the model may use for one of its attacks (Goring Horns):
  // both ways of using them, in step, "3/4" and "1/0"
  const optional = weapons.filter((w) => w.optionalAttacks);
  const remaining = weapons.filter(
    (w) => !w.reservedAttacks && !w.optionalAttacks,
  );
  const used = reserved.reduce((sum, w) => sum + w.reservedAttacks, 0);
  const freeA = Math.max((parseInt(String(totalA)) || 0) - used, 0);
  // a bonus attack (Troll Vomit) is on top of the model's own: it doesn't
  // share them
  // a weapon's profiles (a polearm's two) are one weapon: either is used
  const a = mainA(
    freeA,
    new Set(
      remaining.filter((w) => !w.bonusAttacks).map((w) => w.choiceOf ?? w.name),
    ).size,
    reserved.length,
  );
  const optionalA = optional.reduce((sum, w) => sum + w.optionalAttacks, 0);
  const n = parseInt(String(a));
  const mainShown =
    optional.length && String(n) === String(a) ? `${n - optionalA}/${n}` : a;
  return [
    ...remaining.map((w) => row(w, mainShown)),
    ...reserved.map((w) => row(w, w.reservedAttacks)),
    ...optional.map((w) => row(w, `${w.optionalAttacks}/0`)),
  ];
}

/**
 * Several unreserved weapons: the split between them is the player's
 * @param {number} freeA
 * @param {number} remaining
 */
const splitA = (freeA, remaining) => (remaining === 1 ? freeA : "?");

/**
 * A fighter's weapons, or a hand weapon if it lists none
 * @param {any[] | null | undefined} weapons
 */
const weaponsOrHand = (weapons) => (weapons?.length ? weapons : [HAND_WEAPON]);

/**
 * A mount's weapon rows (a unit's or a joined character's)
 * @param {Extract<import("../types").Fighter, { role: "mount" }> | null | undefined} m
 * @param {{ i?: any, ws?: any } | undefined} rider - the mount's I and WS when it has
 *   none of its own
 * @param {number} apMod
 * @param {number | null} [woundsLeft]
 */
function mountRows(m, rider, apMod, woundsLeft = null) {
  if (!m) return [];
  const f = { i: m.i || rider?.i, ws: m.ws || rider?.ws, s: m.s };
  if (m.weapons?.length > 0)
    return budgetRows(m.weapons, m.a, splitA, (w, a) =>
      buildWeaponRow(
        f,
        a,
        w,
        m.name,
        buildMountWeaponTags(w),
        apMod,
        woundsLeft,
      ),
    );
  if (!m.a) return [];
  // Attacks but no weapon list: a row for the mount itself
  const weapon = {
    name: m.name || "Mount",
    s: "",
    ap: "—",
    rulesText: m.armourBane ? `Armour Bane (${m.armourBane})` : "",
  };
  return [buildWeaponRow(f, m.a, weapon, null, null, apMod, woundsLeft)];
}

/**
 * What a card shows as links of their own (weapons, their attack rules,
 * banners): its rules and items leave them out. Poisoned Attacks always:
 * it's under each weapon that has it (a magic weapon doesn't)
 * @param {WeaponRow[]} rows
 * @param {string[]} [banners]
 */
const linkedNames = (rows, banners = []) => [
  ...rows.flatMap((r) => [r.name, ...(r.tags?.rules ?? [])]),
  ...banners,
  "Poisoned Attacks",
];

/**
 * Names without those shown elsewhere on the card
 * @param {string[]} names
 * @param {string[]} shown
 */
function without(names, shown) {
  /** @param {string} n */
  const base = (n) => normaliseRuleName(n).toLowerCase();
  const out = new Set(shown.map(base));
  return names.filter((n) => !out.has(base(n)));
}

// Renders a row descriptor as a <tbody class="text-xs"> containing one or two <tr>s.
// Each weapon gets its own tbody so querySelectorAll(".text-xs") still finds individual
// weapon lines (tests depend on this isolation).

// Collects all weapon row descriptors for a full unit entry
/**
 * @param {import("../types").CombatCard} r
 */
function collectWeaponRows(r) {
  // the model's Wounds left (Serrated Maws attack once per Wound)
  const woundsLeft =
    r.casualties?.kind === "wounds"
      ? r.casualties.max - r.casualties.lost
      : parseInt(String(r.w)) || null;
  const rows = [];
  const apMod = r.apMod || 0;
  /** @type {(f: Parameters<typeof buildWeaponRow>[0], a: any, w: any, label: string | null | undefined, tags: any) => WeaponRow} */
  const row = (f, a, w, label, tags) =>
    buildWeaponRow(f, a, w, label, tags, apMod, woundsLeft);

  const fighters = r.fighters;
  const rider = fighters.find((f) => f.role === "rider");

  // Champions
  for (const ch of fighters.filter((f) => f.role === "champion")) {
    const tags = ch.tags ?? r.riderTags;
    for (const w of ch.weapons) rows.push(row(ch, ch.a, w, ch.name, tags));
  }

  // Rank and file (or rider): a reserved weapon leaves the rest, as on
  // mounts (a slash means "either/or": an optional weapon's). Every unit
  // read from a list has one; a card without (no profile) shows the rest.
  if (rider)
    rows.push(
      ...budgetRows(
        rider.weapons,
        rider.a,
        (freeA, _n, reserved) => (reserved ? freeA : rider.a),
        (w, a) =>
          row(
            rider,
            a,
            w,
            rider.name,
            mergeTagParts(r.riderTags, weaponPoisonTags(w)),
          ),
      ),
    );

  // Crew
  for (const c of fighters.filter((f) => f.role === "crew")) {
    rows.push(
      ...budgetRows(
        weaponsOrHand(c.weapons),
        c.a,
        (freeA, remaining, reserved) =>
          reserved ? splitA(freeA, remaining) : c.a,
        (w, a) =>
          row(c, a, w, c.name, mergeTagParts(r.crewTags, weaponPoisonTags(w))),
      ),
    );
  }

  // Detachments
  for (const d of r.detachments || [])
    for (const w of weaponsOrHand(d.weapons))
      rows.push(row(d, d.a, w, d.name, null));

  rows.push(
    ...mountRows(
      fighters.find((f) => f.role === "mount"),
      rider,
      apMod,
      woundsLeft,
    ),
  );
  return rows;
}

// Collects weapon row descriptors for an assigned character profile
/**
 * @param {import("../types").JoinedCharacterProfile} ch
 * @param {number} [apMod]
 */
function collectCharWeaponRows(ch, apMod = 0) {
  return [
    // their weapons all use their Attacks (no reserved split)
    ...ch.weapons.map((w) => buildWeaponRow(ch, ch.a, w, null, ch.tags, apMod)),
    ...mountRows(ch.mount, ch, apMod),
    // crew (ridden monsters, chariots)
    ...ch.crew.flatMap((c) =>
      weaponsOrHand(c.weapons).map((w) =>
        buildWeaponRow(
          c,
          c.a,
          w,
          c.name,
          mergeTagParts(ch.crewTags, weaponPoisonTags(w)),
          apMod,
        ),
      ),
    ),
  ];
}

/**
 * "+2 ▸ +5": the base value struck through, then the value with ranks. Just
 * the value when ranks don't change it.
 * @param {string} base
 * @param {string} withRanks
 */
function baseToModified(base, withRanks) {
  if (withRanks === base) return base;
  return `<span class="line-through opacity-60">${base}</span><span class="opacity-60 text-[9px] mx-0.5">▸</span>${withRanks}`;
}

const PILL =
  "shrink-0 rounded-full border px-2 py-px font-mono text-xs whitespace-nowrap";
const PILL_LABEL = "text-[9px] uppercase tracking-wide mr-1 opacity-80";

/**
 * The Leadership pill: base, and with ranks (Warband) when they raise it
 * @param {string} ld
 * @param {string | null} [withRanks]
 * @param {string} [title]
 */
function leadershipPill(ld, withRanks = null, title = "Leadership") {
  return `<span class="${PILL} border-wh-accent/40 bg-wh-accent/10 text-wh-accent" title="${title}"><span class="${PILL_LABEL} text-wh-accent-dim">Ld</span>${baseToModified(ld, withRanks ?? ld)}</span>`;
}

/**
 * T, W and defences; on unit cards, combat result and Leadership pills on
 * the right
 * @param {{ t: any, ld?: string | null, as?: any, mr?: any, ward?: any, regen?: any }} p
 * @param {any} w - Wounds, as shown
 * @param {import("../types").CombatCard | null} [card] - a unit's card
 * @param {{ line?: boolean }} [opts] - line: the rule under it
 */
function statRow(p, w, card = null, { line = true } = {}) {
  const { t, ld, as: as_, mr, ward, regen } = p;
  const ldTitle = card?.ldWithRanks
    ? "Leadership (Warband: + Rank Bonus; not for Restraint or an Impetuous charge test)"
    : "Leadership";
  const ldPill = ld ? leadershipPill(ld, card?.ldWithRanks, ldTitle) : "";
  return `<div class="flex items-center gap-2 flex-wrap mt-0.5 ${line ? "pb-1 border-b border-wh-border" : ""}">
      <span class="text-wh-text font-mono text-sm">T:${t}</span>
      <span class="text-wh-text font-mono text-sm">W:${w}</span>
      ${defenceBadges({ as: as_, ward, regen, mr })}
      <span class="ml-auto flex items-center gap-2">${ldPill}</span>
    </div>`;
}

/**
 * @param {import("../types").CombatCard} r
 * @returns {string}
 */
/**
 * "💥 Impact D3 | 🦶 Stomp 1" under the weapons
 * @param {any} impactHits
 * @param {any} [stomp]
 * @param {import("../types").CombatBody["troopHits"] | null} [troopHits]
 * @param {{ hostId?: string, owner?: string, impactS?: string | null, stompS?: string | null }} [opts]
 */
function impactStompLine(
  impactHits,
  stomp = null,
  troopHits = null,
  { hostId = "", owner = "", impactS = null, stompS = null } = {},
) {
  if (!stomp && !impactHits) return "";
  /** @param {string} rule @param {string} label */
  const ruleLink = (rule, label) => ruleLinkFor(rule, label, hostId, owner);
  // each opens its rule; its troop type's AP after it (Thunderstomp)
  /**
   * @param {string} icon
   * @param {string} label
   * @param {string} rule
   * @param {any} value
   * @param {string | null | undefined} ap
   * @param {string | null} s
   */
  const part = (icon, label, rule, value, ap, s) =>
    `${ruleLink(rule, `${icon} ${label} ${value}${s ? ` S${s}` : ""}`)}${
      ap && troopHits
        ? ` ${ruleLink(troopHits.rule, `AP${ap}${troopHits.note ? ` (${troopHits.note})` : ""}`)}`
        : ""
    }`;
  return `<div class="text-xs text-wh-phase-combat mt-0.5">${[
    impactHits
      ? part(
          "\u{1F4A5}",
          "Impact",
          "Impact Hits",
          impactHits,
          troopHits?.impactAp,
          impactS,
        )
      : "",
    stomp
      ? part(
          "\u{1F9B6}",
          "Stomp",
          "Stomp Attacks",
          stomp,
          troopHits?.stompAp,
          stompS,
        )
      : "",
  ]
    .filter(Boolean)
    .join(" | ")}</div>`;
}

/**
 * The rules the Impact and Stomp line shows, so their chips aren't repeated
 * @param {any} impactHits
 * @param {any} stomp
 * @param {any} troopHits
 */
const hitLines = (impactHits, stomp, troopHits) => [
  ...(impactHits ? ["Impact Hits"] : []),
  ...(stomp ? ["Stomp Attacks"] : []),
  ...((impactHits && troopHits?.impactAp) || (stomp && troopHits?.stompAp)
    ? [troopHits.rule]
    : []),
];

/**
 * A word that opens a rule (dotted underline): on a chip step the unit's
 * own chip for it ("Stomp Attacks (D3+1)"), else the rule; plain text if
 * the app has no text for it
 * @param {string} rule
 * @param {string} label
 * @param {string} hostId - the card's unit
 * @param {string} owner - whose rule
 * @param {string} [weapon] - the weapon it comes from, if only the weapon has it
 */
function ruleLinkFor(rule, label, hostId, owner, weapon = "") {
  /** @param {string} n */
  const base = (n) => normaliseRuleName(n).toLowerCase();
  const chip =
    // theirs, or their mount's (a Screaming Bell's Impact Hits)
    (getStepInfo()?.get(hostId) ?? []).find(
      (c) =>
        base(c.name) === base(rule) &&
        (c.units.includes(owner) || c.units.length > 0),
    ) ?? plainChip(rule, "", "", weapon);
  if (!chip) return label;
  registerChip(chip);
  // a magic item (a magic weapon's name, a banner) in the magic purple
  const look = chip.kind === "item" ? " text-purple-300" : "";
  return `<button type="button" data-info="${escapeAttr(chip.key)}" class="underline decoration-dotted underline-offset-3 hover:brightness-125${look}">${label}</button>`;
}

/**
 * A single model's Wounds once it has lost some: "1/3" (a war machine's
 * crew's, in combat)
 * @param {any} w
 * @param {import("../types").Casualties} [c]
 */
function woundsLabel(w, c) {
  // a war machine fights with its crew's profile: their Wounds
  if (c?.kind !== "wounds") return w;
  const { left, max, lost } = c.crew ?? c;
  if (!lost) return w;
  return woundsFraction(left, max);
}

/**
 * Wounds left of max: "3/5"
 * @param {number} left
 * @param {number} max
 */
const woundsFraction = (left, max) =>
  `<span class="text-wh-red">${left}</span><span class="text-wh-muted">/${max}</span>`;

/**
 * Whose Ld units may use besides their own, for this render: chips on the
 * General's and BSB's cards, icons by every card's Ld
 * @type {import("../types").LeadershipAids}
 */
let aids = {
  general: null,
  bsb: null,
  vow: { ids: new Set(), lenders: new Map() },
  troll: null,
};

/** The vows whose bearer's Ld peasants may use (Peasantry) */
const vows = () => findRule("peasantry")?.ldFromRules ?? [];

/** A knight's great helm, for the vows (no emoji fits) */
const HELM = `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" class="inline-block align-[-2px]"><path fill="currentColor" d="M3 6.5C3 3.5 5.2 1.5 8 1.5s5 2 5 5V14a.5.5 0 0 1-.5.5h-9A.5.5 0 0 1 3 14V6.5Zm1.5 1.5v1.2h7V8h-7Zm3 2.4V13h1v-2.6h-1Z"/></svg>`;

/**
 * The helm after a vow-bearer's name: opens their vow
 * @param {import("../types").Unit} unit
 */
function vowIcon(unit) {
  if (!aids.vow.ids.has(unit.id)) return "";
  // the vow it keeps: a Grail Vow, not the Knight's Vow it replaces
  const name = rulesOf(unit).find(
    (r) => r.id && vows().includes(r.id),
  )?.displayName;
  if (!name) return "";
  return `<span class="ml-1 text-wh-accent">${ruleIcon(name, HELM, `${name}: peasants within 6" may use this model's Ld`, plainLabel(unit))}</span>`;
}

/**
 * The General's and BSB's ids (alive or not), for their tags and edges
 * @type {{ general: string, bsb: string, wizards: Set<string> }}
 */
let roles = { general: "", bsb: "", wizards: new Set() };

/**
 * GENERAL / BSB tags for a name
 * @param {string} id
 */
function roleTagsFor(id) {
  if (!id) return "";
  const unit = cardUnits.get(id);
  return (
    roleTags({
      isGeneral: id === roles.general,
      isBSB: id === roles.bsb,
      isCaster: roles.wizards.has(id),
    }) + (unit ? vowIcon(unit) : "")
  );
}

/**
 * The army's units by id, for the cards being drawn (their vows)
 * @type {Map<string, import("../types").Unit>}
 */
let cardUnits = new Map();

/**
 * The effects in play, read once per render
 * @type {import("./effects.js").ActiveEffect[]}
 */
let effectsNow = [];
/** @param {string[]} ids */
const effectsFor = (ids) => effectsNow.filter((e) => ids.includes(e.unitId));

/**
 * A name's role icons and vow helm. The General's and BSB's say what they
 * give (Inspiring Presence, Hold Your Ground) and open its rule, while
 * they can give it.
 * @param {import("../types").Unit | undefined} unit
 */
function nameIcons(unit) {
  const { others, chips } = nameParts(unit);
  /** @param {(typeof chips)[number]} c */
  const link = (c) => {
    registerChip(c.chip);
    return `<button type="button" data-info="${c.chip.key}" class="ml-1 text-xs font-semibold ${c.colour} whitespace-nowrap hover:brightness-125">${c.icon} ${c.chip.name}</button>`;
  };
  const roles = chips.filter((c) => c.role);
  const rest = chips.filter((c) => !c.role);
  return roles.map(link).join("") + others + rest.map(link).join("");
}

/**
 * A unit's role icons, and the aids it lends (the General's, the BSB's, a
 * vow, a Troll's) as chips
 * @param {import("../types").Unit | undefined} unit
 * @returns {{ icons: string, others: string, chips: { chip: import("../types").Chip, icon: string, colour: string, role: boolean }[] }}
 *   icons: every role icon (for a row, whose chips carry none); others:
 *   the icons no aid chip stands for
 */
function nameParts(unit) {
  if (!unit) return { icons: "", others: "", chips: [] };
  const { general, bsb } = aids;
  const isGeneral = general?.id === unit.id;
  const isBSB = bsb?.id === unit.id;
  const vowChip = aids.vow.lenders.get(unit.id);
  /** @type {{ chip: import("../types").Chip, icon: string, colour: string, role: boolean }[]} */
  const chips = [];
  if (isGeneral)
    chips.push({
      chip: general.chip,
      icon: "\u{1F451}",
      colour: "text-wh-accent",
      role: true,
    });
  if (isBSB)
    chips.push({
      chip: bsb.chip,
      icon: "\u{1F6A9}",
      colour: "text-wh-red",
      role: true,
    });
  if (vowChip)
    chips.push({
      chip: vowChip,
      icon: HELM,
      colour: "text-wh-accent",
      role: false,
    });
  if (aids.troll?.id === unit.id)
    chips.push({
      chip: aids.troll.chip,
      icon: "\u{1F9CC}",
      colour: "text-wh-text",
      role: false,
    });
  const others =
    roleIcons({
      ...unit,
      isGeneral: unit.isGeneral && !isGeneral,
      isBSB: unit.isBSB && !isBSB,
    }) + (vowChip ? "" : vowIcon(unit));
  return {
    // a vow's helm and the Troll aid's 🧌 mark their lenders, as 👑 and
    // 🚩 do theirs
    icons:
      roleIcons(unit) +
      (vowChip
        ? ` <span class="text-wh-accent">${HELM}</span>`
        : vowIcon(unit)) +
      (aids.troll?.id === unit.id ? " \u{1F9CC}" : ""),
    others,
    chips,
  };
}

/**
 * What every panel here reads while it draws: the Ld aids, Troll units,
 * units by id and the effects in play
 * @param {import("../types").Army} army
 * @param {ReturnType<typeof buildCombatLeadershipData>} [lead]
 */
function prepareRender(army, lead) {
  aids = buildLeadershipAids(army, lead);
  cardUnits = new Map(army.units.map((u) => [u.id, u]));
  effectsNow = activeEffects();
}

/**
 * The chip a word on a card opens: on a chip step the unit's own chip for
 * it ("Stomp Attacks (D3+1)"), else the rule's; null if the app has no
 * text for it
 * @param {string} rule
 * @param {string} hostId - the card's unit
 * @param {string} owner - whose rule
 * @param {string} [weapon] - the weapon it comes from, if only the weapon has it
 * @returns {import("../types").Chip | null}
 */
function ruleChipFor(rule, hostId, owner, weapon = "") {
  /** @param {string} n */
  const base = (n) => normaliseRuleName(n).toLowerCase();
  return (
    // theirs, or their mount's (a Screaming Bell's Impact Hits)
    (getStepInfo()?.get(hostId) ?? []).find(
      (c) =>
        base(c.name) === base(rule) &&
        (c.units.includes(owner) || c.units.length > 0),
    ) ??
    plainChip(rule, "", "", weapon) ??
    null
  );
}

/**
 * A combat weapon's rules: on a chip step, the ones the app knows are
 * chips that open (Armour Bane, Multiple Wounds); notes ("Charge turn
 * only") stay as text
 * @param {string} rules - "Armour Bane (1), Charge turn only"
 * @returns {{ chips: import("../types").Chip[], notes: string[] }}
 */
function weaponRules(rules) {
  if (!getStepInfo()) return { chips: [], notes: [rules] };
  // split on commas outside brackets ("Multiple Wounds (D3, …)" stays whole)
  const parts = rules
    .split(/[,.]\s+(?![^()]*\))/)
    .map((p) => p.trim().replace(/\.$/, ""))
    .filter(Boolean);
  /** @type {import("../types").Chip[]} */
  const chips = [];
  /** @type {string[]} */
  const notes = [];
  for (const part of parts) {
    const chip = plainChip(part, "");
    if (chip) chips.push({ ...chip, name: part });
    else notes.push(part);
  }
  return { chips, notes };
}

/**
 * A card's weapons as lines: I, A, WS, S, AP, then the name (opening its
 * rule); a model's or mount's name above its profiles; its attack rules
 * (Magical, Poisoned) and other rules as chips under it
 * @param {WeaponRow[]} rows
 * @param {string} hostId - the card's unit
 * @param {string} owner - whose weapons
 * @returns {import("../types").WeaponLine[]}
 */
function weaponLinesOf(rows, hostId, owner) {
  /** @type {string | null | undefined} */
  let label;
  return rows.map((row) => {
    const shownLabel = row.label !== label ? row.label : null;
    label = row.label;
    const who = row.label ?? owner;
    const { inline = "", rules: attackRules = [] } = row.tags ?? {};
    const attack = /** @type {string[]} */ (attackRules)
      .map((rule) => ruleChipFor(rule, hostId, who, row.name))
      .filter((c) => c !== null)
      // under its weapon, just the rule's name (not "… (X and Y only)")
      .map((c) => ({ ...c, name: normaliseRuleName(c.name) }));
    const { chips, notes } = row.rules
      ? weaponRules(row.rules)
      : { chips: [], notes: [] };
    return {
      ...(shownLabel ? { label: shownLabel } : {}),
      cells: [
        { text: `I${row.i}`, tint: /** @type {const} */ ("combat") },
        { text: `A${row.displayA}`, tint: /** @type {const} */ ("combat") },
        { text: row.ws === null ? "Auto" : `WS${row.ws}`, tint: "muted" },
        { text: `S${row.displayS}`, tint: "muted" },
        { text: row.ap !== "—" ? `AP${row.ap}` : "-", tint: "muted" },
      ],
      name: `${ruleLinkFor(row.name, row.name, hostId, who)}${inline}`,
      chips: [...attack, ...chips],
      ...(notes.length
        ? {
            notes: [
              { text: notes.join(", "), tint: /** @type {const} */ ("muted") },
            ],
          }
        : {}),
    };
  });
}

/**
 * The combat result pill: the static bonus, and with the unit's Rank
 * Bonus when it has one; tapped, the sum
 * @param {import("../types").CombatCard} card
 * @returns {import("../types").Pill | null}
 */
function crPill(card) {
  const cr = card.combatResult;
  if (!cr) return null;
  const ranks = card.formation?.bonus ?? 0;
  const lance = card.formation?.lanceBonus ?? 0;
  /** @type {[string, number][]} */
  const parts = [
    ...(ranks ? /** @type {[string, number][]} */ ([["Ranks", ranks]]) : []),
    ...(lance ? /** @type {[string, number][]} */ ([["Lance", 1]]) : []),
    ...cr.bonuses.map((b) => {
      const m = b.match(/^(.*) \+(\d+)$/);
      return /** @type {[string, number]} */ (
        m ? [m[1], Number(m[2])] : [b, 0]
      );
    }),
  ];
  const withRanks = cr.total + ranks + lance;
  if (withRanks <= 0) return null;
  const name = card.unitName;
  /** @type {import("../types").Chip} */
  const chip = {
    key: `cr:${card.unitId ?? name}`,
    name: `${name}: +${withRanks}`,
    kind: "summary",
    text: "Counted on the card, before the fight:",
    table: {
      resultLabel: "Bonus",
      effectLabel: "Points",
      rows: [
        ...parts.map(([what, n]) => ({ result: what, effect: `+${n}` })),
        {
          result: "<strong>Total</strong>",
          effect: `<strong>+${withRanks}</strong>`,
        },
      ],
    },
    note: `<p class="text-wh-muted">Add in the fight:</p>
      <ul class="list-disc ml-5 text-wh-muted">
        <li>each unsaved wound caused (a Stand &amp; Shoot reaction's too)</li>
        <li>+1 fighting the enemy's flank, +2 its rear</li>
        <li>+1 fighting from higher ground</li>
        <li>overkill in a challenge, up to +5</li>
      </ul>${cr.musician ? `<p class="mt-2">\u{1F3BA} Musician: in a draw, +1 (cancelled by a musician on their side).</p>` : ""}`,
    units: [],
    inline: false,
  };
  registerChip(chip);
  return {
    label: "CR",
    value: `+${withRanks}`,
    ...(withRanks !== cr.total ? { was: `+${cr.total}` } : {}),
    tint: "combat",
    title: "Combat result: tap for the sum",
    info: chip.key,
    data: { cr: "" },
  };
}

/**
 * The Leadership pill: base, and with ranks (Warband) when they raise it
 * @param {string} ld
 * @param {string | null} [withRanks]
 * @returns {import("../types").Pill}
 */
function ldPill(ld, withRanks = null) {
  return {
    label: "Ld",
    value: withRanks ?? ld,
    ...(withRanks && withRanks !== ld ? { was: ld } : {}),
    tint: "accent",
    title: withRanks
      ? "Leadership (Warband: + Rank Bonus; not for Restraint or an Impetuous charge test)"
      : "Leadership",
  };
}

/**
 * T, W and defences, with points and Unit Strength on the right
 * @param {{ t: any, as?: any, mr?: any, ward?: any, regen?: any, points?: any }} p
 * @param {any} w - Wounds, as shown
 * @param {string | number | null} [us] - a unit's Unit Strength
 * @returns {import("../types").Line}
 */
function defenceLine(p, w, us = null) {
  return {
    text: `<span class="flex justify-between items-baseline gap-2"><span class="flex items-center gap-2 flex-wrap"><span class="font-mono text-sm">T:${p.t}</span><span class="font-mono text-sm">W:${w}</span>${defenceBadges(p)}</span><span class="shrink-0 text-wh-muted text-[10px] font-mono">${p.points}pts${us != null ? ` · US:${us}` : ""}</span></span>`,
  };
}

/**
 * A unit's command group: its champions, standard and musician, each
 * opening its rule; a lost standard struck through
 * @param {import("../types").CombatCard} card
 * @param {string} owner
 * @returns {import("../types").Line | null}
 */
function commandLineOf(card, owner) {
  const c = card.command;
  if (!c || (!c.champions.length && !c.standard && !c.musician)) return null;
  /**
   * @param {string} rule
   * @param {string} label
   * @param {string} [extra] - classes
   */
  const link = (rule, label, extra = "") => {
    const chip = plainChip(rule, owner);
    if (!chip) return `<span class="${extra}">${label}</span>`;
    registerChip(chip);
    return `<button type="button" data-info="${escapeAttr(chip.key)}" class="text-wh-text underline decoration-dotted underline-offset-3 hover:brightness-125 ${extra}">${label}</button>`;
  };
  return {
    lead: "Command",
    tint: "muted",
    // data-command: for finding it
    text: `<span data-command>${[
      ...c.champions.map((n) => link("Champion", `\u{1F3C6} ${n}`)),
      ...(c.standard
        ? [
            link(
              "Standard Bearer",
              "⚑ Standard",
              c.standard.lost ? "line-through opacity-60" : "",
            ),
          ]
        : []),
      // in combat, a musician's rule is Onwards to Victory!
      ...(c.musician
        ? [link("Onwards to Victory!", "\u{1F3BA} Musician")]
        : []),
    ].join(" · ")}</span>`,
  };
}

/**
 * A card's banners: each a line opening it, with what it does
 * @param {import("../types").CombatCard} r
 * @param {string} owner
 * @returns {import("../types").Line[]}
 */
function bannerLines(r, owner) {
  return (r.bannerNames || []).map((name) => {
    const label = r.bannerLabels?.[name];
    return {
      lead: "Banner",
      tint: "accent",
      text: `${ruleLinkFor(name, name, r.unitId ?? "", owner)}${label ? ` <span class="text-[10px] text-wh-accent-dim">${label}</span>` : ""}`,
    };
  });
}

/**
 * What the General, BSB, a vow or a Troll lends, under their stats
 * (tapped, the rule); nothing while they're dead or fleeing
 * @param {string} id
 * @returns {import("../types").Line[]}
 */
function aidLinesOf(id) {
  const { general, bsb, vow, troll } = aids;
  const vowChip = vow.lenders.get(id);
  /**
   * @param {import("../types").Chip} chip
   * @param {string} icon
   * @param {import("../types").Tint | undefined} tint
   * @param {string} text
   * @returns {import("../types").Line}
   */
  const line = (chip, icon, tint, text) => {
    registerChip(chip);
    return {
      icon,
      lead: chip.name,
      text,
      info: chip.key,
      ...(tint ? { tint } : {}),
    };
  };
  return [
    ...(vowChip
      ? [
          line(
            vowChip,
            `<span class="text-wh-accent">${HELM}</span>`,
            "accent",
            `Peasantry units within 6" may use this model's Ld`,
          ),
        ]
      : []),
    ...(troll && troll.id === id
      ? [
          line(
            troll.chip,
            "\u{1F9CC}",
            undefined,
            "Troll units within Command range may use this model's Ld",
          ),
        ]
      : []),
    ...(general && general.id === id
      ? [
          line(
            general.chip,
            "\u{1F451}",
            "accent",
            `units within ${general.range}" may use Ld ${general.ld ?? "—"}`,
          ),
        ]
      : []),
    ...(bsb && bsb.id === id
      ? [
          line(
            bsb.chip,
            "\u{1F6A9}",
            "combat",
            `units within ${bsb.range}" may re-roll Break tests`,
          ),
        ]
      : []),
  ];
}

/**
 * One-use items (Charmed Shield…) on a card: each a line
 * @param {import("../types").ResolvedMagicItem[]} [items]
 * @returns {import("../types").Line[]}
 */
function singleUseLines(items = []) {
  return items.map((item) => {
    const chip = getStepInfo() ? plainChip(item.name, "") : null;
    // the small shield only: no armour chip's own (bigger) icon too
    const name = chip
      ? renderChip({
          ...chip,
          itemType: undefined,
          name: `\u{1F6E1} ${item.name}`,
        })
      : `<span class="text-wh-accent">\u{1F6E1} ${item.name}</span>`;
    return {
      text: `${name}${item.singleUseWard ? ` <span class="text-purple-400 font-mono">\u{1F9FF}Ward:${item.singleUseWard}</span>` : ""} <span class="text-wh-muted">(single use)</span>`,
    };
  });
}

/**
 * Bretonnia: the unit's Blessing of the Lady. Having it: tap when it's
 * lost (it fled, or a character refused a challenge). Lost: tap to undo.
 * Exiles, not yet earned: tap when it's earned (Reclaimed Glory).
 * @param {import("../types").BlessingState | null | undefined} blessing
 * @param {string} [unitId]
 * @returns {import("../types").Control | null}
 */
export function blessingControl(blessing, unitId) {
  if (!blessing || !unitId) return null;
  const action = blessing.has ? "lose" : blessing.lost ? "restore" : "gain";
  return {
    label: "✝ Blessing of the Lady",
    data: { blessingUnit: unitId, blessingAction: action },
    pressed: blessing.has,
    look: blessing.has ? "on" : blessing.lost ? "lost" : "pending",
    title: {
      lose: "Tap when lost: the unit flees, or a character refuses a challenge",
      restore: "Lost. Tap to undo",
      gain: "Reclaimed Glory: tap when earned (an overrun, contact with a fleeing enemy in a charge or pursuit, or a character killing an enemy character in a challenge)",
    }[action],
    ...(blessing.lost
      ? { note: "lost" }
      : !blessing.has
        ? { note: "not yet earned (Reclaimed Glory)" }
        : {}),
  };
}

/**
 * A unit's formation: a switch of those it may adopt (Open Order |
 * Skirmish); its ranks and Rank Bonus as a line (a single formation opens
 * its rule there); Blunted and Disrupted
 * @param {import("../types").CombatCard} card
 * @returns {{ controls: import("../types").Control[], lines: import("../types").Line[] }}
 */
function formationParts(card) {
  const now = card.formationNow;
  const f = card.formation;
  const options = card.formationOptions ?? [];
  /** @type {import("../types").Control[]} */
  const controls =
    now && options.length >= 2
      ? options.map((o) => ({
          label: FORMATION_NAMES[o],
          data: { formationMode: o, unit: card.unitId ?? "" },
          pressed: o === now,
          look: /** @type {const} */ ("good"),
        }))
      : [];
  const named =
    now && options.length < 2
      ? `${ruleLinkFor(FORMATION_RULE[now], FORMATION_NAMES[now], card.unitId ?? "", card.unitName ?? "")} · `
      : "";
  /** @type {import("../types").Line[]} */
  const lines = [];
  if (!f) {
    if (named || now === "skirmish")
      lines.push({
        tint: "muted",
        text: `${named}${now === "skirmish" ? "no Rank Bonus" : ""}`.replace(
          / · $/,
          "",
        ),
      });
    return { controls, lines };
  }
  lines.push({
    tint: "muted",
    text: `${named}${
      f.disrupted
        ? "Disrupted: no Rank Bonus"
        : f.mode === "lance"
          ? `Lance ${f.rankSizes.join("·")} · Ranks +${f.bonus}${f.lanceBonus ? " · Lance +1" : ""}`
          : `${f.blunted ? "Blunted: " : ""}${f.width} wide × ${f.ranks} · Ranks +${f.bonus}`
    }`,
  });
  // a Lance that's flanked or fails to make contact is blunted
  if (f.canLance && (f.mode === "lance" || f.blunted))
    controls.push({
      label: "Blunted",
      data: {
        bluntedUnit: card.unitId ?? "",
        reformWidth: String(f.completeRanks),
      },
      pressed: f.blunted,
      title: `Reforms into Close Order, ${f.completeRanks} wide`,
    });
  if (f.mode === "ranks")
    controls.push({
      label: "Disrupted",
      data: { disruptedUnit: card.unitId ?? "" },
      pressed: f.disrupted,
    });
  if (!f.disrupted && f.casualtiesBeforeDrop === 0)
    lines.push({ text: "Next casualty loses a rank", tint: "combat" });
  return { controls, lines };
}

/**
 * The controls band: casualties, the Blessing, the formation
 * @param {string | undefined} id
 * @param {import("../types").Casualties | null | undefined} casualties
 * @param {import("../types").BlessingState | null | undefined} blessing
 * @param {{ character?: boolean, formation?: ReturnType<typeof formationParts> }} [opts]
 * @returns {import("../types").Band[]}
 */
function controlsBand(
  id,
  casualties,
  blessing,
  { character = false, formation } = {},
) {
  const c =
    casualties && id
      ? casualtyBand(
          id,
          casualties,
          character ? { character: true } : { context: "combat" },
        )
      : null;
  const bless = blessingControl(blessing, id);
  const controls = [
    ...(c?.controls ?? []),
    ...(bless ? [bless] : []),
    ...(formation?.controls ?? []),
  ];
  const lines = [...(formation?.lines ?? []), ...(c?.lines ?? [])];
  if (!c && !controls.length && !lines.length) return [];
  return [{ kind: "controls", counters: c?.counters ?? [], controls, lines }];
}

/**
 * A caster's spells on its card: its Level, its spells, and a Wizard's
 * Miscast table folded under them
 * @param {import("../types").CombatSpell[]} [spells]
 * @param {{ name: string, text: string }[]} [extras]
 * @param {string} [unitId]
 * @returns {import("../types").Band[]}
 */
function spellBands(spells = [], extras = [], unitId = "") {
  if (spells.length === 0) return [];
  const unit = cardUnits.get(unitId);
  const level = unit?.wizardLevel;
  return [
    ...(level
      ? [
          {
            kind: /** @type {const} */ ("lines"),
            lines: [
              {
                text: `Level ${level} · ${wizardryText(unit)}`,
                tint: /** @type {const} */ ("magic"),
              },
            ],
          },
        ]
      : []),
    {
      kind: "entries",
      entries: [
        ...spells.map((s) => spellEntry(s, null)),
        ...extras.map((e) => ({
          title: e.name,
          icon: "✦",
          detail: e.text,
          chips: [],
          controls: [],
        })),
      ],
    },
    // a Wizard's own spells can miscast
    ...(spells.some((s) => !s.bound) ? [miscastBand()] : []),
  ];
}

/**
 * On a chip step (your Choose & Fight): a model's rules and items as
 * chips, plus any other rule it has at this step; elsewhere its rules as
 * text
 * @param {string | undefined} hostId - the card's unit
 * @param {string} owner - the unit or joined character's name
 * @param {string[]} ruleNames
 * @param {string[]} itemNames
 * @param {string[]} ownLines - shown elsewhere on the card (single use,
 *   Impact and Stomp, the formation, weapons and banners)
 * @param {string[]} linked - names the card shows as links of their own
 * @param {string} [label]
 * @returns {import("../types").Band[]}
 */
function rulesBands(
  hostId,
  owner,
  ruleNames,
  itemNames,
  ownLines,
  linked,
  label = owner,
) {
  const info = getStepInfo();
  if (!info || !hostId) {
    const rest = without(ruleNames, linked);
    return rest.length
      ? [{ kind: "lines", lines: [{ text: rest.join(", "), tint: "accent" }] }]
      : [];
  }
  cover(hostId);
  const mine = (info.get(hostId) ?? []).filter((c) => c.units.includes(owner));
  const named = chipsForNames(mine, [...ruleNames, ...itemNames], (name) =>
    plainChip(name, owner, label),
  );
  const shown = new Set(named.map((c) => c.key));
  /** @param {string} n */
  const base = (n) => normaliseRuleName(n).toLowerCase();
  const elsewhere = new Set(ownLines.map(base));
  const chips = [...named, ...mine.filter((c) => !shown.has(c.key))].filter(
    (c) => !elsewhere.has(base(c.name)),
  );
  return chips.length ? [{ kind: "chips", chips }] : [];
}

/**
 * A card's last lines: Strength changes that only sometimes apply, and
 * its items as text (a chip step shows them as chips)
 * @param {import("../types").CombatCard} r
 * @param {string[]} linked
 * @returns {import("../types").Band[]}
 */
function footerBands(r, linked) {
  const banners = new Set(r.bannerNames || []);
  const items = getStepInfo() ? [] : without(r.itemNames ?? [], linked);
  /** @type {import("../types").Line[]} */
  const lines = [
    ...(r.conditionalStrengthMods || [])
      .filter((m) => !banners.has(m.source))
      .map((m) => ({
        text: `* ${m.source}`,
        tint: /** @type {const} */ ("muted"),
      })),
    ...(items.length
      ? [{ text: items.join(", "), tint: /** @type {const} */ ("muted") }]
      : []),
  ];
  return lines.length ? [{ kind: "lines", lines }] : [];
}

/**
 * A joined character's row on its unit's card
 * @param {import("../types").JoinedCharacterProfile} ch
 * @param {number} apMod
 * @param {string} hostId - the unit it has joined
 * @returns {import("../types").RowView}
 */
export function charRow(ch, apMod, hostId) {
  const rows = collectCharWeaponRows(ch, apMod);
  const linked = linkedNames(rows);
  const hits = impactStompLine(ch.impactHits, null, ch.troopHits, {
    hostId,
    owner: ch.name,
    impactS: ch.impactS,
  });
  const items = getStepInfo() ? [] : without(ch.itemNames ?? [], linked);
  return {
    unitId: ch.id ?? `char:${ch.name}`,
    name: ch.name,
    icons: roleTagsFor(ch.id ?? ""),
    pills: ch.ld ? [ldPill(ch.ld)] : [],
    lines: [
      defenceLine(ch, woundsLabel(ch.w, ch.casualties)),
      ...aidLinesOf(ch.id ?? ""),
      ...singleUseLines(ch.singleUseItems),
    ],
    chips: [],
    bands: [
      ...effectsBand([ch.id ?? ""]),
      ...controlsBand(ch.id, ch.casualties, ch.blessing, { character: true }),
      {
        kind: "weapons",
        weapons: weaponLinesOf(rows, hostId, ch.name),
        ...(hits
          ? { lines: [{ text: hits, tint: /** @type {const} */ ("combat") }] }
          : {}),
      },
      ...rulesBands(
        hostId,
        ch.name,
        ch.combatRules,
        ch.itemNames || [],
        [
          ...(ch.singleUseItems || []).map((i) => i.name),
          ...hitLines(ch.impactHits, null, ch.troopHits),
          // a joined character is in its unit's formation
          ...FORMATION_RULES,
          ...linked,
        ],
        linked,
      ),
      ...spellBands(ch.spells, ch.castingExtras, ch.id),
      ...(items.length
        ? [
            {
              kind: /** @type {const} */ ("lines"),
              lines: [
                {
                  text: items.join(", "),
                  tint: /** @type {const} */ ("muted"),
                },
              ],
            },
          ]
        : []),
    ],
    joined: [],
    ...(ch.casualties?.destroyed ? { struck: true } : {}),
  };
}

/** @param {string[]} ids @returns {import("../types").Band[]} */
const effectsBand = (ids) => {
  const effects = effectsFor(ids);
  return effects.length ? [{ kind: "effects", effects }] : [];
};

/**
 * One unit's combat card: its head (name, CR and Ld, defences, command,
 * what it lends, banners), its controls, weapons and rules, then any
 * joined characters
 * @param {import("../types").CombatCard} r
 * @returns {import("../types").RowView}
 */
export function cardRow(r) {
  const rows = collectWeaponRows(r);
  const linked = linkedNames(rows, r.bannerNames);
  const owner = plainLabel({
    name: r.unitName,
    strength: r.strength,
    customName: r.customName,
  });
  const command = commandLineOf(r, owner);
  const cr = crPill(r);
  const hits = impactStompLine(r.impactHits, r.stomp, r.troopHits, {
    hostId: r.unitId,
    owner: r.unitName,
    impactS: r.impactS,
    stompS: r.stompS,
  });
  return {
    unitId: r.unitId ?? `card:${r.unitName}`,
    ...unitNameParts({
      name: r.unitName,
      strength: r.strength,
      merged: r.merged,
      mount: r.mount,
      customName: r.customName,
    }),
    icons: roleTagsFor(r.unitId ?? ""),
    pills: [
      ...(cr ? [cr] : []),
      ...(r.ld ? [ldPill(r.ld, r.ldWithRanks)] : []),
    ],
    lines: [
      defenceLine(r, woundsLabel(r.w, r.casualties), r.unitStrength),
      ...(command ? [command] : []),
      ...aidLinesOf(r.unitId ?? ""),
      ...bannerLines(r, owner),
      ...singleUseLines(r.singleUseItems),
    ],
    chips: [],
    bands: [
      ...effectsBand([r.unitId ?? ""]),
      ...controlsBand(r.unitId, r.casualties, r.blessing, {
        formation: formationParts(r),
      }),
      {
        kind: "weapons",
        weapons: weaponLinesOf(rows, r.unitId ?? "", owner),
        ...(hits
          ? { lines: [{ text: hits, tint: /** @type {const} */ ("combat") }] }
          : {}),
      },
      ...rulesBands(
        r.unitId,
        r.unitName,
        r.combatRules,
        r.itemNames,
        [
          ...(r.singleUseItems || []).map((i) => i.name),
          ...hitLines(r.impactHits, r.stomp, r.troopHits),
          // shown by the formation switch
          ...(r.formationNow ? FORMATION_RULES : []),
          ...linked,
        ],
        linked,
        owner,
      ),
      ...spellBands(r.spells, r.castingExtras, r.unitId),
      ...footerBands(r, linked),
    ],
    joined: (r.assignedCharProfiles || []).map((ch) =>
      charRow(ch, r.apMod, r.unitId ?? ""),
    ),
    ...(r.casualties?.destroyed ? { struck: true } : {}),
  };
}

/**
 * The Combat Units panel: a card per unit, its spells under whoever casts
 * them (a Wizard's Miscast table under their spells)
 * @param {import("../types").Army} army
 * @returns {import("../types").PanelView | null}
 */
export function combatView(army) {
  prepareRender(army);
  roles = {
    general: army.units.find((u) => u.isGeneral)?.id ?? "",
    bsb: army.units.find((u) => u.isBSB)?.id ?? "",
    // Wizards have a Level of Wizardry (not a Bastiladon's Bound spells)
    wizards: new Set(
      army.units
        .filter((u) => u.isCaster && u.wizardLevel !== null)
        .map((u) => u.id),
    ),
  };
  const cards = buildCombatEntries(army);
  if (cards.length === 0) return null;
  return { colour: "combat", title: "Combat Units", rows: cards.map(cardRow) };
}

/** @param {import("../types").Army} army */
export const renderCombatWeaponsContext = (army) =>
  renderPanel(combatView(army));

/**
 * @param {import("../types").Army} army
 * @param {string} [title]
 * @returns {import("../types").PanelView | null}
 * @param {{ rally?: boolean }} [opts] - rally: a Rally list (a musician
 *   adds +1)
 */
export function leadershipView(
  army,
  title = "Break Test",
  { rally = false } = {},
) {
  const lead = buildCombatLeadershipData(army);
  const { rows } = lead;
  if (rows.length === 0) return null;
  // the General's and BSB's aids by each Ld, as on the combat cards
  prepareRender(army, lead);
  return {
    colour: "phase",
    title,
    rows: rows.map((r) => {
      const unit = cardUnits.get(r.id);
      const { icons, chips: aidChips } = nameParts(unit);
      const ld = parseInt(r.ld);
      const withMusician =
        rally && r.hasMusician && ld < 10 ? String(Math.min(10, ld + 1)) : null;
      const musician =
        rally && r.hasMusician
          ? ` ${ruleIcon("Steadying Rhythm", "\u{1F3BA}", "Musician: Steadying Rhythm (+1 Ld to rally)", plainLabel(r))}`
          : "";
      const aidKeys = new Set(aidChips.map((c) => c.chip.key));
      return {
        unitId: r.id,
        ...unitNameParts(r),
        icons: icons + musician,
        pills: [
          withMusician
            ? {
                label: "Ld",
                value: withMusician,
                was: r.ld,
                tint: "accent",
                title: "Leadership to rally (musician's Steadying Rhythm: +1)",
              }
            : {
                label: "Ld",
                value: `${r.ld}${!rally && r.ldAlt ? `/${r.ldAlt}` : ""}`,
                tint: "accent",
                title: "Leadership",
              },
        ],
        lines: [],
        chips: [
          ...aidChips.map((c) => c.chip),
          ...(r.id
            ? takeUnitChips(r.id, { skip: (c) => aidKeys.has(c.key) })
            : []),
        ],
        bands: [],
        joined: (r.charIds ?? [])
          .map((id) => cardUnits.get(id))
          .filter((c) => c !== undefined)
          .map((c) => {
            // a joined General's or BSB's aid shows with them
            const parts = nameParts(c);
            return {
              ...joinedRow(c),
              icons: parts.icons,
              chips: parts.chips.map((a) => a.chip),
            };
          }),
      };
    }),
  };
}

/**
 * Leadership: Rally (with a musician's +1) or Break Test
 * @param {import("../types").Army} army
 * @param {string} [title]
 * @param {{ rally?: boolean }} [opts]
 */
export const renderCombatLeadershipContext = (army, title, opts) =>
  renderPanel(leadershipView(army, title, opts));

/**
 * Look Out, Sir! on a joined character's line: 2+ (⟳ a re-roll), or
 * greyed out with why not
 * @param {import("../types").LookOutSir | null | undefined} los
 * @returns {string}
 */
export function lookOutSirBadge(los) {
  if (!los) return "";
  if (!los.can)
    return `<span class="text-wh-muted opacity-60 font-mono text-xs line-through" title="Look Out, Sir!: ${los.reason}" data-look-out-sir="no">\u{1F64B}LOS</span><span class="text-wh-muted text-xs">${los.reason}</span>`;
  const reroll = los.reroll
    ? los.reroll === "once-per-turn"
      ? " \u27F3 once per turn"
      : " \u27F3"
    : "";
  const title = `Look Out, Sir!: a hit from their shooting or magic goes to the unit on a 2+${los.reroll ? ` (re-roll a failure${los.reroll === "once-per-turn" ? ", once per turn" : ""})` : ""}. Needs ${los.need}+ rank and file.`;
  return `<span class="text-amber-400 font-mono text-xs" title="${title}" data-look-out-sir="yes">\u{1F64B}LOS:2+${reroll}</span>`;
}

/**
 * @param {import("../types").Army} army
 * @returns {string}
 */
export function renderDefensiveStatsContext(
  army,
  { intro = "Record casualties from their shooting and magic here." } = {},
) {
  const rows = buildDefensiveStatsEntries(army);
  if (rows.length === 0) return "";
  // the Ld aids by each row (👑, 🚩, a vow's helm, 🧌), as on the cards
  prepareRender(army);
  /** @param {string | undefined} id */
  const unitOf = (id) => (id ? cardUnits.get(id) : undefined);

  // shot at: a war machine loses the machine's Wounds, not the crew's
  /**
   * @param {string} w
   * @param {import("../types").Casualties | undefined} c
   */
  const machineWounds = (w, c) =>
    c?.kind === "wounds" && c.lost ? woundsFraction(c.max - c.lost, c.max) : w;

  return panel(
    "phase",
    "Your Units",
    `
      <p class="text-xs text-wh-muted mb-2">${intro}</p>
      <div class="space-y-1">
        ${rows
          .map(
            (r) => `
          <div class="p-2 rounded bg-wh-card">
            <div class="${r.casualties?.destroyed ? "opacity-60" : ""}">
            <div class="flex items-center gap-2 flex-wrap text-sm">
              <span class="text-wh-text font-semibold">${unitLabel(r)}${nameIcons(unitOf(r.id))}</span>
              <span class="text-wh-muted font-mono text-xs">T:${r.t}</span>
              <span class="text-wh-muted font-mono text-xs">W:${machineWounds(r.w, r.casualties)}</span>
              ${defenceBadges(r)}
              ${r.hasEvasive ? '<span class="text-green-400 font-mono text-xs">\u{1F3C3}\u200D\u2640\uFE0FEvasive</span>' : ""}
              <span class="ml-auto flex items-center gap-2">${leadershipPill(r.ld, r.ldWithRanks, r.ldWithRanks ? "Leadership (Warband: + Rank Bonus)" : "Leadership")}</span>
            </div>
            ${r.id ? effectLines(effectsFor([r.id, ...(r.chars ?? []).map((c) => c.id)])) : ""}
            ${r.id ? stepUnitChips(r.id) : ""}
            ${r.casualties && r.id ? renderCasualtyControls(r.id, r.casualties, { context: "shooting" }) : ""}
            </div>
            ${(r.chars || [])
              .map(
                (c) => `
              <div class="text-sm mt-3">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-wh-muted font-semibold">${c.name}${c.mount ? ` (${c.mount})` : ""}${nameIcons(unitOf(c.id))}</span>
                  ${statRow(c, machineWounds(c.w, c.casualties), null, { line: false })}
                  ${c.casualties?.destroyed ? "" : lookOutSirBadge(c.lookOutSir)}
                </div>
                ${c.casualties && c.id ? renderCasualtyControls(c.id, c.casualties, { character: true, context: "shooting" }) : ""}
              </div>`,
              )
              .join("")}
          </div>
        `,
          )
          .join("")}
      </div>
  `,
  );
}
