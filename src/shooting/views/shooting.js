/**
 * The Shooting panel: each card's weapon lines (BS, range, Strength, the
 * template button), its chips and Misfire tables, from the rows
 * rules/shooting.js decides
 */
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
  chipsOrText,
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
import { ruleKey } from "../../utils/rules.js";
import { currentGame } from "../../state.js";

/** @typedef {import("../rules/shooting.js").WeaponRow} WeaponRow */
/** @typedef {import("../rules/shooting.js").ShootingGroup} ShootingGroup */

/**
 * A weapon's cells: BS (none when it hits automatically), range, S and AP
 * @param {WeaponRow} r
 * @param {boolean} noBS
 * @returns {import("../../widgets/types").WeaponLine["cells"]}
 */
function weaponCells(r, noBS) {
  const w = r.weapon;
  return [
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
}

/**
 * One weapon of a unit: BS, range, S, AP as cells, its rules as chips (on
 * your Shoot step) or a note, and its template button
 * @param {WeaponRow} r
 * @param {{ championBS: string | null, unitIds: string[], sharedRules?: Set<string>, specificRules?: Set<string> }} group
 * @param {string | null | undefined} version - the army's rulesVersion
 * @returns {import("../../widgets/types").WeaponLine}
 */
function weaponLine(r, group, version) {
  const w = r.weapon;
  // a breath weapon hits automatically: no BS to show
  const noBS = w.noBS || isBreath(w);
  const cells = weaponCells(r, noBS);
  const { chips, text: ruleText } = weaponRules(
    w.rules ?? [],
    version,
    group.sharedRules,
  );
  const text = [...ruleText, ...(w.notes ?? [])];
  /** @type {import("../../widgets/types").Line[]} */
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
  // how many models carry it, when not all (a Motley Crew's 3 pistols)
  const models = "models" in w && w.models ? ` ×${w.models}` : "";
  const label = `${r.crewName ? `${w.name} (${r.crewName})` : w.name}${models}`;
  return {
    cells,
    // a magic weapon's name opens its item, on every step
    name:
      "magical" in w && w.magical
        ? ruleLinkFor(w.name, label, {
            hostId: group.unitIds[0] ?? "",
            owner: r.unitName,
            version,
          })
        : label,
    chips: [
      ...chips,
      ...itemChips("items" in w ? (w.items ?? []) : [], {
        owner: r.unitName,
        version,
      }),
    ],
    ...(notes.length ? { notes } : {}),
    ...(usesBlastTemplate(w) ? { template: { size: weaponBlastSize(w) } } : {}),
  };
}

/**
 * A weapon's rules: on your Shoot step, the ones the app knows are chips
 * that open their rule (Quick Shot, Volley Fire); the rest stay as text
 * @param {string[]} rules
 * @param {string | null | undefined} version - the army's rulesVersion
 * @param {Set<string>} [shared]
 * @returns {{ chips: import("../../widgets/types").Chip[], text: string[] }}
 */
function weaponRules(rules, version, shared = new Set()) {
  if (!getStepInfo()) return { chips: [], text: rules };
  // rules every weapon shares are with the unit's name; just this one's here
  const { chips, rest } = chipsOrText(
    rules.filter((rule) => !shared.has(rule)),
    version,
  );
  return { chips, text: rest };
}

/**
 * Your Shoot step: the unit's rules and items at this step, under its name
 * (covering every unit the card stands for)
 * @param {string[]} unitIds
 * @param {string | null | undefined} version - the army's rulesVersion
 * @param {Set<string>} [shared] - weapon rules shown with the unit's name
 * @param {Set<string>} [specific] - rules only some weapons have (lower case)
 * @returns {import("../../widgets/types").Chip[]}
 */
function groupChips(
  unitIds,
  version,
  shared = new Set(),
  specific = new Set(),
) {
  const info = getStepInfo();
  if (!info || unitIds.length === 0) return [];
  for (const id of unitIds) cover(id);
  // every unit the card stands for (one Glade Lord may carry a bow)
  /** @type {import("../../widgets/types").Chip[]} */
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
    const base = ruleKey(rule);
    if (chips.some((c) => c.name.toLowerCase() === base || c.name === rule))
      continue;
    const chip = plainChip(rule, { version });
    if (chip) chips.push({ ...chip, name: rule });
  }
  return chips;
}

/**
 * A shooting unit's row: its crews, its weapon rules and its weapons
 * @param {ShootingGroup} group
 * @param {import("../../types").Army} army
 * @returns {import("../../widgets/types").RowView}
 */
function groupRow(group, army) {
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
              .map((r) => `${r.crewName ?? "Unit"}${r.bs ? ` BS${r.bs}` : ""}`)
              .join(", "),
            tint: /** @type {const} */ ("muted"),
          },
        ]
      : [],
    chips: groupChips(
      group.unitIds,
      army.rulesVersion,
      group.sharedRules,
      group.specificRules,
    ),
    bands: [
      {
        kind: /** @type {const} */ ("weapons"),
        weapons: group.weapons.map((r) =>
          weaponLine(r, group, army.rulesVersion),
        ),
      },
    ],
    joined: [],
  };
}

/**
 * The units that shoot without a weapon of their own
 * @param {import("../types").ShootingRow[]} otherRows
 * @returns {import("../../widgets/types").RowView}
 */
function otherRow(otherRows) {
  return {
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
  };
}

/**
 * Your shooting units and their weapons. As a charge reaction (your
 * opponent's Movement phase): titled Stand & Shoot, without Cumbersome
 * weapons, which can't be used for it.
 * @param {import("../../types").Army} army
 * @param {{ chargeReaction?: boolean }} [opts]
 * @returns {import("../../widgets/types").PanelView | null}
 */
export function shootingView(army, { chargeReaction = false } = {}) {
  const rows = shootingRows(army, currentGame());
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
  /** @type {import("../../widgets/types").RowView[]} */
  const unitRows = [...groups.values()].map((g) => groupRow(g, army));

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
      ...(otherRows.length ? [otherRow(otherRows)] : []),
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
 * @returns {import("../../widgets/types").RowView[]}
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
