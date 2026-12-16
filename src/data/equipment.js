/**
 * Armour, shields and barding: what each does, in short, for the army
 * list's equipment chips (Rulebook, pp. 220-221). A weapon's chip takes its
 * profile from weapons.js instead.
 * @type {Record<string, { name: string, text: string }>}
 */
export const ARMOUR = {
  "light armour": { name: "Light Armour", text: "Armour value 6+." },
  "heavy armour": { name: "Heavy Armour", text: "Armour value 5+." },
  "full plate armour": { name: "Full Plate Armour", text: "Armour value 4+." },
  shield: {
    name: "Shield",
    text: "Improves its armour value by 1 (6+ becomes 5+). Not in combat with a weapon that Requires Two Hands.",
  },
  barding: {
    name: "Barding",
    text: "Its mount's armour: improves the rider's armour value by 1 (5+ becomes 4+).",
  },
};
