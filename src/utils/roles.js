/**
 * Who a unit is in the army: the General (👑, gold), the Battle Standard
 * Bearer (🚩, red) or a Wizard (✨, purple). The same mark everywhere,
 * after a name: the icon with the word.
 */

/** @typedef {{ isGeneral?: boolean, isBSB?: boolean, isCaster?: boolean, wizardLevel?: number | null }} RoleFlags */

const ROLES = /** @type {const} */ ([
  ["isGeneral", "\u{1F451}", "GENERAL", "text-wh-accent", "General"],
  ["isBSB", "\u{1F6A9}", "BSB", "text-wh-red", "Battle Standard Bearer"],
  ["isCaster", "✨", "WIZARD", "text-wh-magic", "Wizard"],
]);

/**
 * Whether the unit has a role. A Wizard has a Level of Wizardry: a model
 * with only Bound spells (a Bastiladon's Solar Engine) isn't one.
 * @param {RoleFlags & { wizardLevel?: number | null }} unit
 * @param {"isGeneral" | "isBSB" | "isCaster"} flag
 */
const has = (unit, flag) =>
  flag === "isCaster"
    ? Boolean(unit.isCaster) && unit.wizardLevel !== null
    : Boolean(unit[flag]);

/**
 * "👑 GENERAL" and the like, for after a unit's name on every panel
 * @param {RoleFlags} unit
 */
export function roleTags(unit) {
  return ROLES.filter(([flag]) => has(unit, flag))
    .map(
      ([, icon, word, colour, title]) =>
        `<span class="ml-1 text-[10px] font-bold ${colour} whitespace-nowrap" title="${title}" aria-label="${title}">${icon} ${word}</span>`,
    )
    .join("");
}
