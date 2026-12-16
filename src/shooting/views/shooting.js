import { weaponHasRule } from "../../utils/rules.js";
import { renderPanel } from "../../widgets/render.js";
import { mergeDuplicates } from "../../utils/merge-duplicates.js";
import {
  usesBlastTemplate,
  weaponBlastSize,
} from "../../tools/blast-template.js";
import { getShootingUnits } from "../../army.js";
import {
  RANGED_WEAPONS,
  MISFIRE_TABLES,
  getWeapon,
} from "../../data/weapons.js";
import { unitLabel, unitNameParts } from "../../utils/unit-name.js";
import {
  getStepInfo,
  cover,
  remainingChips,
} from "../../core/views/chip-coverage.js";
import { plainChip, splitRules } from "../../core/rules/step-chips.js";
import { roleTags } from "../../utils/roles.js";
import { joinedCharacters } from "../../core/rules/characters.js";

/**
 * A unit's card on the shooting panel: its weapon rows, and the weapon
 * rules shown with its name (set when rendered). host: a unit with
 * characters who have joined it, its card theirs too (they shoot at one
 * target); others: its firers with no weapon the app knows
 * @typedef {{ name: string, unitIds: string[], strength: number, merged?: boolean,
 *   customName?: boolean, championBS: string | null, host?: boolean,
 *   weapons: WeaponRow[], others?: import("../../types").ShootingRow[],
 *   sharedRules?: Set<string>, specificRules?: Set<string> }} ShootingGroup
 */

/**
 * A shooting row with a weapon the app knows
 * @typedef {import("../../types").ShootingRow & { weapon: NonNullable<import("../../types").ShootingRow["weapon"]> }} WeaponRow
 */

/**
 * @template {import("../../types").ShootingRow} R
 * @param {R} r
 * @returns {r is R & WeaponRow}
 */
const hasWeapon = (r) => r.weapon != null;

/** @param {import("../../types").Unit} unit */
function getBS(unit) {
  if (!unit.stats || unit.stats.length === 0) return null;
  for (const profile of unit.stats) {
    if (profile.BS && profile.BS !== "-") return profile.BS;
  }
  return null;
}

/** @param {import("../../types").Unit} unit */
function getS(unit) {
  if (!unit.stats || unit.stats.length === 0) return null;
  for (const profile of unit.stats) {
    if (profile.S && profile.S !== "-") return profile.S;
  }
  return null;
}

/** @param {import("../../types").Unit} unit */
function getChampionBS(unit) {
  if (unit.category === "characters") return null;
  if (!unit.hasChampion) return null;
  if (!unit.stats || unit.stats.length < 2) return null;
  for (let idx = 1; idx < unit.stats.length; idx++) {
    const s = unit.stats[idx];
    if (s.Ld !== "-" && s.T !== "-" && !s.T?.startsWith("(+")) {
      return s.BS && s.BS !== "-" ? s.BS : null;
    }
  }
  return null;
}

/**
 * @param {string} weaponS
 * @param {string | null} unitS
 * @returns {string}
 */
function resolveStrength(weaponS, unitS) {
  if (!weaponS || !unitS) return weaponS;
  if (weaponS === "S") return unitS;
  const mod = weaponS.match(/^S([+-]\d+)$/);
  if (mod) {
    const base = parseInt(unitS, 10);
    return isNaN(base) ? weaponS : `${base + parseInt(mod[1], 10)}`;
  }
  return weaponS;
}

/**
 * One unit's shooting: its mount's breath weapon, its weapons (with any
 * alternative profiles, e.g. grapeshot), or a weaponless "other" row.
 * Weapons are resolved at import, supplement versions included.
 * @param {import("../../types").Unit} u
 * @returns {import("../../types").ShootingRow[]}
 */
function unitShootingEntries(u) {
  const bs = getBS(u);
  const champBS = getChampionBS(u);
  const base = {
    unitName: u.name,
    customName: u.customName,
    strength: u.strength,
    unitS: getS(u),
    championBS: champBS && champBS !== bs ? champBS : null,
    hasArrowsOfIsha: (u.specialRules || [])
      .map((r) => r.displayName || "")
      .join(" ")
      .toLowerCase()
      .includes("arrows of isha"),
  };
  const entries = [];

  const breath = u.mount?.breath
    ? getWeapon(RANGED_WEAPONS, u.mount.breath.toLowerCase())
    : null;
  if (breath) entries.push({ ...base, bs: null, weapon: breath });

  const seen = new Set();
  for (const weapon of u.shootingWeapons || []) {
    if (seen.has(weapon.name)) continue;
    seen.add(weapon.name);
    // a crew's weapon uses the crew's BS, and its champion doesn't apply
    /** @param {import("../../types").ShootingRow["weapon"]} w */
    const entryFor = (w) => ({
      ...base,
      bs: weapon.crewBS || bs,
      championBS: weapon.crewName ? null : base.championBS,
      weapon: w,
      crewName: weapon.crewName || null,
    });
    entries.push(entryFor(weapon));
    for (const altKey of weapon.altProfiles || []) {
      const alt = getWeapon(RANGED_WEAPONS, altKey);
      if (alt && !seen.has(alt.name)) {
        seen.add(alt.name);
        entries.push(entryFor(alt));
      }
    }
  }

  return entries.length > 0 ? entries : [{ ...base, bs, weapon: null }];
}

/** @param {import("../../types").ShootingRow} e */
const rowKey = (e) =>
  `${e.unitName}||${e.crewName ?? ""}||${e.weapon?.name || "other"}||${e.bs}`;

/**
 * The army's shooting rows: weapon rows grouped by unit, and units that
 * shoot without a weapon the app knows ("other"). A character who has
 * joined a unit shoots with it: their weapons go on its card, named.
 * @param {import("../../types").Army} army
 */
function shootingRows(army) {
  const { isJoined, joinedTo } = joinedCharacters(army);
  const shooters = getShootingUnits(army);
  const shooterIds = new Set(shooters.map((u) => u.id));
  const shootingChars = (/** @type {string} */ id) =>
    joinedTo(id).filter((c) => shooterIds.has(c.id));
  const hosts = army.units.filter(
    (u) => !isJoined(u.id) && shootingChars(u.id).length > 0,
  );
  const alone = shooters.filter((u) => !isJoined(u.id) && !hosts.includes(u));
  const rows = mergeDuplicates(alone.flatMap(unitShootingEntries), rowKey);
  const weaponRows = rows.filter(hasWeapon);
  // every unit a card stands for (identical units share one)
  /** @type {Map<string, string[]>} */
  const idsByName = new Map();
  for (const u of alone) {
    let ids = idsByName.get(u.name);
    if (!ids) idsByName.set(u.name, (ids = []));
    ids.push(u.id);
  }
  /** @type {Map<string, ShootingGroup>} */
  const groups = new Map();
  for (const r of weaponRows) {
    let group = groups.get(r.unitName);
    if (!group)
      groups.set(
        r.unitName,
        (group = {
          name: r.unitName,
          unitIds: idsByName.get(r.unitName) ?? [],
          strength: r.strength,
          merged: r.merged,
          customName: r.customName,
          championBS: r.championBS,
          weapons: [],
        }),
      );
    group.weapons.push(r);
  }
  for (const host of hosts) {
    const chars = shootingChars(host.id);
    const hostRows = mergeDuplicates(
      [
        ...(shooterIds.has(host.id) ? unitShootingEntries(host) : []),
        // the character's name with the weapon, as a crew's is
        ...chars.flatMap((c) =>
          unitShootingEntries(c).map((r) => ({
            ...r,
            unitName: host.name,
            championBS: null,
            crewName: r.crewName ? `${c.name}, ${r.crewName}` : c.name,
          })),
        ),
      ],
      rowKey,
    );
    const weapons = hostRows.filter(hasWeapon);
    weaponRows.push(...weapons);
    groups.set(`id:${host.id}`, {
      name: host.name,
      unitIds: [host.id, ...chars.map((c) => c.id)],
      strength: host.strength,
      customName: host.customName,
      championBS: getChampionBS(host),
      host: true,
      weapons,
      others: hostRows.filter((r) => !r.weapon),
    });
  }
  return { groups, weaponRows, otherRows: rows.filter((r) => !r.weapon) };
}

/**
 * One weapon of a unit: BS, range, S, AP as cells, its rules as chips (on
 * your Shoot step) or a note, and its template button
 * @param {WeaponRow} r
 * @param {{ championBS: string | null, sharedRules?: Set<string>, specificRules?: Set<string> }} group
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
  const { chips, text } = weaponRules(w.rules ?? [], group.sharedRules);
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
  return {
    cells,
    name: r.crewName ? `${w.name} (${r.crewName})` : w.name,
    chips,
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
 * How a unit's weapon rules are split: those every weapon has (the Peasant
 * Bowmen's Volley Fire) go with its name; those only some weapons have
 * (the Bombard's Needs More Nails, for grapeshot) stay on those weapons
 * and out of its chips; a rule the unit already has as a chip isn't
 * repeated on a weapon
 * @param {{ weapon: any }[]} weaponRows
 * @param {string[]} unitChipNames - its rules at this step
 */
function splitWeaponRules(weaponRows, unitChipNames) {
  const lists = weaponRows.map((r) => r.weapon?.rules ?? []);
  /** @param {string} rule */
  const base = (rule) => rule.replace(/\s*\(.*\)$/, "").toLowerCase();
  const all = new Set(lists.flat());
  // only rules move up to the unit's name; a weapon's notes ("No armour
  // saves…") stay on its line
  const shared = new Set(
    [...all].filter(
      (rule) => lists.every((l) => l.includes(rule)) && plainChip(rule, ""),
    ),
  );
  const specific = new Set(
    [...all].filter((rule) => !shared.has(rule) && plainChip(rule, "")),
  );
  // the unit's own chip covers a shared one already
  for (const rule of all)
    if (
      !specific.has(rule) &&
      unitChipNames.some((n) => n.toLowerCase() === base(rule))
    )
      shared.add(rule);
  return { shared, specific: new Set([...specific].map(base)) };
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
 * A weapon that can't be used to Stand & Shoot
 * @param {{ rules?: string[] } | null} weapon
 */
const isCumbersome = (weapon) => weaponHasRule(weapon, "cumbersome");

/** A breath weapon (Flaming Breath…): never a Stand & Shoot weapon */
const isBreath = (/** @type {{ rules?: string[] } | null} */ w) =>
  weaponHasRule(w, "breath weapon");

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
