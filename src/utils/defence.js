/**
 * A model's defences as badges, the same on every screen: armour, ward,
 * regeneration, then Magic Resistance (purple, like the Magic panel)
 * @param {{ as?: any, ward?: any, regen?: any, mr?: any }} d
 * @returns {string}
 */
export function defenceBadges({ as, ward, regen, mr }) {
  return [
    as
      ? `<span class="text-wh-armour font-mono text-xs">\u{1F6E1}️AS:${as}</span>`
      : "",
    ward
      ? `<span class="text-wh-ward font-mono text-xs">\u{1F9FF}Ward:${ward}</span>`
      : "",
    regen
      ? `<span class="text-wh-regen font-mono text-xs">\u{1F49A}Regen:${regen}</span>`
      : "",
    mr
      ? `<span class="text-wh-ward font-mono text-xs" title="Magic Resistance">✨MR:${mr}</span>`
      : "",
  ].join("");
}
