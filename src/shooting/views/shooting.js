/**
 * The Shooting panel: each card's weapon lines (BS, range, Strength, the
 * template button), its chips and Misfire tables, from the rows
 * rules/shooting.js decides
 */
import { weaponHasRule } from "../../utils/rules.js";
import { renderPanel } from "../../widgets/render.js";
import {
  usesBlastTemplate,
  weaponBlastSize,
} from "../../tools/blast-template.js";
import { MISFIRE_TABLES } from "../../data/weapons.js";
import { unitLabel, unitNameParts } from "../../utils/unit-name.js";
import {
  getStepInfo,
  cover,
  remainingChips,
} from "../../core/views/chip-coverage.js";
import {
  itemChips,
  plainChip,
  splitRules,
} from "../../core/rules/step-chips.js";
import { roleTags } from "../../utils/roles.js";
import { ruleLinkFor } from "../../core/views/rule-link.js";
import {
  isBreath,
  isCumbersome,
  resolveStrength,
  shootingRows,
  splitWeaponRules,
} from "../rules/shooting.js";

/** @typedef {import("../rules/shooting.js").WeaponRow} WeaponRow */
/** @typedef {import("../rules/shooting.js").ShootingGroup} ShootingGroup */

/**
 * One weapon of a unit: BS, range, S, AP as cells, its rules as chips (on
 * your Shoot step) or a note, and its template button
 * @param {WeaponRow} r
 * @param {{ championBS: string | null, unitIds: string[], sharedRules?: Set<string>, specificRules?: Set<string> }} group
 * @returns {import("../../types").WeaponLine}
 */
function weaponLine(r, group) {
  const w = r.weapon;
  // a breath weapon hits automatically: no BS to show
  const noBS = w.noBS || weaponHasRule(w, "breath weapon");
  /** @type {import("../../types").WeaponLine["cells"]} */
  const cells = [
    ...(r.bs && !noBS
      ? [{ text: `BS${r.bs}`, tint: /** @type {const} */ ("shooting") }]
      : []),
    { text: w.range, tint: "shooting" },
    ...(w.s
      ? [
          {
            text:
              w.s === "W"
                ? "S = Wounds left"
                : `S${resolveStrength(w.s, r.unitS)}`,
            tint: /** @type {const} */ ("muted"),
          },
        ]
      : []),
    ...(w.ap && w.ap !== "—"
      ? [{ text: `AP${w.ap}`, tint: /** @type {const} */ ("muted") }]
      : []),
  ];
  const { chips, text: ruleText } = weaponRules(
    w.rules ?? [],
    group.sharedRules,
  );
  const text = [...ruleText, ...(w.notes ?? [])];
  /** @type {import("../../types").Line[]} */
  const notes = [
    ...(text.length
      ? [{ text: text.join(" · "), tint: /** @type {const} */ ("muted") }]
      : []),
    ...(group.championBS && !r.crewName && !noBS
      ? [
          {
            text: `Champion: BS${group.championBS}`,
            tint: /** @type {const} */ ("shooting"),
          },
        ]
      : []),
    ...(r.hasArrowsOfIsha && w.name.toLowerCase().includes("bow")
      ? [
          {
            text: "+Arrows of Isha: AP -1, Armour Bane (1)",
            tint: /** @type {const} */ ("accent"),
          },
        ]
      : []),
  ];
  const label = r.crewName ? `${w.name} (${r.crewName})` : w.name;
  return {
    cells,
    // a magic weapon's name opens its item, on every step
    name:
      "magical" in w && w.magical
        ? ruleLinkFor(w.name, label, group.unitIds[0] ?? "", r.unitName)
        : label,
    chips: [
      ...chips,
      ...itemChips("items" in w ? (w.items ?? []) : [], r.unitName),
    ],
    ...(notes.length ? { notes } : {}),
    ...(usesBlastTemplate(w) ? { template: { size: weaponBlastSize(w) } } : {}),
  };
}

/**
 * A weapon's rules: on your Shoot step, the ones the app knows are chips
 * that open their rule (Quick Shot, Volley Fire); the rest stay as text
 * @param {string[]} rules
 * @returns {{ chips: import("../../types").Chip[], text: string[] }}
 */
function weaponRules(rules, shared = new Set()) {
  if (!getStepInfo()) return { chips: [], text: rules };
  // rules every weapon shares are with the unit's name; just this one's here
  // "Breath Weapon. No armour saves." is a rule then a note: split them
  const own = rules
    .filter((rule) => !shared.has(rule))
    .flatMap((rule) => {
      const m = /^([^.]+?)\.\s+(.+)$/.exec(rule);
      return m && plainChip(m[1], "") ? [m[1], m[2]] : [rule];
    });
  const { chips, rest } = splitRules(own);
  return { chips, text: rest };
}

/**
 * Your Shoot step: the unit's rules and items at this step, under its name
 * (covering every unit the card stands for)
 * @param {string[]} unitIds
 * @param {Set<string>} [shared] - weapon rules shown with the unit's name
 * @param {Set<string>} [specific] - rules only some weapons have (lower case)
 * @returns {import("../../types").Chip[]}
 */
function groupChips(unitIds, shared = new Set(), specific = new Set()) {
  const info = getStepInfo();
  if (!info || unitIds.length === 0) return [];
  for (const id of unitIds) cover(id);
  // every unit the card stands for (one Glade Lord may carry a bow)
  /** @type {import("../../types").Chip[]} */
  const chips = [];
  for (const id of unitIds)
    for (const c of remainingChips(info, id))
      if (
        !chips.some((x) => x.key === c.key) &&
        // a rule one weapon has is on that weapon
        !specific.has(c.name.toLowerCase())
      )
        chips.push(c);
  // and the weapon rules all its weapons share (Volley Fire, Armour Bane)
  for (const rule of shared) {
    const base = rule.replace(/\s*\(.*\)$/, "").toLowerCase();
    if (chips.some((c) => c.name.toLowerCase() === base || c.name === rule))
      continue;
    const chip = plainChip(rule, "");
    if (chip) chips.push({ ...chip, name: rule });
  }
  return chips;
}

/**
 * Your shooting units and their weapons. As a charge reaction (your
 * opponent's Movement phase): titled Stand & Shoot, without Cumbersome
 * weapons, which can't be used for it.
 * @param {import("../../types").Army} army
 * @param {{ chargeReaction?: boolean }} [opts]
 * @returns {import("../../types").PanelView | null}
 */
export function shootingView(army, { chargeReaction = false } = {}) {
  const rows = shootingRows(army);
  const { weaponRows, otherRows } = rows;
  let { groups } = rows;
  if (chargeReaction) {
    /** @type {Map<string, ShootingGroup>} */
    const usable = new Map();
    for (const [name, g] of groups) {
      // not Cumbersome weapons, nor breath weapons (Breath Weapon: they
      // can't Stand & Shoot)
      const weapons = g.weapons.filter(
        (r) => !isCumbersome(r.weapon) && !isBreath(r.weapon),
      );
      if (weapons.length) usable.set(name, { ...g, weapons, others: [] });
    }
    groups = usable;
    if (groups.size === 0) return null;
  }
  if (groups.size === 0 && otherRows.length === 0) return null;

  // weapon rules shown once with the unit's name (your Shoot step)
  const info = getStepInfo();
  for (const group of groups.values()) {
    const names = info
      ? group.unitIds.flatMap((id) => (info.get(id) ?? []).map((c) => c.name))
      : [];
    const split = info
      ? splitWeaponRules(group.weapons, names)
      : { shared: new Set(), specific: new Set() };
    group.sharedRules = split.shared;
    group.specificRules = split.specific;
  }
  /** @type {import("../../types").RowView[]} */
  const unitRows = [...groups.values()].map((group) => {
    const unit =
      group.unitIds.length === 1 || group.host
        ? army.units.find((u) => u.id === group.unitIds[0])
        : undefined;
    return {
      unitId: group.unitIds[0] ?? `shoot:${group.name}`,
      ...unitNameParts({
        name: group.name,
        strength: group.strength,
        merged: group.merged,
        customName: group.customName,
      }),
      icons: unit ? roleTags(unit) : "",
      pills: [],
      lines: group.others?.length
        ? [
            {
              text: group.others
                .map(
                  (r) => `${r.crewName ?? "Unit"}${r.bs ? ` BS${r.bs}` : ""}`,
                )
                .join(", "),
              tint: /** @type {const} */ ("muted"),
            },
          ]
        : [],
      chips: groupChips(group.unitIds, group.sharedRules, group.specificRules),
      bands: [
        {
          kind: /** @type {const} */ ("weapons"),
          weapons: group.weapons.map((r) => weaponLine(r, group)),
        },
      ],
      joined: [],
    };
  });

  if (chargeReaction)
    return {
      colour: "shooting",
      title: "Stand & Shoot",
      intro: `<p class="text-xs text-wh-muted">Charge reaction: shoot at the charging unit before it moves. Not if it starts closer than its Movement, unless the weapon has Quick Shot. Fire &amp; Flee units then flee.</p>`,
      rows: unitRows,
    };

  return {
    colour: "shooting",
    title: "Shooting Units",
    rows: [
      ...unitRows,
      ...(otherRows.length
        ? [
            {
              unitId: "shoot:other",
              name: "Other",
              icons: "",
              pills: [],
              lines: [
                {
                  text: otherRows
                    .map(
                      (r) =>
                        unitLabel({
                          name: r.unitName,
                          strength: r.strength,
                          merged: r.merged,
                          customName: r.customName,
                        }) + (r.bs ? ` BS${r.bs}` : ""),
                    )
                    .join(", "),
                },
              ],
              chips: [],
              bands: [],
              joined: [],
            },
          ]
        : []),
      ...misfireRows(weaponRows),
    ],
  };
}

/**
 * @param {import("../../types").Army} army
 * @param {{ chargeReaction?: boolean }} [opts]
 */
export const renderShootingContext = (army, opts) =>
  renderPanel(shootingView(army, opts));

/**
 * The misfire tables of the army's weapons, a row each
 * @param {WeaponRow[]} weaponRows
 * @returns {import("../../types").RowView[]}
 */
function misfireRows(weaponRows) {
  const keys = [
    ...new Set(
      weaponRows.flatMap((r) =>
        "misfireTable" in r.weapon && r.weapon.misfireTable
          ? [r.weapon.misfireTable]
          : [],
      ),
    ),
  ];
  return keys.flatMap((key) => {
    const table = MISFIRE_TABLES[key];
    if (!table) return [];
    return [
      {
        unitId: `misfire:${key}`,
        name: table.name,
        icons: "",
        pills: [],
        lines: [],
        chips: [],
        bands: [{ kind: /** @type {const} */ ("table"), table }],
        joined: [],
      },
    ];
  });
}
