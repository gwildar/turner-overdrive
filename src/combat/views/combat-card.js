/**
 * The Combat Units panel: a card per unit, with its weapons, command,
 * banners, controls, rules and spells, and its joined characters
 */
import { miscastBand } from "../../magic/views/miscast.js";
import { spellEntry } from "../../magic/rules/combat-spells.js";
import { casualtyBand } from "../../core/views/casualty-band.js";
import { getStepInfo, cover } from "../../core/views/chip-coverage.js";
import { chipsForNames, plainChip } from "../../core/rules/step-chips.js";
import { renderChip, registerChip, escapeAttr } from "../../widgets/chip.js";
import { normaliseRuleName } from "../../utils/rules.js";
import { plainLabel, unitNameParts } from "../../utils/unit-name.js";
import { renderPanel } from "../../widgets/render.js";
import { buildCombatEntries } from "../rules/combat-data.js";
import { wizardryText } from "../../magic/views/wizardry.js";
import { defenceBadges } from "./defence.js";
import {
  FORMATION_NAMES,
  FORMATION_RULE,
  FORMATION_RULES,
} from "../../core/rules/formations.js";
import {
  collectCharWeaponRows,
  collectWeaponRows,
  linkedNames,
  without,
} from "../rules/weapon-rows.js";
import { weaponLinesOf } from "./weapon-lines.js";
import { ruleLinkFor } from "../../core/views/rule-link.js";
import {
  aidLinesOf,
  cardContext,
  effectsBand,
  ldPill,
  roleTagsFor,
  woundsFraction,
} from "./card-context.js";

/**
 * @param {import("../../types").CombatCard} r
 * @returns {string}
 */
/**
 * "💥 Impact D3 | 🦶 Stomp 1" under the weapons
 * @param {any} impactHits
 * @param {any} [stomp]
 * @param {import("../../types").CombatBody["troopHits"] | null} [troopHits]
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
 * A single model's Wounds once it has lost some: "1/3" (a war machine's
 * crew's, in combat)
 * @param {any} w
 * @param {import("../../types").Casualties} [c]
 */
function woundsLabel(w, c) {
  // a war machine fights with its crew's profile: their Wounds
  if (c?.kind !== "wounds") return w;
  const { left, max, lost } = c.crew ?? c;
  if (!lost) return w;
  return woundsFraction(left, max);
}

/**
 * The combat result pill: the static bonus, and with the unit's Rank
 * Bonus when it has one; tapped, the sum
 * @param {import("../../types").CombatCard} card
 * @returns {import("../../types").Pill | null}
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
  /** @type {import("../../types").Chip} */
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
 * T, W and defences, with points and Unit Strength on the right
 * @param {{ t: any, as?: any, mr?: any, ward?: any, regen?: any, points?: any }} p
 * @param {any} w - Wounds, as shown
 * @param {string | number | null} [us] - a unit's Unit Strength
 * @returns {import("../../types").Line}
 */
function defenceLine(p, w, us = null) {
  return {
    text: `<span class="flex justify-between items-baseline gap-2"><span class="flex items-center gap-2 flex-wrap"><span class="font-mono text-sm">T:${p.t}</span><span class="font-mono text-sm">W:${w}</span>${defenceBadges(p)}</span><span class="shrink-0 text-wh-muted text-[10px] font-mono">${p.points}pts${us != null ? ` · US:${us}` : ""}</span></span>`,
  };
}

/**
 * A unit's command group: its champions, standard and musician, each
 * opening its rule (its banners are on a strip of their own). A lost
 * Standard strikes through the Standard.
 * @param {import("../../types").CombatCard} card
 * @param {string} owner
 * @returns {import("../../types").Line | null}
 */
function commandLineOf(card, owner) {
  const c = card.command;
  const lost = Boolean(
    card.command?.standard?.lost ?? card.casualties?.standardLost,
  );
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
  const parts = [
    ...(c?.champions ?? []).map((n) => link("Champion", `\u{1F3C6} ${n}`)),
    ...(c?.standard
      ? [
          link(
            "Standard Bearer",
            "\u2691 Standard",
            lost ? "line-through opacity-60" : "",
          ),
        ]
      : []),
    // in combat, a musician's rule is Onwards to Victory!
    ...(c?.musician ? [link("Onwards to Victory!", "\u{1F3BA} Musician")] : []),
  ];
  if (!parts.length) return null;
  return {
    lead: "Command",
    tint: "muted",
    // data-command: for finding it
    text: `<span data-command>${parts.join(" \u00B7 ")}</span>`,
  };
}

/**
 * Magic banners on a strip of their own: one line each, its chip then what
 * it does (its label, else its effect, cut short: tapped, the whole of it).
 * The unit's own first, struck through when its Standard is lost; then
 * those its joined characters carry (a BSB's), with the bearer.
 * @param {import("../../types").CombatCard} card
 * @param {string} owner
 * @returns {import("../../types").Band[]}
 */
function bannerBand(card, owner) {
  const lost = Boolean(
    card.command?.standard?.lost ?? card.casualties?.standardLost,
  );
  /**
   * @param {string} name
   * @param {string} by - whose chip it is
   * @param {Record<string, string> | undefined} labels
   * @param {boolean} struck
   * @param {string} [bearer]
   * @returns {import("../../types").Line}
   */
  const line = (name, by, labels, struck, bearer = "") => {
    const chip = plainChip(name, by);
    if (chip) registerChip(chip);
    const what = labels?.[name] ?? chip?.text ?? "";
    return {
      text: `<span class="flex items-baseline gap-2 whitespace-nowrap" data-banner><span class="shrink-0">${chip ? renderChip(chip, { struck, inLine: true }) : name}</span> ${bearer ? `<span class="shrink-0 text-wh-accent-dim">\u{1F6A9} ${bearer}</span> ` : ""}<span class="min-w-0 overflow-hidden text-ellipsis text-wh-muted">${what}</span></span>`,
    };
  };
  const lines = [
    ...(card.bannerNames || []).map((n) =>
      line(n, owner, card.bannerLabels, lost),
    ),
    ...(card.assignedCharProfiles || []).flatMap((ch) =>
      (ch.bannerNames || []).map((n) =>
        line(n, ch.name, ch.bannerLabels, false, ch.name),
      ),
    ),
  ];
  return lines.length
    ? [{ kind: "lines", lines, ground: /** @type {const} */ ("banner") }]
    : [];
}

/**
 * One-use items (Charmed Shield…) on a card: each a line
 * @param {import("../../types").ResolvedMagicItem[]} [items]
 * @returns {import("../../types").Line[]}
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
      text: `${name}${item.singleUseWard ? ` <span class="text-wh-ward font-mono">\u{1F9FF}Ward:${item.singleUseWard}</span>` : ""} <span class="text-wh-muted">(single use)</span>`,
    };
  });
}

/**
 * Bretonnia: the unit's Blessing of the Lady. Having it: tap when it's
 * lost (it fled, or a character refused a challenge). Lost: tap to undo.
 * Exiles, not yet earned: tap when it's earned (Reclaimed Glory).
 * @param {import("../../types").BlessingState | null | undefined} blessing
 * @param {string} [unitId]
 * @returns {import("../../types").Control | null}
 */
export function blessingControl(blessing, unitId) {
  if (!blessing || !unitId) return null;
  const action = blessing.has ? "lose" : blessing.lost ? "restore" : "gain";
  return {
    label: "✝ Blessing",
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
        ? { note: "not yet earned" }
        : {}),
  };
}

/**
 * A unit's formation: a switch of those it may adopt (Open Order |
 * Skirmish); its ranks and Rank Bonus as a line (a single formation opens
 * its rule there); Blunted and Disrupted
 * @param {import("../../types").CombatCard} card
 * @returns {{ controls: import("../../types").Control[], lines: import("../../types").Line[] }}
 */
function formationParts(card) {
  const now = card.formationNow;
  const f = card.formation;
  const options = card.formationOptions ?? [];
  /** @type {import("../../types").Control[]} */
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
  /** @type {import("../../types").Line[]} */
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
 * @param {import("../../types").Casualties | null | undefined} casualties
 * @param {import("../../types").BlessingState | null | undefined} blessing
 * @param {{ character?: boolean, formation?: ReturnType<typeof formationParts> }} [opts]
 * @returns {import("../../types").Band[]}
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
 * @param {import("./card-context.js").CardContext} ctx
 * @param {import("../../types").CombatSpell[]} [spells]
 * @param {{ name: string, text: string }[]} [extras]
 * @param {string} [unitId]
 * @returns {import("../../types").Band[]}
 */
function spellBands(ctx, spells = [], extras = [], unitId = "") {
  if (spells.length === 0) return [];
  const unit = ctx.units.get(unitId);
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
 * @returns {import("../../types").Band[]}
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
 * @param {import("../../types").CombatCard} r
 * @param {string[]} linked
 * @returns {import("../../types").Band[]}
 */
function footerBands(r, linked) {
  const banners = new Set(r.bannerNames || []);
  const items = getStepInfo() ? [] : without(r.itemNames ?? [], linked);
  /** @type {import("../../types").Line[]} */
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
 * @param {import("./card-context.js").CardContext} ctx
 * @param {import("../../types").JoinedCharacterProfile} ch
 * @param {number} apMod
 * @param {string} hostId - the unit it has joined
 * @returns {import("../../types").RowView}
 */
function charRow(ctx, ch, apMod, hostId) {
  const rows = collectCharWeaponRows(ch, apMod);
  // its banners are on its unit's banner strip: not among its rules
  const linked = linkedNames(rows, ch.bannerNames);
  const hits = impactStompLine(ch.impactHits, null, ch.troopHits, {
    hostId,
    owner: ch.name,
    impactS: ch.impactS,
  });
  const items = getStepInfo() ? [] : without(ch.itemNames ?? [], linked);
  return {
    unitId: ch.id ?? `char:${ch.name}`,
    name: ch.name,
    icons: roleTagsFor(ctx, ch.id ?? ""),
    pills: ch.ld ? [ldPill(ch.ld)] : [],
    lines: [
      defenceLine(ch, woundsLabel(ch.w, ch.casualties)),
      ...aidLinesOf(ctx, ch.id ?? ""),
      ...singleUseLines(ch.singleUseItems),
    ],
    chips: [],
    bands: [
      ...effectsBand(ctx, [ch.id ?? ""]),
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
      ...spellBands(ctx, ch.spells, ch.castingExtras, ch.id),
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

/**
 * One unit's combat card: its head (name, CR and Ld, defences, command,
 * what it lends, banners), its controls, weapons and rules, then any
 * joined characters
 * @param {import("./card-context.js").CardContext} ctx
 * @param {import("../../types").CombatCard} r
 * @returns {import("../../types").RowView}
 */
function cardRow(ctx, r) {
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
    icons: roleTagsFor(ctx, r.unitId ?? ""),
    pills: [
      ...(cr ? [cr] : []),
      ...(r.ld ? [ldPill(r.ld, r.ldWithRanks)] : []),
    ],
    lines: [
      defenceLine(r, woundsLabel(r.w, r.casualties), r.unitStrength),
      ...(command ? [command] : []),
      ...aidLinesOf(ctx, r.unitId ?? ""),
      ...singleUseLines(r.singleUseItems),
    ],
    chips: [],
    bands: [
      ...bannerBand(r, owner),
      ...effectsBand(ctx, [r.unitId ?? ""]),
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
      ...spellBands(ctx, r.spells, r.castingExtras, r.unitId),
      ...footerBands(r, linked),
    ],
    joined: (r.assignedCharProfiles || []).map((ch) =>
      charRow(ctx, ch, r.apMod, r.unitId ?? ""),
    ),
    ...(r.casualties?.destroyed ? { struck: true } : {}),
  };
}

/**
 * The Combat Units panel: a card per unit, its spells under whoever casts
 * them (a Wizard's Miscast table under their spells)
 * @param {import("../../types").Army} army
 * @returns {import("../../types").PanelView | null}
 */
export function combatView(army) {
  const ctx = cardContext(army);

  const cards = buildCombatEntries(army);
  if (cards.length === 0) return null;
  return {
    colour: "combat",
    title: "Combat Units",
    rows: cards.map((r) => cardRow(ctx, r)),
  };
}

/** @param {import("../../types").Army} army */
export const renderCombatWeaponsContext = (army) =>
  renderPanel(combatView(army));
