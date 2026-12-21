import { defined, testArmy } from "./typed.js";
import { rulesAtText, itemsAtText } from "./rules-text.js";
import { describe, it, expect } from "vitest";
import { MAGIC_ITEMS } from "../data/magic-items.js";
import { SUPPLEMENT_ITEMS } from "../data/supplements/index.js";
import { PHASES } from "../phases.js";
import { CORE_RULES } from "../data/special-rules.js";
import { SUPPLEMENT_RULES } from "../data/supplements/index.js";
import { UNIT_STATS } from "../data/units.js";
import { SUPPLEMENT_UNITS } from "../data/supplements/index.js";
import { resolveUnitEntry } from "../parsers/resolve.js";
import { LORE_NAME_TO_KEY } from "../data/spells.js";
import { SUPPLEMENT_VERSIONS } from "../data/supplements/index.js";
import { COMBAT_WEAPONS, RANGED_WEAPONS, getWeapon } from "../data/weapons.js";

const PHASE_IDS = PHASES.map((p) => p.id);
/** Every sub-phase id rules and items may name, merged ones included */
const SUB_PHASE_IDS = PHASES.flatMap((p) => p.subPhases.map((s) => s.id));

// Runtime twin of the types in src/types.d.ts, so bad data also fails `npm test`.
const ALL_ITEMS = [...MAGIC_ITEMS, ...SUPPLEMENT_ITEMS];

const ITEM_TYPES = [
  "weapon",
  "armour",
  "talisman",
  "arcane-item",
  "enchanted-item",
  "banner",
  "standard",
  "virtue",
  "pledge",
];

describe("magic item data", () => {
  it("every item has a known type", () => {
    const bad = ALL_ITEMS.filter((i) => !ITEM_TYPES.includes(i.type)).map(
      (i) => `${i.name}: ${i.type}`,
    );
    expect(bad).toEqual([]);
  });

  it("every item phase is a real phase (or passive)", () => {
    const bad = ALL_ITEMS.flatMap((i) =>
      (i.phases || [])
        .filter((p) => p !== "passive" && !PHASE_IDS.includes(p))
        .map((p) => `${i.name}: ${p}`),
    );
    expect(bad).toEqual([]);
  });

  it("every item sub-phase is a real game step", () => {
    const bad = ALL_ITEMS.flatMap((i) =>
      (i.subPhases || [])
        .filter((s) => !SUB_PHASE_IDS.includes(s))
        .map((s) => `${i.name}: ${s}`),
    );
    expect(bad).toEqual([]);
  });
});

describe("magic items appear on the steps where they matter", () => {
  const armyWith = (name) =>
    testArmy({
      units: [
        {
          name: "Bearer",
          magicItems: [defined(MAGIC_ITEMS.find((i) => i.name === name))],
        },
      ],
    });

  // On the opponent's turn items show for the whole phase (step = null);
  // subPhases / opponentOnly only filter your own steps.
  it("Spelleater Axe shows as a weapon at your Choose & Fight", () => {
    expect(
      itemsAtText(armyWith("Spelleater Axe"), "combat", "choose-fight"),
    ).toContain("Spelleater Axe");
  });

  it.each(
    /** @type {import("../types").PhaseId[]} */ (["strategy", "shooting"]),
  )(
    "Spelleater Axe's Magic Resistance shows in the opponent's %s phase",
    (phase) => {
      expect(itemsAtText(armyWith("Spelleater Axe"), phase, null)).toContain(
        "Spelleater Axe",
      );
    },
  );

  it.each(/** @type {import("../types").PhaseId[]} */ (["shooting", "combat"]))(
    "Spellshield (ward vs spells) shows in the opponent's %s phase",
    (phase) => {
      expect(itemsAtText(armyWith("Spellshield"), phase, null)).toContain(
        "Spellshield",
      );
    },
  );

  it.each(
    /** @type {[import("../types").PhaseId, string][]} */ ([
      ["shooting", "shoot"],
      ["combat", "choose-fight"],
    ]),
  )("Spellshield does not show on your own %s / %s step", (phase, step) => {
    expect(itemsAtText(armyWith("Spellshield"), phase, step)).not.toContain(
      "Spellshield",
    );
  });
});

describe("special rule data", () => {
  const RULE_STEP_IDS = [...SUB_PHASE_IDS, "deployment"];

  it("every rule reminder points at a real game step (or deployment)", () => {
    const bad = [...CORE_RULES, ...SUPPLEMENT_RULES].flatMap((r) =>
      r.phases
        .map((p) => (typeof p === "string" ? p : p.subPhaseId))
        .filter((id) => !RULE_STEP_IDS.includes(id))
        .map((id) => `${r.displayName}: ${id}`),
    );
    expect(bad).toEqual([]);
  });

  it("From the Ashes shows at Choose & Fight", () => {
    const rule = defined(CORE_RULES.find((r) => r.id === "from the ashes"));
    const army = testArmy({
      units: [{ name: "Flamespyre Phoenix", specialRules: [rule] }],
    });
    expect(rulesAtText(army, { id: "choose-fight" })).toContain(
      "From The Ashes",
    );
  });
});

describe("unit profile data", () => {
  const CHARACTERISTICS = [
    "Name",
    "M",
    "WS",
    "BS",
    "S",
    "T",
    "W",
    "I",
    "A",
    "Ld",
  ];

  it("every unit profile is complete (including shared + per-line entries)", () => {
    const bad = Object.entries({ ...UNIT_STATS, ...SUPPLEMENT_UNITS }).flatMap(
      ([key, entry]) =>
        resolveUnitEntry(entry).flatMap((profile, i) =>
          CHARACTERISTICS.filter((c) => typeof profile[c] !== "string").map(
            (c) => `${key}[${i}] missing ${c}`,
          ),
        ),
    );
    expect(bad).toEqual([]);
  });

  it("a Wizard's lores are in its magic, each a known lore, none in its rules", () => {
    const bad = Object.entries({ ...UNIT_STATS, ...SUPPLEMENT_UNITS }).flatMap(
      ([key, entry]) =>
        resolveUnitEntry(entry).flatMap((profile, i) => [
          ...(profile.rules ?? [])
            .filter((r) => /^lore of /i.test(r))
            .map((r) => `${key}[${i}] has the rule ${r}`),
          ...(profile.magic ?? [])
            .filter((m) => !LORE_NAME_TO_KEY[m])
            .map((m) => `${key}[${i}] has an unknown lore ${m}`),
        ]),
    );
    expect(bad).toEqual([]);
  });

  it("a unit's optional weapons are known weapons, and none is among its optional rules", () => {
    const layers = Object.values(SUPPLEMENT_VERSIONS).flatMap((versions) =>
      versions.flatMap((v) => v.layers),
    );
    const weapons = [
      COMBAT_WEAPONS,
      RANGED_WEAPONS,
      ...layers.flatMap((l) => [
        l.combat_weapons ?? {},
        l.ranged_weapons ?? {},
      ]),
    ];
    const isWeapon = (/** @type {string} */ name) =>
      weapons.some((w) => getWeapon(w, name.toLowerCase()));
    const bad = Object.entries({ ...UNIT_STATS, ...SUPPLEMENT_UNITS }).flatMap(
      ([key, entry]) =>
        resolveUnitEntry(entry).flatMap((profile, i) => [
          ...(profile.optionalRules ?? [])
            .filter(isWeapon)
            .map((w) => `${key}[${i}] has the optional rule ${w}`),
          ...(profile.optionalWeapons ?? [])
            .filter((w) => !isWeapon(w))
            .map((w) => `${key}[${i}] has an unknown weapon ${w}`),
        ]),
    );
    expect(bad).toEqual([]);
  });
});
