/**
 * Who a unit is in the army: the General (👑, gold), the Battle Standard
 * Bearer (🚩, red) or a Wizard (✨, purple). The same marks everywhere:
 * the word with its icon on cards and lists of the army, the icon alone
 * after a name in a step's unit list.
 */

/** @typedef {{ isGeneral?: boolean, isBSB?: boolean, isCaster?: boolean }} RoleFlags */

const ROLES = /** @type {const} */ ([
  ["isGeneral", "\u{1F451}", "GENERAL", "text-wh-accent", "General"],
  ["isBSB", "\u{1F6A9}", "BSB", "text-wh-red", "Battle Standard Bearer"],
  ["isCaster", "✨", "WIZARD", "text-wh-magic", "Wizard"],
]);

/**
 * "👑 GENERAL" and the like, for after a name on a card or army list
 * @param {RoleFlags} unit
 */
export function roleTags(unit) {
  return ROLES.filter(([flag]) => unit[flag])
    .map(
      ([, icon, word, colour]) =>
        `<span class="ml-1 text-[10px] font-bold ${colour} whitespace-nowrap">${icon} ${word}</span>`,
    )
    .join("");
}

/**
 * 👑 🚩 ✨ alone, for after a name in a step's unit list
 * @param {RoleFlags} unit
 */
export function roleIcons(unit) {
  return ROLES.filter(([flag]) => unit[flag])
    .map(
      ([, icon, , , title]) =>
        `<span class="ml-1 text-xs" title="${title}" aria-label="${title}">${icon}</span>`,
    )
    .join("");
}
