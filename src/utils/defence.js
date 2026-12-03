/**
 * A model's defences as badges, the same on every screen: armour, ward,
 * regeneration, then Magic Resistance (purple, like the Magic panel)
 * @param {{ as?: any, ward?: any, regen?: any, mr?: any }} d
 * @returns {string}
 */
export function defenceBadges({ as, ward, regen, mr }) {
  return [
    as
      ? `<span class="text-blue-400 font-mono text-xs">\u{1F6E1}️AS:${as}</span>`
      : "",
    ward
      ? `<span class="text-purple-400 font-mono text-xs">\u{1F9FF}Ward:${ward}</span>`
      : "",
    regen
      ? `<span class="text-green-400 font-mono text-xs">\u{1F49A}Regen:${regen}</span>`
      : "",
    mr
      ? `<span class="text-purple-400 font-mono text-xs" title="Magic Resistance">✨MR:${mr}</span>`
      : "",
  ].join("");
}
