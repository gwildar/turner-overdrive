/**
 * The kinds of magic item (and the Virtues and Pledges chosen like them):
 * what the app needs to know about each kind
 */

/**
 * @typedef {object} ItemTypeEntry
 * @property {string} icon - shown before the item's name on its chip
 * @property {true} [withSpells] - listed with its Wizard's spells, not with
 *   the unit's items
 * @property {true} [singleUseOnCard] - a single-use one is listed on the
 *   bearer's combat card (a Charmed Shield, a Luckstone)
 * @property {true} [readAsRule] - chosen in a list, it is also looked up as
 *   a rule of the same name. A type not in this table (a Gift of Khaine)
 *   is read only as a rule.
 */

/** @type {Record<string, ItemTypeEntry>} */
export const ITEM_TYPES = {
  weapon: { icon: "⚔️" },
  armour: { icon: "\u{1F6E1}️", singleUseOnCard: true },
  talisman: { icon: "\u{1F9FF}", singleUseOnCard: true },
  "arcane-item": { icon: "\u{1F52E}", withSpells: true, readAsRule: true },
  "enchanted-item": { icon: "\u{1F48D}" },
  banner: { icon: "\u{1F3F3}\u{FE0F}" },
  standard: { icon: "\u{1F3F3}\u{FE0F}" },
  virtue: { icon: "⚜️" },
  pledge: { icon: "\u{1F4DC}", readAsRule: true },
};

/**
 * An item type's entry, if it is one
 * @param {string | null | undefined} type
 * @returns {ItemTypeEntry | null}
 */
export const itemTypeEntry = (type) => ITEM_TYPES[type ?? ""] ?? null;
