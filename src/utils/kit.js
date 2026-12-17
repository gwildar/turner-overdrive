/**
 * The marks an army list writes on a name, each taken off in one place: an
 * army tag ("Lance {bretonnia}"), a footnote ("Rune of Fury*", "*Giant
 * Attacks"), a holder or model note ("Sword of Might (Champion)"). A rule's
 * parameter ("Armour Bane (1)") is normaliseRuleName's, in utils/rules.js
 */

/**
 * A name without its army tags: "Cauldron of Blood {renegade}" → "Cauldron
 * of Blood"
 * @param {string} name
 */
export const withoutArmyTag = (name) =>
  name.replace(/\s*\{[^}]*\}/g, "").trim();

/**
 * A name without its footnote marks: "Rune of Fury*" → "Rune of Fury"
 * @param {string} name
 */
export const withoutFootnote = (name) => name.replace(/^\*+|\*+$/g, "").trim();

/**
 * A name without the notes in brackets: "Sword of Might (Champion)" →
 * "Sword of Might"
 * @param {string} name
 */
export const withoutBrackets = (name) =>
  name.replace(/\s*\([^)]*\)/g, "").trim();

/**
 * Words in the singular, as list kit names a profile: "horsemen" a
 * horseman, "archers" an archer
 * @param {string} text
 */
export const singular = (text) =>
  text
    .split(" ")
    .map((w) => w.replace(/men$/, "man").replace(/s$/, ""))
    .join(" ");
