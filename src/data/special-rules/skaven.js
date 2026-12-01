/** @type {import("../../types").SpecialRule[]} */
const RULES = [
  {
    id: "too horrible to die",
    displayName: "Too Horrible To Die",
    description:
      "First time this model loses its last Wound, roll D6: 1-3 removed; 4-5 replaced with a Rat Swarm (Skaven) or equivalent; 6 recovers D3 Wounds.",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
  },
  {
    id: "safe from harm",
    displayName: "Safe From Harm",
    description:
      "Enemy shooting at a Rat Ogre unit with Packmasters: roll D6 per hit — 1-4 hits a Rat Ogre. In combat, enemies must attack models in base contact (or the closest in the fighting rank).",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
  },
  {
    id: "deploying weapon teams",
    displayName: "Deploying Weapon Teams",
    description:
      'Deploys at the same time as its parent unit, within 3" of it.',
    phases: ["deployment"],
  },
  {
    id: "weapon team leadership",
    displayName: "Weapon Team Leadership",
    description:
      "Within 3\" of its parent unit, +Ld equal to that unit's current Rank Bonus (max 10).",
    passive: true,
    phases: [],
  },
  {
    id: "targeting weapon teams",
    displayName: "Targeting Weapon Teams",
    description:
      'Within 3" of a non-fleeing parent unit of 5+ models, cannot be targeted by enemy shooting or spells unless it is the closest target.',
    phases: ["shoot"],
    opponentOnly: true,
  },
  // ─── From Battle Builder's rules (data-completeness gaps) ───
  {
    id: "pavise",
    displayName: "Pavise",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
    description:
      "A pavise gives its wielder a 4+ armour value against attacks made by enemy models that lie within the wielder's front arc. However, a pavise offers no protection to its wielder against attacks made by enemy models that lie within the wielder's flank or rear arcs.",
  },
  {
    id: "weapon teams",
    displayName: "Weapon Teams",
    phases: [],
    description:
      "Skaven Weapons Teams may ignore the minimum model requirement to form a Detachment. They may only form as many Weapon Team detachments as is noted on their Regimental unit's description.",
  },
  {
    id: "avalanche of flesh",
    displayName: "Avalanche of Flesh",
    description:
      "Place a small (3\") blast template centred on the target unit: each model under it (friend or foe, not this model) risks a hit at this model's Strength, AP -2.",
    phases: ["choose-fight"],
  },
  {
    id: "feed",
    displayName: "Feed",
    description:
      "Nominate one enemy model in base contact with the Hell Pit Abomination: if hit, it suffers D3 wounds with no armour save (Ward and Regeneration as normal).",
    phases: ["choose-fight"],
  },
  {
    id: "lightning strike",
    displayName: "Lightning Strike",
    description:
      "Draw a line 8D6\" long from the model's base: every model under it (friend or foe) suffers a hit whose Strength is an Artillery dice roll. On a Misfire, roll a D6: 1 Meltdown (destroyed, doesn't shoot); 2-4 Energy Overload (shoots at Strength 6 in a random direction); 5-6 Fzzzt (doesn't shoot).",
    phases: ["shoot"],
    yourTurnOnly: true,
  },
];

export default RULES;
