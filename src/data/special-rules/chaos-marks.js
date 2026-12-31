/** @type {import("../types").SpecialRule[]} */
const RULES = [
  {
    id: "mark of chaos undivided",
    displayName: "Mark of Chaos Undivided",
    joinRules: { group: "mark", wildcard: true },

    description: "Re-roll any failed Fear, Panic, or Terror tests.",
    // Fear and Terror when charged or fighting; Panic when shot at
    phases: [
      { subPhaseId: "declare-charges", opponentOnly: true },
      { subPhaseId: "shoot", opponentOnly: true },
      "choose-fight",
    ],
    fight: { rerollFear: true },
  },
  {
    id: "mark of khorne",
    displayName: "Mark of Khorne",
    fight: [{ when: "charging", on: "rider", a: "1" }, { fearless: true }],
    joinRules: { group: "mark", replaces: ["mark of chaos undivided"] },
    description: "Grants the Frenzy special rule.",
    phases: [],
  },
  {
    id: "mark of nurgle",
    displayName: "Mark of Nurgle",
    joinRules: { group: "mark", replaces: ["mark of chaos undivided"] },
    description:
      "Enemy models directing attacks against this model must re-roll To Hit rolls of a natural 6.",
    phases: ["choose-fight"],
  },
  {
    id: "mark of slaanesh",
    displayName: "Mark of Slaanesh",
    joinRules: { group: "mark", replaces: ["mark of chaos undivided"] },
    phases: [
      {
        subPhaseId: "choose-fight",
        description:
          "+1 Initiative during the first round of any combat. If the majority have this mark, the unit automatically passes any Panic tests.",
      },
    ],
  },
  {
    id: "mark of tzeentch",
    displayName: "Mark of Tzeentch",
    fight: { with: "mundane weapon", flaming: true },
    joinRules: { group: "mark", replaces: ["mark of chaos undivided"] },
    description:
      "Grants Flaming Attacks and Magic Resistance (-1). If a Wizard with this mark has joined an same-mark unit with Unit Strength 10+, gains +1 to Casting rolls.",
    phases: ["conjuration"],
  },
  {
    id: "forsaken by khorne",
    displayName: "Forsaken by Khorne",
    fight: { rerollHits: "failed" },
    description: "Grants the Hatred (all enemies) special rule.",
    phases: [],
  },
  {
    id: "forsaken by nurgle",
    displayName: "Forsaken by Nurgle",
    fight: { fear: true },
    description: "Grants the Fear special rule.",
    phases: [],
  },
  {
    id: "forsaken by slaanesh",
    displayName: "Forsaken by Slaanesh",
    description: "Grants the Swiftstride special rule.",
    phases: [],
  },
  {
    id: "forsaken by tzeentch",
    displayName: "Forsaken by Tzeentch",
    description: "Grants the Magic Resistance (-3) special rule.",
    phases: [],
  },
  {
    id: "marks of chaos",
    displayName: "Marks of Chaos",
    aliases: ["mark of chaos"],
    description:
      "One Mark per model, the same for every model in a unit. A character with a god's Mark can only join a unit with the same Mark, Chaos Undivided or no Mark. A Mark benefits only its bearer, not its mount — except a Daemonic Mount, which shares its rider's Mark.",
    phases: [],
  },
];

export default RULES;
