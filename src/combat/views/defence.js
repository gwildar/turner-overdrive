import { changedValue } from "../../widgets/blocks.js";

/** @typedef {import("../types").DefencesWere} DefencesWere */

/**
 * A defence, with what it was when something has changed it
 * @param {{ t?: any, ld?: any, as?: any, ward?: any, regen?: any, was?: DefencesWere }} d
 * @param {keyof DefencesWere} key
 */
export function defenceValue(d, key) {
  const was = d.was?.[key];
  return was === undefined ? d[key] : changedValue(was, d[key]);
}

/**
 * A model's defences as badges, the same on every screen: armour, ward,
 * regeneration, then Magic Resistance (purple, like the Magic panel)
 * @param {{ as?: any, ward?: any, regen?: any, mr?: any, was?: DefencesWere }} d
 * @returns {string}
 */
export function defenceBadges(d) {
  const { as, ward, regen, mr } = d;
  return [
    as
      ? `<span class="text-wh-armour font-mono text-xs">\u{1F6E1}️AS:${defenceValue(d, "as")}</span>`
      : "",
    ward
      ? `<span class="text-wh-ward font-mono text-xs">\u{1F9FF}Ward:${defenceValue(d, "ward")}</span>`
      : "",
    regen
      ? `<span class="text-wh-regen font-mono text-xs">\u{1F49A}Regen:${defenceValue(d, "regen")}</span>`
      : "",
    mr
      ? `<span class="text-wh-ward font-mono text-xs" title="Magic Resistance">✨MR:${mr}</span>`
      : "",
  ].join("");
}
