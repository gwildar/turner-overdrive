/**
 * Checks on an imported list: kit the app can't make sense of, or choices
 * that look like mistakes. Each returns warnings for the setup screen.
 * @typedef {import("./parsers/types").OwbList} OwbList
 * @typedef {import("./parsers/types").OwbOption} OwbOption
 * @typedef {import("./types").Army} Army
 * @typedef {import("./parsers/types").ImportWarning} ImportWarning
 * @typedef {(rawJson: OwbList, army: Army) => ImportWarning[]} Check
 */

/**
 * Every unit in the list, all categories
 * @param {OwbList} rawJson
 */
function getRawUnits(rawJson) {
  if (rawJson.game !== "the-old-world") return [];
  return [
    ...(rawJson.characters || []),
    ...(rawJson.core || []),
    ...(rawJson.special || []),
    ...(rawJson.rare || []),
    ...(rawJson.mercenaries || []),
    ...(rawJson.allies || []),
  ];
}

/** @type {Check} */
function checkShieldInMultipleArrays(rawJson) {
  /** @type {ImportWarning[]} */
  const warnings = [];
  for (const unit of getRawUnits(rawJson)) {
    /** @param {OwbOption[] | null | undefined} arr */
    const hasShieldInArray = (arr) =>
      (arr || []).some(
        (e) => e.active === true && e.name_en?.toLowerCase().includes("shield"),
      );
    const count = [unit.equipment, unit.armor, unit.options].filter(
      hasShieldInArray,
    ).length;
    if (count > 1) {
      warnings.push({
        unitName: unit.name_en ?? "",
        message:
          "Shield appears in multiple data fields — check your OWB export.",
      });
    }
  }
  return warnings;
}

/** @type {Check} */
function checkBardingWithoutMount(rawJson) {
  /** @type {ImportWarning[]} */
  const warnings = [];
  for (const unit of getRawUnits(rawJson)) {
    const mounts = unit.mounts || [];
    if (mounts.length === 0) continue; // fixed cavalry — always mounted, skip

    const hasBarding = [
      ...(unit.equipment || []),
      ...(unit.armor || []),
      ...(unit.options || []),
    ].some(
      (e) => e.active === true && e.name_en?.toLowerCase().includes("barding"),
    );
    if (!hasBarding) continue;

    const hasActiveMount = mounts.some(
      (m) => m.active === true && m.name_en?.toLowerCase() !== "on foot",
    );
    if (!hasActiveMount) {
      warnings.push({
        unitName: unit.name_en ?? "",
        message: "Barding equipped but no mount is active.",
      });
    }
  }
  return warnings;
}

/** @type {Check} */
function checkMagicWeaponWithMundane(rawJson) {
  /** @type {ImportWarning[]} */
  const warnings = [];
  for (const unit of getRawUnits(rawJson)) {
    const hasMagicWeapon = (unit.items || []).some((slot) =>
      (slot.selected || []).some((item) => item.type === "weapon"),
    );
    if (!hasMagicWeapon) continue;

    const mundaneWeapons = (unit.equipment || []).filter(
      (e) =>
        e.active === true && !e.name_en?.toLowerCase().includes("hand weapon"),
    );
    for (const w of mundaneWeapons) {
      warnings.push({
        unitName: unit.name_en ?? "",
        message: `Magic weapon equipped alongside ${w.name_en} — only the magic weapon is used in combat.`,
      });
    }
  }
  return warnings;
}

/** @type {Check} */
function checkMagicShieldWithMundane(rawJson) {
  /** @type {ImportWarning[]} */
  const warnings = [];
  for (const unit of getRawUnits(rawJson)) {
    const magicShield = (unit.items || [])
      .flatMap((slot) => slot.selected || [])
      .find(
        (item) =>
          item.type === "armor" &&
          item.name_en?.toLowerCase().includes("shield"),
      );
    if (!magicShield) continue;

    const hasMundaneShield = [
      ...(unit.equipment || []),
      ...(unit.armor || []),
      ...(unit.options || []),
    ].some(
      (e) => e.active === true && e.name_en?.toLowerCase().includes("shield"),
    );
    if (hasMundaneShield) {
      warnings.push({
        unitName: unit.name_en ?? "",
        message: `Magic shield (${magicShield.name_en}) equipped alongside Shield — only the magic shield applies.`,
      });
    }
  }
  return warnings;
}

/** @type {Check} */
function checkNoStatProfile(_rawJson, army) {
  /** @type {ImportWarning[]} */
  const warnings = [];
  for (const unit of army.units) {
    if (!unit.stats?.length) {
      warnings.push({
        unitName: unit.name,
        message: "No stat profile found — combat display will be incomplete.",
      });
    }
  }
  return warnings;
}

/** @type {Check} */
function checkPeasantBowmenSkirmishers(rawJson) {
  // one warning per unit name, however many units of it there are
  /** @type {Map<string, number>} */
  const without = new Map();
  for (const unit of getRawUnits(rawJson)) {
    if (!unit.name_en?.toLowerCase().includes("peasant bow")) continue;
    const hasSkirmishers = (unit.options || []).some(
      (o) => o.name_en?.toLowerCase() === "skirmishers" && o.active === true,
    );
    if (!hasSkirmishers)
      without.set(unit.name_en, (without.get(unit.name_en) ?? 0) + 1);
  }
  return [...without].map(([unitName, n]) => ({
    unitName,
    message:
      n === 1
        ? "Skirmishers option is not selected — is this intentional?"
        : `Skirmishers option is not selected on ${n === 2 ? "either unit" : `any of the ${n} units`} — is this intentional?`,
  }));
}

/** @type {Check} */
function checkExilesMissingVow(rawJson) {
  if (rawJson.armyComposition !== "bretonnian-exiles") return [];
  /** @type {ImportWarning[]} */
  const warnings = [];
  for (const unit of getRawUnits(rawJson)) {
    const vowOptions = (unit.options || []).filter((o) =>
      o.name_en?.toLowerCase().includes("vow"),
    );
    if (vowOptions.length === 0) continue; // not vow-eligible
    const hasActiveVow = vowOptions.some((o) => o.active === true);
    if (!hasActiveVow) {
      warnings.push({
        unitName: unit.name_en ?? "",
        message: "No vow is active — is this correct?",
      });
    }
  }
  return warnings;
}

/** @type {Check} */
function checkMountArmourSaveOverride(_rawJson, army) {
  return army.units.flatMap((u) =>
    u.armourSaveFromMount && u.mount && u.mount.as != null
      ? [
          {
            unitName: u.name,
            message: `Rider has mundane armour/shield equipped but ${u.mount.name} already has a ${u.armourSave} natural save — the mundane armour may be wasted points.`,
          },
        ]
      : [],
  );
}

/** @type {Check} */
function checkArmourNotImproved(_rawJson, army) {
  return army.units.flatMap(({ name, wastedArmour: w }) =>
    w
      ? [
          {
            unitName: name,
            message: `${w.by} can't be improved — ${w.kit.join(" and ")} will not change the armour save.`,
          },
        ]
      : [],
  );
}

/**
 * A Battle Builder list's options and items newer than the app's catalog,
 * each named once for units alike
 * @type {Check}
 */
function checkUnknownChoices(rawJson) {
  const list = /** @type {Partial<import("./types").ListArmy>} */ (
    /** @type {unknown} */ (rawJson)
  );
  const seen = new Set();
  return (list.units ?? []).flatMap(({ name, unknown = [] }) =>
    unknown
      .filter((choice) => {
        const key = `${name}|${choice}`;
        return !seen.has(key) && seen.add(key);
      })
      .map((choice) => ({
        unitName: name,
        message: `The app doesn't know "${choice}" yet — its rules and points are missing here.`,
      })),
  );
}

/** @type {Check[]} */
const CHECKS = [
  checkUnknownChoices,
  checkShieldInMultipleArrays,
  checkBardingWithoutMount,
  checkMagicWeaponWithMundane,
  checkMagicShieldWithMundane,
  checkNoStatProfile,
  checkExilesMissingVow,
  checkPeasantBowmenSkirmishers,
  checkMountArmourSaveOverride,
  checkArmourNotImproved,
];

/**
 * Every check's warnings for an imported list
 * @param {OwbList} rawJson - the list as converted for import
 * @param {Army} army - the army parsed from it
 * @returns {ImportWarning[]}
 */
export function validateArmy(rawJson, army) {
  return CHECKS.flatMap((check) => check(rawJson, army));
}
