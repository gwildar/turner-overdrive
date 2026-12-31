/** @type {import("../types").SpecialRule[]} */
const RULES = [
  {
    id: "too horrible to die",
    displayName: "Too Horrible To Die",
    whenSlain: "then",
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
  // ─── The army's rules (Legacy army list) ───
  {
    id: "scurry away",
    displayName: "Scurry Away",
    description: "+1 to the result of any Flee roll this model makes.",
    phases: ["declare-charges"],
  },
  {
    id: "verminous valour",
    displayName: "Verminous Valour",
    description:
      "Unless in a challenge, a character joined to a unit of US 10+ may retire to the rear at any time: it can't attack or be attacked, but the unit may still use its Leadership.",
    phases: ["choose-fight"],
  },
  {
    id: "warpstone weapons",
    displayName: "Warpstone Weapons",
    description:
      "A single ordinary hand weapon has Magical Attacks and AP -1. Not with two hand weapons or any other weapon.",
    phases: ["choose-fight"],
    // never its mount's (a Plague Priest's Plague Furnace)
    riderOnly: true,
    fight: { on: "rider", with: "hand weapon", ap: 1, magical: true },
  },
  {
    id: "eshin infiltration",
    displayName: "Eshin Infiltration",
    description:
      'When friendly Gutter Runners with Ambushers arrive from reserve, they may be placed completely within 12" of this revealed Master Assassin and not within 6" of the enemy. They can\'t charge that turn and count as having moved. Not while hidden.',
    phases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "cloud of flies",
    displayName: "Cloud of Flies",
    description:
      "Enemy models attacking this character in combat have -1 To Hit.",
    phases: [{ subPhaseId: "choose-fight", opponentOnly: true }],
  },
  {
    id: "crushing bulk",
    displayName: "Crushing Bulk",
    description:
      "Stomp Attacks have AP -1. A unit taking Impact Hits from it makes a Leadership test: if failed, it's Disrupted until the end of the Combat phase.",
    phases: ["choose-fight"],
  },
  {
    id: "zzzzap!",
    displayName: "Zzzzap!",
    aliases: ["zzzzap"],
    description:
      'End of every Shooting phase: place up to three small (3") blast templates with their centre within 6", each scattering D6". Each model under one (friend or foe) risks a hit, Strength an Artillery dice roll, AP -2. A Misfire: that template is removed and this model loses a Wound.',
    phases: ["shoot"],
  },
  {
    id: "abominable attacks",
    displayName: "Abominable Attacks",
    description:
      "Instead of attacking normally, a Hell Pit Abomination may make one Abominable Attack: Feed or Avalanche of Flesh.",
    phases: ["choose-fight"],
  },
  {
    id: "leader of the pack",
    displayName: "Leader of the Pack",
    aliases: ["Leader of the Pack {skaven}"],
    description:
      "Only part of a Rat Ogre or Giant Rat unit, at its rear: the Rat Ogres or Giant Rats take the front rank(s). A Master Moulder may issue and accept challenges outside the fighting rank.",
    phases: ["choose-fight"],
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
  {
    id: "great censer",
    displayName: "Great Censer",
    description:
      "A Plague Furnace's Stomp Attacks have AP -2. Enemy units within 3\" of it have -1 Toughness (min 1).",
    phases: ["choose-fight"],
  },
  {
    id: "poisoned wind",
    displayName: "Poisoned Wind",
    fight: "left out",
    description:
      "A To Wound roll of 6+ always wounds, whatever the target's Toughness. No armour save (Ward and Regeneration as normal). Models armed with such weapons are immune to it.",
    phases: [],
  },
  {
    id: "scurrying masses",
    displayName: "Scurrying Masses",
    fight: "left out",
    description:
      "Within 3\" of a friendly unit, this model adds that unit's current Rank Bonus to its Leadership (max 10).",
    phases: [],
  },
  {
    id: "blessings of the horned rat",
    displayName: "Blessings of the Horned Rat",
    description:
      "5+ Ward save against wounds caused by non-magical enemy attacks.",
    phases: [],
    ward: "5+ (vs non-magical)",
    wardCoversRider: true,
  },
  {
    id: "tolling the bell",
    displayName: "Tolling the Bell",
    phases: [
      {
        subPhaseId: "command",
        yourTurnOnly: true,
        description: "You may ring the bell. Roll 2D6:",
        table: {
          dice: "2D6",
          rows: [
            {
              roll: "2",
              result: "Magical Backlash",
              effect:
                "Every unit in its Command range (friend or foe) suffers D3 S4 AP -2 hits.",
            },
            {
              roll: "3-4",
              result: "Dissonant Peal",
              effect:
                'Enemy units within 18" have -1 Leadership (min 2) until your next Start of Turn.',
            },
            {
              roll: "5-6",
              result: "Wall of Unholy Sound",
              effect:
                'Friendly Skaven units within 18" cause Fear until your next Start of Turn.',
            },
            {
              roll: "7",
              result: "Resonant Power",
              effect:
                "Friendly Skaven Wizards in its Command range have +1 to Casting rolls this turn.",
            },
            {
              roll: "8-9",
              result: "Emboldening Clamour",
              effect:
                'Friendly Skaven units within 18" are Immune to Psychology until your next Start of Turn.',
            },
            {
              roll: "10-11",
              result: "Rapturous Ringing",
              effect:
                'Friendly Skaven units within 18" have Extra Attacks (+1) until your next Start of Turn.',
            },
            {
              roll: "12",
              result: "Sonorous Knell",
              effect:
                'Each enemy unit within 18", fleeing or in combat too, takes a Leadership test. Failed: D6 S4 hits, no armour or Regeneration saves.',
            },
          ],
        },
      },
    ],
  },
];

export default RULES;
