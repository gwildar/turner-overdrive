import { defined } from "./typed.js";
import { saveSpellSelections } from "../state.js";
import { renderMagicPanel } from "../context/magic.js";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { loadArmy, startGame } from "./helpers.js";
import { joinBlockers } from "../utils/characters.js";
import {
  resolveSpecialRules,
  resolveStats,
  resolveMagicItems,
  getRuleset,
} from "../parsers/resolve.js";

const DE_V15 = getRuleset("de-renegade", "v1.5");
const DE_DRAFT = getRuleset("de-renegade", "v1.5.2.2");
import {
  hasStartOfTurnRules,
  renderSpecialRulesContext,
} from "../context/special-rules-context.js";
import { buildCombatEntries } from "../context/combat-data.js";
import {
  saveRound,
  saveCharacterAssignments,
  saveSupplementVersion,
} from "../state.js";

describe("de-renegade-draft fixture", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("de-renegade-draft");
  });

  it("loads successfully as a de-renegade composition", () => {
    expect(army.composition).toBe("de-renegade");
    expect(army.units.length).toBeGreaterThan(0);
  });
});

describe("War Hydra draft rules", () => {
  let army;

  beforeEach(() => {
    saveSupplementVersion("de-renegade", "v1.5.2.2");
    army = loadArmy("de-renegade-draft");
  });

  afterEach(() => {
    saveSupplementVersion("de-renegade", "v1.5");
  });

  it("War Hydra has 'if one head is severed' special rule", () => {
    const hydra = defined(army.units.find((u) => u.id.startsWith("war-hydra")));
    expect(hydra).toBeDefined();
    const ruleIds = hydra.specialRules.map((r) => r.id);
    expect(ruleIds).toContain("if one head is severed");
  });

  it("War Hydra 'if one head is severed' shows in start-of-turn context", () => {
    startGame(army);
    saveRound(1);
    const html = renderSpecialRulesContext(army, {
      id: "command",
    });
    expect(html).toContain("If One Head is Severed");
  });

  it("the Hydra's regrowing heads, and Goad Beast, are used on Command, not Start of Turn", () => {
    // nothing in this army acts at the Start of Turn
    expect(hasStartOfTurnRules(army, 1)).toBe(false);
  });

  it("War Hydra stomp is D3+1 (renegade override, not legacy D3)", () => {
    const hydra = defined(army.units.find((u) => u.id.startsWith("war-hydra")));
    expect(hydra.stomp).toBe("D3+1");
  });
});

describe("Immune to Psychology phase display", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("de-renegade-draft");
    startGame(army);
    saveRound(1);
  });

  it("shows Immune to Psychology in combat-result context", () => {
    const html = renderSpecialRulesContext(army, {
      id: "combat-result",
    });
    expect(html).toContain("Immune to Psychology");
  });

  it("shows Immune to Psychology in break-test context", () => {
    const html = renderSpecialRulesContext(army, {
      id: "break-test",
    });
    expect(html).toContain("Immune to Psychology");
  });
});

describe("Black Dragon Terror injection", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("de-renegade-draft");
  });

  it("Dreadlord on Black Dragon resolves a Black Dragon mount", () => {
    const dreadlord = army.units.find((u) =>
      u.id.startsWith("dark-elf-dreadlord"),
    );
    expect(dreadlord).toBeDefined();
    expect(dreadlord.mount).toBeDefined();
    expect(dreadlord.mount.name).toBe("Black Dragon");
  });

  it("Black Dragon mount has terror flag", () => {
    const dreadlord = army.units.find((u) =>
      u.id.startsWith("dark-elf-dreadlord"),
    );
    expect(dreadlord.mount.rules).toContain("Terror");
  });

  it("Dreadlord on Black Dragon shows Terror in declare-charges context", () => {
    startGame(army);
    saveRound(1);
    const html = renderSpecialRulesContext(army, {
      id: "declare-charges",
    });
    expect(html).toContain("Terror");
  });
});

describe("Behemoth troop type rule injection", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("de-renegade-draft");
    startGame(army);
    saveRound(1);
  });

  it("War Hydra shows Lumbering in remaining-moves context", () => {
    const html = renderSpecialRulesContext(army, {
      id: "remaining-moves",
    });
    expect(html).toContain("Lumbering");
  });
});

describe("Death Hag on Cauldron of Blood", () => {
  let army;
  let deathHag;
  let combatEntry;

  beforeEach(() => {
    army = loadArmy("de-renegade-draft");
    deathHag = army.units.find((u) => u.id.startsWith("death-hag"));
    combatEntry = buildCombatEntries(army).find(
      (e) => e.unitName === "Death Hag",
    );
  });

  it("Death Hag resolves Cauldron of Blood as mount", () => {
    expect(deathHag).toBeDefined();
    expect(deathHag.mount).toBeDefined();
    expect(deathHag.mount.name).toBe("Cauldron of Blood");
  });

  it("Cauldron of Blood is a chariot mount", () => {
    expect(deathHag.mount.kind).toBe("chariot");
  });

  it("Death Hag combat entry shows T5 from Cauldron and W7 (cauldron W5 + character W2)", () => {
    expect(combatEntry).toBeDefined();
    expect(combatEntry.t).toBe("5");
    expect(combatEntry.w).toBe("7");
  });

  it("Death Hag combat entry shows Impact Hits D6+1", () => {
    expect(combatEntry.impactHits).toBe("D6+1");
  });

  it("Death Hag has armour save 4+ from Cauldron", () => {
    expect(deathHag.armourSave).toBe("4+");
  });

  it("Witch Elf Crew shown in combat entry crew", () => {
    const crew = combatEntry.fighters.filter((f) => f.role === "crew");
    const witchElves = defined(
      crew.find((c) => c.name === "Witch Elf Crew (x2)"),
    );
    expect(witchElves).toBeDefined();
    expect(witchElves.a).toBe("1");
    expect(witchElves.i).toBe("5");
  });

  it("Witch Elf Crew has Additional Hand Weapon in combat entry (two hand weapons = extra attack)", () => {
    const crew = combatEntry.fighters.filter((f) => f.role === "crew");
    const witchElves = defined(
      crew.find((c) => c.name === "Witch Elf Crew (x2)"),
    );
    const weaponNames = witchElves.weapons.map((w) => w.name);
    expect(weaponNames).toContain("Additional Hand Weapon");
  });

  it("Rune of Khaine is in Death Hag specialRules", () => {
    const ruleIds = deathHag.specialRules.map((r) => r.id);
    expect(ruleIds).toContain("rune of khaine");
  });

  it("Rune of Khaine shows in combat rules (choose-fight)", () => {
    const combatRules = combatEntry.combatRules;
    expect(
      combatRules.some((r) => r.toLowerCase().includes("rune of khaine")),
    ).toBe(true);
  });

  it("Poisoned Attacks suppressed when Death Hag has Ogre Blade (magic weapon)", () => {
    // Unit has Poisoned Attacks special rule but magic weapon replaces mundane — skull should not show
    expect(deathHag.poisonedAttacks).toBe(true);
    const tags = combatEntry.riderTags;
    expect(tags.inline).not.toContain("☠️");
    expect(tags.sub).not.toContain("Poisoned Attacks");
  });
});

describe("Death Hag assigned to Witch Elves", () => {
  let army;
  let witchElvesEntry;
  let deathHagProfile;

  beforeEach(() => {
    saveCharacterAssignments({});
    army = loadArmy("de-renegade-draft");
    startGame(army);
    saveRound(1);
    const deathHag = defined(
      army.units.find((u) => u.id.startsWith("death-hag")),
    );
    const witchElves = defined(
      army.units.find((u) => u.id.startsWith("witch-elves")),
    );
    saveCharacterAssignments({ [deathHag.id]: witchElves.id });
    witchElvesEntry = buildCombatEntries(army).find(
      (e) => e.unitName === witchElves.name,
    );
    deathHagProfile = witchElvesEntry?.assignedCharProfiles?.find(
      (p) => p.name === "Death Hag",
    );
  });

  it("Death Hag appears as assigned char profile", () => {
    expect(deathHagProfile).toBeDefined();
  });

  it("Death Hag shows T5 W7 from Cauldron when assigned", () => {
    expect(deathHagProfile.t).toBe("5");
    expect(deathHagProfile.w).toBe("7");
  });

  it("Death Hag assigned profile has Rune of Khaine in combatRules", () => {
    expect(
      deathHagProfile.combatRules.some((r) =>
        r.toLowerCase().includes("rune of khaine"),
      ),
    ).toBe(true);
  });

  it("Death Hag assigned profile has crew from Cauldron", () => {
    expect(deathHagProfile.crew.length).toBeGreaterThan(0);
  });

  it("Death Hag assigned profile has impactHits from Cauldron", () => {
    expect(deathHagProfile.impactHits).toBe("D6+1");
  });

  it("Death Hag assigned profile shows A3+D3 (Rune of Khaine bonus)", () => {
    expect(deathHagProfile.a).toBe("3+D3");
  });
});

describe("High Beastmaster on Scourgerunner Chariot", () => {
  let army;
  let highBeastmaster;
  let combatEntry;

  beforeEach(() => {
    army = loadArmy("de-renegade-draft");
    highBeastmaster = army.units.find((u) =>
      u.id.startsWith("high-beastmaster"),
    );
    combatEntry = buildCombatEntries(army).find(
      (e) => e.unitName === "High Beastmaster",
    );
  });

  it("High Beastmaster resolves Scourgerunner Chariot as mount", () => {
    expect(highBeastmaster).toBeDefined();
    expect(highBeastmaster.mount).toBeDefined();
    expect(highBeastmaster.mount.name).toBe("Scourgerunner Chariot");
  });

  it("Scourgerunner Chariot is a chariot mount", () => {
    expect(highBeastmaster.mount.kind).toBe("chariot");
  });

  it("High Beastmaster shows T4 W7 from Scourgerunner Chariot", () => {
    expect(combatEntry).toBeDefined();
    expect(combatEntry.t).toBe("4");
    expect(combatEntry.w).toBe("7");
  });

  it("Scourgerunner Chariot has Beastmaster Crew in crew", () => {
    const crew = combatEntry.fighters.filter((f) => f.role === "crew");
    const beastmasterCrew = crew.find(
      (c) => c.name === "Beastmaster Crew (x2)",
    );
    expect(beastmasterCrew).toBeDefined();
    expect(beastmasterCrew.a).toBe("1");
  });

  it("Scourgerunner Chariot has Dark Steed crew attacks", () => {
    const crew = combatEntry.fighters.filter((f) => f.role === "crew");
    const darkSteed = crew.find((c) => c.name === "Dark Steed (x2)");
    expect(darkSteed).toBeDefined();
    expect(darkSteed.a).toBe("1");
    expect(darkSteed.ws).toBe("3");
  });

  it("Beastmaster Crew has Cavalry Spear weapon", () => {
    const crew = combatEntry.fighters.filter((f) => f.role === "crew");
    const beastmasterCrew = crew.find(
      (c) => c.name === "Beastmaster Crew (x2)",
    );
    const weaponNames = beastmasterCrew.weapons.map((w) => w.name);
    expect(weaponNames).toContain("Cavalry Spear");
  });

  it("High Beastmaster combat entry has D6 impact hits", () => {
    expect(combatEntry.impactHits).toBe("D6");
  });

  it("High Beastmaster has Ravager Harpoon and Repeater Crossbow shooting weapons from chariot crew", () => {
    const names = highBeastmaster.shootingWeapons.map((w) => w.name);
    expect(names).toContain("Ravager Harpoon");
    expect(names).toContain("Repeater Crossbow");
  });

  it("Chariot crew shooting weapons have crew BS4 and crew name", () => {
    const harpoon = highBeastmaster.shootingWeapons.find(
      (w) => w.name === "Ravager Harpoon",
    );
    expect(harpoon.crewBS).toBe("4");
    expect(harpoon.crewName).toBe("Beastmaster Crew (x2)");
  });
});

describe("Murderous rule version for de-renegade", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("de-renegade-draft");
  });

  it("units with Murderous {renegade} resolve to v1.5 rule (first round only), not draft (all rounds)", () => {
    // OWB exports "Murderous {renegade}" for DE renegade units.
    // Should resolve to murderous-v1.5, NOT murderous-renegade (draft).
    const witchElves = defined(
      army.units.find((u) => u.id.startsWith("witch-elves")),
    );
    expect(witchElves).toBeDefined();
    const murderous = witchElves.specialRules.find(
      (r) => r.displayName === "Murderous",
    );
    expect(murderous).toBeDefined();
    expect(murderous.id).toBe("murderous-v1.5");
    expect(murderous.description).toContain("first round of combat");
  });
});

describe("resolveStats draft awareness", () => {
  it("with v1.5, War Hydra uses core stats (AS 5)", () => {
    const stats = resolveStats(
      "war-hydra",
      "War Hydra",
      getRuleset("de-renegade", "v1.5"),
    );
    expect(stats[0]?.AS).toBe("5");
  });

  it("with the v1.5.2.2 draft, War Hydra uses renegade variant (AS 4)", () => {
    const stats = resolveStats(
      "war-hydra",
      "War Hydra",
      getRuleset("de-renegade", "v1.5.2.2"),
    );
    expect(stats[0]?.AS).toBe("4");
  });

  it("with v1.5, renegade composition does not look up -renegade keys", () => {
    const stats = resolveStats(
      "war-hydra",
      "War Hydra",
      getRuleset("de-renegade", "v1.5"),
    );
    const rules = stats[0]?.rules || [];
    expect(rules).toContain("Stomp Attacks (D3)");
    expect(rules).not.toContain("Stomp Attacks (D3+1)");
  });

  it("non-renegade composition never uses the draft", () => {
    const stats = resolveStats(
      "war-hydra",
      "War Hydra",
      getRuleset("dark-elves", "v1.5.2.2"),
    );
    expect(stats[0]?.AS).toBe("5");
  });
});

describe("resolveMagicItems draft awareness", () => {
  // Banner of Nagarythe exists in both core (65 pts) and de-renegade supplement (50 pts).
  // With v1.5 + renegade composition, the supplement map is not consulted,
  // so the core version (65 pts) is returned.
  it("with v1.5 and renegade composition, core version of Banner of Nagarythe is returned (65 pts)", () => {
    const result = resolveMagicItems(
      ["Banner of Nagarythe"],
      getRuleset("de-renegade", "v1.5"),
    );
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Banner of Nagarythe");
    expect(result[0].points).toBe(65);
  });

  it("with the v1.5.2.2 draft and renegade composition, supplement version of Banner of Nagarythe resolves (50 pts)", () => {
    const result = resolveMagicItems(
      ["Banner of Nagarythe"],
      getRuleset("de-renegade", "v1.5.2.2"),
    );
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Banner of Nagarythe");
    expect(result[0].type).toBe("banner");
    expect(result[0].points).toBe(50);
  });

  it("core magic items resolve in every version", () => {
    const stable = resolveMagicItems(
      ["Ogre Blade"],
      getRuleset("de-renegade", "v1.5"),
    );
    const draft = resolveMagicItems(
      ["Ogre Blade"],
      getRuleset("de-renegade", "v1.5.2.2"),
    );
    expect(stable).toHaveLength(1);
    expect(draft).toHaveLength(1);
    expect(stable[0].name).toBe("Ogre Blade");
  });

  it("without renegade composition, supplement version is not consulted — core version returned", () => {
    const result = resolveMagicItems(
      ["Banner of Nagarythe"],
      getRuleset("dark-elves", "v1.5.2.2"),
    );
    expect(result).toHaveLength(1);
    // Core version: 65 pts (not the renegade supplement's 50 pts)
    expect(result[0].points).toBe(65);
  });
});

describe("resolveSpecialRules draft awareness", () => {
  it("with v1.5, 'altar of khaine' resolves to the v1.5 rule (not the draft's)", () => {
    const rules = resolveSpecialRules("Altar of Khaine", DE_V15);
    expect(rules[0].id).toBe("altar of khaine");
    expect(rules[0].description).toContain("Renegade Legacy Pack v1.5");
  });

  it("with the v1.5.2.2 draft, 'altar of khaine' resolves to the de-renegade rule", () => {
    const rules = resolveSpecialRules("Altar of Khaine", DE_DRAFT);
    expect(rules[0].id).toBe("altar of khaine");
  });

  it("with v1.5, 'if one head is severed' resolves to the core rule (Battle Builder lists it)", () => {
    const rules = resolveSpecialRules("If One Head is Severed", DE_V15);
    expect(rules[0].id).toBe("if one head is severed");
    expect(rules[0].displayName).toBe(
      "If One Head Is Severed... Another Takes Its Place",
    );
  });

  it("with the v1.5.2.2 draft, 'if one head is severed' resolves to the draft rule", () => {
    const rules = resolveSpecialRules("If One Head is Severed", DE_DRAFT);
    expect(rules[0].id).toBe("if one head is severed");
  });

  it("Murderous {renegade} is the v1.5 rule on v1.5 and the draft rule on the draft", () => {
    const stable = resolveSpecialRules("Murderous {renegade}", DE_V15);
    const draft = resolveSpecialRules("Murderous {renegade}", DE_DRAFT);
    expect(stable[0].id).toBe("murderous-v1.5");
    // v1.5.2.2: works in every round of combat, on all mundane weapons
    expect(draft[0].id).toBe("murderous-renegade");
  });

  it("core rules resolve in every version", () => {
    const stable = resolveSpecialRules("Killing Blow", DE_V15);
    const draft = resolveSpecialRules("Killing Blow", DE_DRAFT);
    expect(stable[0].id).toBe("killing blow");
    expect(draft[0].id).toBe("killing blow");
  });
});

describe("supplement version integration — from-owb parse pipeline", () => {
  afterEach(() => {
    saveSupplementVersion("de-renegade", "v1.5");
  });

  it("v1.5: War Hydra uses core stats (AS 5, not renegade AS 4)", () => {
    saveSupplementVersion("de-renegade", "v1.5");
    const army = loadArmy("de-renegade-draft");
    const hydra = defined(army.units.find((u) => u.id.startsWith("war-hydra")));
    expect(hydra.stats[0].AS).toBe("5");
  });

  it("v1.5.2.2 draft: War Hydra uses renegade variant (AS 4)", () => {
    saveSupplementVersion("de-renegade", "v1.5.2.2");
    const army = loadArmy("de-renegade-draft");
    const hydra = defined(army.units.find((u) => u.id.startsWith("war-hydra")));
    expect(hydra.stats[0].AS).toBe("4");
  });

  it("v1.5: War Hydra does not have 'if one head is severed' rule", () => {
    saveSupplementVersion("de-renegade", "v1.5");
    const army = loadArmy("de-renegade-draft");
    const hydra = defined(army.units.find((u) => u.id.startsWith("war-hydra")));
    const ruleIds = hydra.specialRules.map((r) => r.id);
    expect(ruleIds).not.toContain("if one head is severed");
  });

  it("v1.5.2.2 draft: War Hydra has 'if one head is severed' rule", () => {
    saveSupplementVersion("de-renegade", "v1.5.2.2");
    const army = loadArmy("de-renegade-draft");
    const hydra = defined(army.units.find((u) => u.id.startsWith("war-hydra")));
    const ruleIds = hydra.specialRules.map((r) => r.id);
    expect(ruleIds).toContain("if one head is severed");
  });

  it("v1.5: Witch Elves Murderous is still v1.5 (stable alias)", () => {
    saveSupplementVersion("de-renegade", "v1.5");
    const army = loadArmy("de-renegade-draft");
    const we = defined(army.units.find((u) => u.id.startsWith("witch-elves")));
    const murderous = we.specialRules.find(
      (r) => r.displayName === "Murderous",
    );
    expect(murderous?.id).toBe("murderous-v1.5");
  });

  it("v1.5: War Hydra stomp is D3 (core, not renegade D3+1)", () => {
    saveSupplementVersion("de-renegade", "v1.5");
    const army = loadArmy("de-renegade-draft");
    const hydra = defined(army.units.find((u) => u.id.startsWith("war-hydra")));
    expect(hydra.stomp).toBe("D3");
  });

  it("v1.5: Hekarti's Blessing shows 'once per game' (not 'once per turn')", () => {
    saveSupplementVersion("de-renegade", "v1.5");
    const army = loadArmy("de-renegade-draft");
    startGame(army);
    saveRound(1);
    // Hekarti's Blessing is listed with the Sorceress's spells
    const sorceress = defined(army.units.find((u) => u.isCaster));
    saveSpellSelections({
      [sorceress.id]: { "dark-magic:1:Word of Pain": true },
    });
    const html = renderMagicPanel(army, "conjuration", ["enchantment", "hex"]);
    expect(html).toContain("Once per game");
    expect(html).not.toContain("Once per turn");
  });

  it("v1.5.2.2 draft: Hekarti's Blessing shows 'once per turn' (draft version)", () => {
    saveSupplementVersion("de-renegade", "v1.5.2.2");
    const army = loadArmy("de-renegade-draft");
    startGame(army);
    saveRound(1);
    // Hekarti's Blessing is listed with the Sorceress's spells
    const sorceress = defined(army.units.find((u) => u.isCaster));
    saveSpellSelections({
      [sorceress.id]: { "dark-magic:1:Word of Pain": true },
    });
    const html = renderMagicPanel(army, "conjuration", ["enchantment", "hex"]);
    expect(html).toContain("Once per turn");
    expect(html).not.toContain("Once per game");
  });

  it("v1.5: caster has no naggaroth-renegade faction lore", () => {
    saveSupplementVersion("de-renegade", "v1.5");
    const army = loadArmy("de-renegade-draft");
    const casters = army.units.filter(
      (u) => u.factionLores && u.factionLores.length > 0,
    );
    expect(casters.length).toBeGreaterThan(0);
    for (const c of casters) {
      expect(c.factionLores).not.toContain("naggaroth-renegade");
    }
  });

  it("v1.5.2.2 draft: caster has naggaroth-renegade faction lore (Power of Darkness)", () => {
    saveSupplementVersion("de-renegade", "v1.5.2.2");
    const army = loadArmy("de-renegade-draft");
    const casters = army.units.filter(
      (u) => u.factionLores && u.factionLores.length > 0,
    );
    expect(casters.length).toBeGreaterThan(0);
    const hasRenegade = casters.some((c) =>
      c.factionLores.includes("naggaroth-renegade"),
    );
    expect(hasRenegade).toBe(true);
  });
});

describe("Death Hag on a Cauldron of Blood joins Witch Elves", () => {
  afterEach(() => saveSupplementVersion("de-renegade", "v1.5"));

  /** The draft list's Death Hag on her Cauldron, and units to join */
  const pieces = () => {
    const army = loadArmy("de-renegade-draft");
    /** @param {string} key */
    const unit = (key) =>
      defined(army.units.find((u) => u.id.startsWith(`${key}.`)));
    const witchElves = unit("witch-elves");
    return {
      hag: unit("death-hag"),
      witchElves,
      // the list has none: Witch Elves under another name
      executioners: { ...witchElves, id: "har-ganeth-executioners.x" },
      darkRiders: unit("dark-riders"),
    };
  };

  it("v1.5.2.2: Witch Elves only (not Executioners: she gives them her Blessings)", () => {
    saveSupplementVersion("de-renegade", "v1.5.2.2");
    const { hag, witchElves, executioners, darkRiders } = pieces();
    expect(joinBlockers(hag, witchElves)).toEqual([]);
    expect(joinBlockers(hag, executioners)).not.toEqual([]);
    expect(joinBlockers(hag, darkRiders)).not.toEqual([]);
  });

  it("v1.5: Witch Elves only", () => {
    saveSupplementVersion("de-renegade", "v1.5");
    const { hag, witchElves, executioners, darkRiders } = pieces();
    expect(joinBlockers(hag, witchElves)).toEqual([]);
    expect(joinBlockers(hag, executioners)).not.toEqual([]);
    expect(joinBlockers(hag, darkRiders)).not.toEqual([]);
  });
});
