/**
 * The Combat Units panel: a card per unit, with its weapons, command,
 * banners, controls, rules and spells, and its joined characters
 */
import { destroyedLast, destroyedRow } from "./destroyed-row.js";
import { gazeInCombat } from "../../core/rules/table-rolls.js";
import { spendablesFor } from "../../core/rules/spendables.js";
import { useControl, usedText } from "../../core/views/spend-control.js";
import { itemTypeEntry } from "../../data/item-types.js";
import { onWholeUnit } from "../../core/rules/effects.js";
import { currentGame } from "../../state.js";
import { miscastBand } from "../../magic/views/miscast.js";
import { spellEntry } from "../../magic/rules/combat-spells.js";
import { getStepInfo, cover } from "../../core/views/chip-coverage.js";
import {
  chipsForNames,
  itemChip,
  plainChip,
} from "../../core/rules/step-chips.js";
import { renderChip, registerChip, escapeAttr } from "../../widgets/chip.js";
import { ruleKey } from "../../utils/rules.js";
import { plainLabel, unitNameParts } from "../../utils/unit-name.js";
import { renderPanel } from "../../widgets/render.js";
import { buildCombatEntries } from "../rules/combat-data.js";
import { wizardryText } from "../../magic/views/wizardry.js";
import { defenceBadges, defenceValue } from "./defence.js";
import { FORMATION_RULES } from "../../core/rules/formations.js";
import { controlsBand, formationParts } from "./controls-band.js";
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
  lostRegen,
  ldPill,
  roleTagsFor,
  woundsFraction,
} from "./card-context.js";

/**
 * "💥 Impact D3 | 🦶 Stomp 1" under the weapons
 * @param {any} impactHits
 * @param {any} stomp
 * @param {import("../../types").CombatBody["troopHits"] | null | undefined} troopHits
 * @param {{ hostId?: string, owner?: string, impactS?: string | null, stompS?: string | null, version: string | null | undefined }} opts
 */
function impactStompLine(
  impactHits,
  stomp,
  troopHits,
  { hostId = "", owner = "", impactS = null, stompS = null, version },
) {
  if (!stomp && !impactHits) return "";
  /** @param {string} rule @param {string} label */
  const ruleLink = (rule, label) =>
    ruleLinkFor(rule, label, { hostId, owner, version });
  // each opens its rule; its troop type's AP after it (Thunderstomp)
  /**
   * @param {object} p
   * @param {string} p.icon
   * @param {string} p.label
   * @param {string} p.rule
   * @param {any} p.value
   * @param {string | null | undefined} p.ap
   * @param {string | null} p.s
   */
  const part = ({ icon, label, rule, value, ap, s }) =>
    `${ruleLink(rule, `${icon} ${label} ${value}${s ? ` S${s}` : ""}`)}${
      ap && troopHits
        ? ` ${ruleLink(troopHits.rule, `AP${ap}${troopHits.note ? ` (${troopHits.note})` : ""}`)}`
        : ""
    }`;
  return `<div class="text-xs text-wh-phase-combat mt-0.5">${[
    impactHits
      ? part({
          icon: "\u{1F4A5}",
          label: "Impact",
          rule: "Impact Hits",
          value: impactHits,
          ap: troopHits?.impactAp,
          s: impactS,
        })
      : "",
    stomp
      ? part({
          icon: "\u{1F9B6}",
          label: "Stomp",
          rule: "Stomp Attacks",
          value: stomp,
          ap: troopHits?.stompAp,
          s: stompS,
        })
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
 * @param {import("../../core/types").Casualties} [c]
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
 * @param {import("../types").CombatCard} card
 * @returns {import("../../widgets/types").Pill | null}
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
  const name = card.unitName;
  /** @type {import("../../widgets/types").Chip} */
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
        ${cr.extras.map((x) => `<li>${x}</li>`).join("")}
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
 * @param {{ t: any, as?: any, mr?: any, ward?: any, regen?: any, points?: any, was?: import("../types").DefencesWere }} p
 * @param {any} w - Wounds, as shown
 * @param {string | number | null} [us] - a unit's Unit Strength
 * @returns {import("../../widgets/types").Line}
 */
function defenceLine(p, w, us = null) {
  return {
    text: `<span class="flex justify-between items-baseline gap-2"><span class="flex items-center gap-2 flex-wrap"><span class="font-mono text-sm">T:${defenceValue(p, "t")}</span><span class="font-mono text-sm">W:${w}</span>${defenceBadges(p)}</span><span class="shrink-0 text-wh-muted text-[10px] font-mono">${p.points}pts${us != null ? ` · US:${us}` : ""}</span></span>`,
  };
}

/**
 * A unit's command group: its champions, standard and musician, each
 * opening its rule (its banners are on a strip of their own). A lost
 * Standard strikes through the Standard.
 * @param {import("../types").CombatCard} card
 * @param {string} owner
 * @returns {import("../../widgets/types").Line | null}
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
    const chip = plainChip(rule, { owner, version: card.rulesVersion });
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
 * @param {import("../types").CombatCard} card
 * @param {string} owner
 * @returns {import("../../widgets/types").Band[]}
 */
function bannerBand(card, owner) {
  const lost = Boolean(
    card.command?.standard?.lost ?? card.casualties?.standardLost,
  );
  /**
   * @param {string} name
   * @param {object} p
   * @param {string} p.by - whose chip it is
   * @param {Record<string, string> | undefined} p.labels
   * @param {boolean} [p.struck]
   * @param {string} [p.bearer]
   * @returns {import("../../widgets/types").Line}
   */
  const line = (name, { by, labels, struck = false, bearer = "" }) => {
    const chip = plainChip(name, { owner: by, version: card.rulesVersion });
    if (chip) registerChip(chip);
    const what = labels?.[name] ?? chip?.text ?? "";
    return {
      text: `<span class="flex items-baseline gap-2 whitespace-nowrap" data-banner><span class="shrink-0">${chip ? renderChip(chip, { struck, inLine: true }) : name}</span> ${bearer ? `<span class="shrink-0 text-wh-accent-dim">\u{1F6A9} ${bearer}</span> ` : ""}<span class="min-w-0 overflow-hidden text-ellipsis text-wh-muted">${what}</span></span>`,
    };
  };
  const lines = [
    ...(card.bannerNames || []).map((n) =>
      line(n, { by: owner, labels: card.bannerLabels, struck: lost }),
    ),
    ...(card.assignedCharProfiles || []).flatMap((ch) =>
      (ch.bannerNames || []).map((n) =>
        line(n, { by: ch.name, labels: ch.bannerLabels, bearer: ch.name }),
      ),
    ),
  ];
  return lines.length
    ? [{ kind: "lines", lines, ground: /** @type {const} */ ("banner") }]
    : [];
}

/**
 * The items it may use once, each with its button
 * @param {import("../../types").ResolvedMagicItem[] | undefined} items
 * @param {string} owner - the name of whose they are
 * @param {string} [unitId]
 * @returns {import("../../widgets/types").Band[]}
 */
function singleUseBand(items = [], owner, unitId = "") {
  if (!items.length) return [];
  const uses = spendablesFor(unitId, items, currentGame());
  const entries = items.map((item, i) => {
    const icon = (itemTypeEntry(item.type)?.icon ?? "").replace("\uFE0F", "");
    // the small icon only: no chip's own (bigger) one too
    const name = getStepInfo()
      ? renderChip({
          ...itemChip(item, owner),
          itemType: undefined,
          name: `${icon} ${item.name}`,
        })
      : `<span class="text-wh-accent">${icon} ${item.name}</span>`;
    return {
      title: `${name}${item.singleUseWard ? ` <span class="text-wh-ward font-mono">\u{1F9FF}Ward:${item.singleUseWard}</span>` : ""} <span class="text-xs text-wh-muted">(${usedText(uses[i]) || (item.singleUse ? "single use" : "once per game")})</span>`,
      chips: [],
      controls: [useControl(uses[i])],
    };
  });
  return [{ kind: "entries", entries }];
}

/**
 * A caster's spells on its card: its Level, its spells, and a Wizard's
 * Miscast table folded under them
 * @param {import("./card-context.js").CardContext} ctx
 * @param {import("../../magic/types").CombatSpell[]} [spells]
 * @param {{ name: string, text: string }[]} [extras]
 * @param {string} [unitId]
 * @returns {import("../../widgets/types").Band[]}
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
 * @param {object} who
 * @param {string | undefined} who.hostId - the card's unit
 * @param {string} who.owner - the unit or joined character's name
 * @param {string} [who.label]
 * @param {string | null | undefined} who.version - its rulesVersion
 * @param {object} names
 * @param {string[]} names.ruleNames
 * @param {string[]} names.itemNames
 * @param {string[]} names.ownLines - shown elsewhere on the card (single
 *   use, Impact and Stomp, the formation, weapons and banners)
 * @param {string[]} names.linked - names the card shows as links of their own
 * @returns {import("../../widgets/types").Band[]}
 */
function rulesBands(
  { hostId, owner, label = owner, version },
  { ruleNames, itemNames, ownLines, linked },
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
    plainChip(name, { owner, label, version }),
  );
  const shown = new Set(named.map((c) => c.key));
  const elsewhere = new Set(ownLines.map(ruleKey));
  const chips = [...named, ...mine.filter((c) => !shown.has(c.key))].filter(
    (c) => !elsewhere.has(ruleKey(c.name)),
  );
  return chips.length ? [{ kind: "chips", chips }] : [];
}

/**
 * A card's last lines: Strength changes that only sometimes apply, and
 * its items as text (a chip step shows them as chips)
 * @param {import("../types").CombatCard} r
 * @param {string[]} linked
 * @returns {import("../../widgets/types").Band[]}
 */
function footerBands(r, linked) {
  const banners = new Set(r.bannerNames || []);
  const items = getStepInfo() ? [] : without(r.itemNames ?? [], linked);
  /** @type {import("../../widgets/types").Line[]} */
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
 * What makes a unit roll on the Gaze of the Gods table in combat, if anything
 * @param {import("./card-context.js").CardContext} ctx
 * @param {string} [id]
 */
const gazeOf = (ctx, id) => {
  const unit = ctx.units.get(id ?? "");
  return unit ? gazeInCombat(unit) : null;
};

/**
 * A joined character's row on its unit's card
 * @param {import("./card-context.js").CardContext} ctx
 * @param {import("../types").JoinedCharacterProfile} ch
 * @param {string} hostId - the unit it has joined
 * @returns {import("../../widgets/types").RowView}
 */
function charRow(ctx, ch, hostId) {
  const rows = collectCharWeaponRows(ch);
  // its banners are on its unit's banner strip: not among its rules
  const linked = linkedNames(rows, ch.bannerNames);
  const hits = impactStompLine(ch.impactHits, null, ch.troopHits, {
    hostId,
    owner: ch.name,
    impactS: ch.impactS,
    version: ch.rulesVersion,
  });
  const items = getStepInfo() ? [] : without(ch.itemNames ?? [], linked);
  return {
    unitId: ch.id ?? `char:${ch.name}`,
    name: ch.name,
    icons: roleTagsFor(ctx, ch.id ?? ""),
    pills: ch.ld ? [ldPill(ch.ld, null, ch.was?.ld)] : [],
    lines: [
      defenceLine(ch, woundsLabel(ch.w, ch.casualties)),
      ...aidLinesOf(ctx, ch.id ?? ""),
    ],
    chips: [],
    bands: [
      ...effectsBand(ctx, [ch.id ?? ""], (e) => !onWholeUnit(e)),
      ...controlsBand(ch.id, ch.casualties, ch.blessing, {
        character: true,
        gaze: gazeOf(ctx, ch.id),
      }),
      ...singleUseBand(ch.singleUseItems, ch.name, ch.id),
      {
        kind: "weapons",
        weapons: weaponLinesOf(rows, hostId, ch.name, ch.rulesVersion),
        ...(hits
          ? { lines: [{ text: hits, tint: /** @type {const} */ ("combat") }] }
          : {}),
      },
      ...rulesBands(
        { hostId, owner: ch.name, version: ch.rulesVersion },
        {
          ruleNames: ch.combatRules,
          itemNames: ch.itemNames || [],
          ownLines: [
            ...(ch.singleUseItems || []).map((i) => i.name),
            ...hitLines(ch.impactHits, null, ch.troopHits),
            // a joined character is in its unit's formation
            ...FORMATION_RULES,
            ...(lostRegen(ctx, ch.id, ch.regen) ? ["Regeneration"] : []),
            ...linked,
          ],
          linked,
        },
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
  };
}

/**
 * A joined character on its unit's card: short once it's slain
 * @param {import("./card-context.js").CardContext} ctx
 * @param {import("../types").JoinedCharacterProfile} ch
 * @param {string} hostId - the unit it has joined
 */
const joinedRow = (ctx, ch, hostId) =>
  ch.id && ch.casualties?.destroyed
    ? destroyedRow(
        { unitId: ch.id, name: ch.name, icons: roleTagsFor(ctx, ch.id) },
        ch.casualties,
        ctx.units.get(ch.id),
        { character: true },
      )
    : charRow(ctx, ch, hostId);

/**
 * How a unit fights: its weapons (with Impact Hits and Stomp under them),
 * then its rules and items
 * @param {import("./card-context.js").CardContext} ctx
 * @param {import("../types").CombatCard} r
 * @param {object} shown
 * @param {import("../rules/weapon-rows.js").WeaponRow[]} shown.rows
 * @param {string[]} shown.linked - names its weapons and banners show
 * @param {string} shown.owner - its name, as its chips say it
 * @returns {import("../../widgets/types").Band[]}
 */
function fightBands(ctx, r, { rows, linked, owner }) {
  const hits = impactStompLine(r.impactHits, r.stomp, r.troopHits, {
    hostId: r.unitId,
    owner: r.unitName,
    impactS: r.impactS,
    stompS: r.stompS,
    version: r.rulesVersion,
  });
  return [
    {
      kind: "weapons",
      weapons: weaponLinesOf(rows, r.unitId ?? "", owner, r.rulesVersion),
      ...(hits
        ? { lines: [{ text: hits, tint: /** @type {const} */ ("combat") }] }
        : {}),
    },
    ...rulesBands(
      {
        hostId: r.unitId,
        owner: r.unitName,
        label: owner,
        version: r.rulesVersion,
      },
      {
        ruleNames: r.combatRules,
        itemNames: r.itemNames,
        ownLines: [
          ...(r.singleUseItems || []).map((i) => i.name),
          ...hitLines(r.impactHits, r.stomp, r.troopHits),
          // shown by the formation switch
          ...(r.formationNow ? FORMATION_RULES : []),
          ...(lostRegen(ctx, r.unitId, r.regen) ? ["Regeneration"] : []),
          ...linked,
        ],
        linked,
      },
    ),
  ];
}

/**
 * A card's name, model count and role icons
 * @param {import("./card-context.js").CardContext} ctx
 * @param {import("../types").CombatCard} r
 */
const headOf = (ctx, r) => ({
  unitId: r.unitId ?? `card:${r.unitName}`,
  ...unitNameParts({
    name: r.unitName,
    strength: r.strength,
    mount: r.mount,
    customName: r.customName,
  }),
  icons: roleTagsFor(ctx, r.unitId ?? ""),
});

/**
 * One unit's combat card: its head (name, CR and Ld, defences, command,
 * what it lends, banners), its controls, weapons and rules, then any
 * joined characters
 * @param {import("./card-context.js").CardContext} ctx
 * @param {import("../types").CombatCard} r
 * @returns {import("../../widgets/types").RowView}
 */
function cardRow(ctx, r) {
  const head = headOf(ctx, r);
  if (r.casualties?.destroyed)
    return destroyedRow(head, r.casualties, ctx.units.get(head.unitId));
  const rows = collectWeaponRows(r);
  const linked = linkedNames(rows, r.bannerNames);
  const owner = plainLabel({
    name: r.unitName,
    strength: r.strength,
    customName: r.customName,
  });
  const command = commandLineOf(r, owner);
  const cr = crPill(r);
  const chars = r.assignedCharProfiles || [];
  return {
    ...head,
    pills: [
      ...(cr ? [cr] : []),
      ...(r.ld ? [ldPill(r.ld, r.ldWithRanks, r.was?.ld)] : []),
    ],
    lines: [
      defenceLine(r, woundsLabel(r.w, r.casualties), r.unitStrength),
      ...(command ? [command] : []),
      ...aidLinesOf(ctx, r.unitId ?? ""),
    ],
    chips: [],
    bands: [
      ...bannerBand(r, owner),
      // a joined caster's too, when it's on the whole unit
      ...effectsBand(
        ctx,
        [r.unitId ?? "", ...chars.map((ch) => ch.id ?? "")],
        (e) => e.unitId === r.unitId || onWholeUnit(e),
      ),
      ...controlsBand(r.unitId, r.casualties, r.blessing, {
        formation: formationParts(r),
        gaze: gazeOf(ctx, r.unitId),
      }),
      ...singleUseBand(r.singleUseItems, owner, r.unitId),
      ...fightBands(ctx, r, { rows, linked, owner }),
      ...spellBands(ctx, r.spells, r.castingExtras, r.unitId),
      ...footerBands(r, linked),
    ],
    joined: chars.map((ch) => joinedRow(ctx, ch, r.unitId ?? "")),
  };
}

/**
 * The Combat Units panel: a card per unit, its spells under whoever casts
 * them (a Wizard's Miscast table under their spells)
 * @param {import("../../types").Army} army
 * @returns {import("../../widgets/types").PanelView | null}
 */
export function combatView(army) {
  const game = currentGame();
  const ctx = cardContext(army, undefined, game);

  const cards = buildCombatEntries(army, game);
  if (cards.length === 0) return null;
  return {
    colour: "combat",
    title: "Combat Units",
    rows: destroyedLast(cards).map((r) => cardRow(ctx, r)),
  };
}

/** @param {import("../../types").Army} army */
export const renderCombatWeaponsContext = (army) =>
  renderPanel(combatView(army));
