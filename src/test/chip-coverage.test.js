import { defined, findAll, partial } from "./typed.js";
import { find, byId } from "../dom.js";
import { FORMATION_RULES } from "../core/rules/formations.js";
import { addCombatProfile } from "../parsers/derive.js";
import { describe, it, expect } from "vitest";
import { renderGameScreen } from "../screens/game.js";
import { hasRule } from "../utils/rules.js";
import { stepInfo, opponentPhaseInfo } from "../core/rules/step-chips.js";
import { renderOpponentTurnScreen } from "../screens/opponent-turn.js";
import { PHASES } from "../phases.js";
import {
  savePhaseIndex,
  saveCharacterAssignments,
  saveIsOpponentTurn,
  getPhaseIndex,
  currentGame,
} from "../state.js";
import { getAllSubPhases } from "../phases.js";
import { getApp, loadArmy, startGame } from "./helpers.js";

const all = getAllSubPhases();
const STEPS = all.map((s) => s.subPhase.id);
const ARMIES = [
  "bretonnian-exiles",
  "bretonnia",
  "dark-elves",
  "wood-elves",
  "vampire-counts",
  "lizardmen",
  "grand-cathay",
  "ogre-kingdoms",
];

/**
 * Combat cards show Poisoned Attacks under each weapon that has it, not
 * as a chip: a blowpipe's or javelins' isn't for combat at all
 * @param {string} name
 */
const combatWeaponRule = (name) => /^Poisoned Attacks\b/.test(name);

/** what the page shows as chips: their keys, and their names */
function pageChips() {
  const els = findAll(getApp(), "[data-info]");
  return {
    keys: new Set(els.map((b) => b.dataset.info)),
    names: els.map((b) =>
      b.textContent.trim().replace(/^\S+\s(?=Charmed)/u, ""),
    ),
  };
}

it("every rule and item of your opponent's phase is a chip on the page", () => {
  const missing = [];
  for (const fx of ARMIES) {
    localStorage.clear();
    saveCharacterAssignments({});
    const army = loadArmy(fx);
    startGame(army);
    saveIsOpponentTurn(true);
    PHASES.forEach((phase, i) => {
      savePhaseIndex(i);
      renderOpponentTurnScreen(army);
      const { keys, names } = pageChips();
      for (const [, chips] of opponentPhaseInfo(army, phase, currentGame()))
        for (const c of chips)
          if (
            !FORMATION_RULES.includes(c.name.replace(/ \(.*\)$/, "")) &&
            !(phase.id === "combat" && combatWeaponRule(c.name)) &&
            !keys.has(c.key) &&
            !names.some((n) => n.includes(c.name))
          )
            missing.push(`${fx} ${phase.id}: ${c.name}`);
    });
    // no old panels on your opponent's turn
    expect(getApp().textContent).not.toContain("Special Rules This Phase");
  }
  expect(missing).toEqual([]);
});

it("every rule and item of a chip step is a chip on the page", () => {
  const missing = [];
  for (const fx of ARMIES) {
    localStorage.clear();
    saveCharacterAssignments({});
    const army = loadArmy(fx);
    startGame(army);
    for (const step of STEPS) {
      const idx = all.findIndex((s) => s.subPhase.id === step);
      savePhaseIndex(idx);
      renderGameScreen(army);
      // a step this army skips forwards to the next: checked there
      if (getPhaseIndex() !== idx) continue;
      const keys = new Set(
        findAll(getApp(), "[data-info]").map((b) => b.dataset.info),
      );
      const names = new Set(
        findAll(getApp(), "[data-info]").map((b) =>
          b.textContent.trim().replace(/^\S+\s(?=Charmed)/u, ""),
        ),
      );
      const info = stepInfo(army, step, all[idx].phase.id, currentGame());
      for (const [, chips] of info)
        for (const c of chips)
          if (
            !FORMATION_RULES.includes(c.name.replace(/ \(.*\)$/, "")) &&
            !(step === "choose-fight" && combatWeaponRule(c.name)) &&
            !keys.has(c.key) &&
            ![...names].some((n) => n.includes(c.name))
          )
            missing.push(`${fx} ${step}: ${c.name}`);
    }
  }
  expect(missing).toEqual([]);
});

it("a chip opens its rule in the sheet; ✕ closes it", async () => {
  const { installInfoModal } = await import("../tools/info-sheet.js");
  installInfoModal();
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("bretonnia");
  startGame(army);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "declare-charges"));
  renderGameScreen(army);
  const chip = defined(
    findAll(getApp(), "[data-info]").find((b) =>
      b.textContent.includes("Virtue of the Impetuous Knight"),
    ),
  );
  chip.click();
  const sheet = byId("info-sheet");
  expect(sheet.textContent).toContain("Gains Impetuous");
  find(sheet, "button[data-close]").click();
  expect(document.getElementById("info-sheet")).toBeNull();
});

it("a war machine's cannon rules aren't on its combat card (its crew fight)", async () => {
  const { buildCombatEntries } = await import("../combat/rules/combat-data.js");
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("bretonnian-exiles");
  startGame(army);
  const card = defined(
    buildCombatEntries(army, currentGame()).find(
      (c) => c.unitName === "Bombard",
    ),
  );
  expect(card.combatRules.join()).not.toMatch(/Multiple Wounds/);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
  renderGameScreen(army);
  const bombardCard = defined(
    findAll(getApp(), "main [data-card]").find((el) =>
      el.textContent.includes("Bombard"),
    ),
  );
  expect(bombardCard.textContent).not.toContain("Multiple Wounds");
  // but its shooting still has it
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "shoot"));
  renderGameScreen(army);
  expect(getApp().textContent).toContain("Multiple Wounds");
});

it("your opponent's turn: a Magic panel with your Wizards and the Oaken Stave", () => {
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("wood-elves");
  startGame(army);
  saveIsOpponentTurn(true);
  savePhaseIndex(0);
  renderOpponentTurnScreen(army);
  const panels = findAll(getApp(), "main h3").map((h) =>
    h.closest("[data-panel]"),
  );
  const magic = panels.find(
    (p) => find(defined(p), "h3").textContent === "Magic",
  );
  expect(defined(magic).textContent).toContain("Oaken Stave");
  expect(defined(magic).textContent).toContain("Wizard");
  expect(defined(magic).textContent).toContain("Miscast");
  const units = defined(
    panels.find((p) => find(defined(p), "h3").textContent === "Your Units"),
  );
  expect(units?.textContent ?? "").not.toContain("Oaken Stave");
});

it("the opponent's Strategy: Your Units and the Magic panel show stacked MR", () => {
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("wood-elves");
  const unit = defined(army.units.find((u) => u.magicResistance));
  expect(unit).toBeTruthy();
  startGame(army);
  saveIsOpponentTurn(true);
  savePhaseIndex(0);
  renderOpponentTurnScreen(army);
  const panelOf = (title) =>
    findAll(getApp(), "main h3")
      .find((h) => h.textContent === title)
      ?.closest("div");
  expect(defined(panelOf("Your Units")).textContent).toContain(
    `MR:${unit.magicResistance}`,
  );
  // the Magic panel is the same as Movement's
  expect(defined(panelOf("Magic")).textContent).toContain(
    `MR:${unit.magicResistance}`,
  );
});

it("a destroyed unit fades, not the character with it", async () => {
  const { saveUnitStatus } = await import("../state.js");
  localStorage.clear();
  const army = loadArmy("bretonnian-exiles");
  const host = defined(
    army.units.find((u) => /knights? of the realm/i.test(u.name)),
  );
  const ch = defined(army.units.find((u) => /paladin/i.test(u.name)));
  expect(host && ch, army.units.map((u) => u.name).join(", ")).toBeTruthy();
  saveCharacterAssignments({ [ch.id]: host.id });
  startGame(army);
  saveUnitStatus(host.id, "destroyed", true);
  /** the character's name on the page: whether it's faded */
  const faded = (text) => {
    const els = findAll(getApp(), "main *").filter((el) =>
      // its own text (a GENERAL / BSB tag may follow it)
      [...el.childNodes].some(
        (n) =>
          n.nodeType === 3 && defined(n.textContent).trim().startsWith(text),
      ),
    );
    expect(els.length).toBeGreaterThan(0);
    return els.some((el) => el.closest(".opacity-60"));
  };
  /** and the unit's own part is */
  const unitFaded = () =>
    getApp().querySelectorAll("main .opacity-60").length > 0;
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
  renderGameScreen(army);
  expect(faded(ch.name)).toBe(false);
  expect(unitFaded()).toBe(true);
  saveIsOpponentTurn(true);
  savePhaseIndex(PHASES.findIndex((p) => p.id === "shooting"));
  renderOpponentTurnScreen(army);
  expect(faded(ch.name)).toBe(false);
  expect(unitFaded()).toBe(true);
});

it("a destroyed unit's characters go on alone, and rejoin if the losses are undone", async () => {
  const { saveUnitStatus } = await import("../state.js");
  const { joinedCharacters } = await import("../core/rules/characters.js");
  localStorage.clear();
  const army = loadArmy("bretonnian-exiles");
  const host = defined(
    army.units.find((u) => /knights? of the realm/i.test(u.name)),
  );
  const ch = defined(army.units.find((u) => /paladin/i.test(u.name)));
  saveCharacterAssignments({ [ch.id]: host.id });
  startGame(army);
  expect(joinedCharacters(army, {}, currentGame()).isJoined(ch.id)).toBe(true);
  saveUnitStatus(host.id, "destroyed", true);
  expect(joinedCharacters(army, {}, currentGame()).isJoined(ch.id)).toBe(false);
  expect(
    joinedCharacters(army, { keepDestroyed: true }, currentGame()).isJoined(
      ch.id,
    ),
  ).toBe(true);
  // its own combat card
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
  renderGameScreen(army);
  const cards = findAll(getApp(), "main [data-card]").filter((el) =>
    el.querySelector(".font-semibold")?.textContent.startsWith(ch.name),
  );
  expect(cards.length).toBeGreaterThan(0);
  // a mistake: undone, it's back with its unit
  saveUnitStatus(host.id, "destroyed", false);
  expect(joinedCharacters(army, {}, currentGame()).isJoined(ch.id)).toBe(true);
});

it("a unit with both the General and the BSB: their edges, tags and lines", () => {
  localStorage.clear();
  const army = loadArmy("bretonnian-exiles");
  const host = defined(
    army.units.find((u) => /knights? of the realm/i.test(u.name)),
  );
  const general = defined(army.units.find((u) => u.isGeneral));
  const bsb = defined(army.units.find((u) => u.isBSB));
  saveCharacterAssignments({ [general.id]: host.id, [bsb.id]: host.id });
  startGame(army);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
  renderGameScreen(army);
  const card = defined(
    findAll(getApp(), "main [data-card]").find(
      (el) =>
        el.textContent.includes("GENERAL") && el.textContent.includes("BSB"),
    ),
  );
  expect(card).toBeTruthy();
  // no coloured edges: each named in its "Joined" strip, with its tag
  expect(card.innerHTML).not.toContain("border-l-wh");
  const strips = findAll(card, "[data-joined] > :first-child").map(
    (el) => el.textContent ?? "",
  );
  expect(strips.some((t) => t.includes("GENERAL"))).toBe(true);
  expect(strips.some((t) => t.includes("BSB"))).toBe(true);
  const text = card.textContent.replace(/\s+/g, " ");
  expect(text).toContain("Inspiring Presence:");
  expect(text).toContain("Hold Your Ground:");
});

it("a war machine's combat card has We're Not Paid to Fight", async () => {
  const { buildCombatEntries } = await import("../combat/rules/combat-data.js");
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("bretonnian-exiles");
  startGame(army);
  const card = defined(
    buildCombatEntries(army, currentGame()).find(
      (c) => c.unitName === "Bombard",
    ),
  );
  expect(card.combatRules).toContain("We're Not Paid to Fight");
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
  renderGameScreen(army);
  const chip = defined(
    findAll(getApp(), "[data-info]").find(
      (b) => b.textContent.trim() === "We're Not Paid to Fight",
    ),
  );
  expect(chip).toBeTruthy();
  chip.click();
  expect(byId("info-sheet").textContent).toContain("crew abandon it");
});

it("the rule sheet lists every unit with the rule, by unit name", () => {
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("bretonnian-exiles");
  startGame(army);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "declare-charges"));
  renderGameScreen(army);
  const chip = defined(
    findAll(getApp(), "[data-info]").find(
      (b) => b.textContent.trim() === "💨 Swiftstride",
    ),
  );
  chip.click();
  const sheet = defined(byId("info-sheet").textContent);
  expect(sheet).toContain("Mounted Yeomen x6");
  expect(sheet).toContain("Paladin");
  expect(sheet).toContain("Pegasus Knights x6");
  expect(sheet).not.toContain("Mounted Yeoman ");
  byId("info-sheet").remove();
});

it("Kingdom of Bretonnia: small words stay lower-case", async () => {
  const { formatSlug } = await import("../utils/format.js");
  expect(formatSlug("kingdom-of-bretonnia")).toBe("Kingdom of Bretonnia");
  expect(formatSlug("the-empire-of-man")).toBe("The Empire of Man");
});

it("Rally Leadership: the General's and BSB's aids named after them, not a text box", () => {
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("bretonnian-exiles");
  startGame(army);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "rally"));
  renderGameScreen(army);
  const text = getApp().textContent;
  expect(text).not.toContain("Units within 12");
  const icons = getApp().querySelectorAll(
    '[data-info="aid:inspiring-presence"], [data-info="aid:hold-your-ground"]',
  );
  expect(icons).toHaveLength(2);
});

it("the musician's 🎺 opens Quick Time on Remaining Moves", () => {
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("bretonnian-exiles");
  startGame(army);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "remaining-moves"));
  renderGameScreen(army);
  expect(getApp().textContent).toContain("Quick Time");
  const horn = find(getApp(), '[data-info="rule:quick time:plain"]');
  expect(horn).toBeTruthy();
  horn.click();
  const sheet = defined(byId("info-sheet").textContent);
  expect(sheet).toContain("within 8");
  expect(sheet).toContain("Yeomen Guard x33");
  byId("info-sheet").remove();
});

it("Levies get no 👑 or 🚩", () => {
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("bretonnian-exiles");
  const yeomen = defined(army.units.find((u) => u.name === "Yeoman Guard"));
  // as if they were Levies
  yeomen.specialRules = [
    ...(yeomen.specialRules ?? []),
    partial({ id: "levies", displayName: "Levies" }),
  ];
  addCombatProfile(yeomen); // re-worked out, as when the army is read
  startGame(army);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
  renderGameScreen(army);
  const card = defined(
    findAll(getApp(), "main [data-card]").find((el) =>
      el.textContent.includes("Yeomen Guard"),
    ),
  );
  expect(card.querySelector('[data-info^="aid:"]')).toBeNull();
});

it("Peasantry: no vow-bearer's Ld by the peasants; Levies show their rule on Rally", () => {
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("bretonnia");
  startGame(army);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "rally"));
  renderGameScreen(army);
  const row = defined(
    findAll(getApp(), "main [data-card]").find((el) =>
      el.textContent.includes("Peasant Bowmen"),
    ),
  );
  expect(row.querySelector("svg")).toBeNull();
  // a vow-bearer's line names their vow, and says what peasants may use
  const vow = defined(getApp().querySelector('main [data-info^="aid:vow:"]'));
  expect(vow.textContent).toContain("Vow");
  expect(
    vow.closest("[data-row]")?.querySelector("[data-row-name] svg"),
  ).toBeTruthy();
  expect(row.querySelector('[data-info^="aid:"]')).toBeNull(); // Levies
  expect(row.textContent).toContain("Levies");
  // and its sheet has the vow's own rule too
  expect(
    getApp().querySelectorAll('[data-info^="rule:the knights vow"]'),
  ).toHaveLength(0);
});

describe("combat cards show the rules that change a combat", () => {
  const chipsOn = (fx) => {
    localStorage.clear();
    saveCharacterAssignments({});
    const army = loadArmy(fx);
    startGame(army);
    savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
    renderGameScreen(army);
    return (name) =>
      findAll(getApp(), "main [data-card]")
        .filter((el) => el.textContent.includes(name))
        .flatMap((el) =>
          findAll(el, "[data-info]").map((b) => b.textContent.trim()),
        );
  };
  it.each([
    ["bretonnian-exiles", "The Green Knight", "Ethereal"],
    ["vampire-counts", "Tomb Banshee", "Terror"],
    ["vampire-counts", "Tomb Banshee", "Indomitable (1)"],
    ["vampire-counts", "Blood Knight", "Flammable"],
    ["mc-skeleton-horde", "Tomb Prince", "Indomitable (2)"],
    ["trolls", "Kevin", "Giant Attacks"],
    ["trolls", "Kevin", "Pick Up And..."],
    ["dark-elves", "Doomfire Warlock", "Dark Runes"],
  ])("%s: %s has %s", (fx, unit, rule) => {
    expect(
      chipsOn(fx)(unit).some((c) =>
        // after any icon (💀 Terror)
        c
          .replace(/^\p{Extended_Pictographic}\s*/u, "")
          .startsWith(rule.replace(/ \(.*/, "")),
      ),
    ).toBe(true);
  });

  it("Mercenaries get no 👑 or 🚩", () => {
    const army = loadArmy("trolls");
    localStorage.clear();
    saveCharacterAssignments({});
    startGame(army);
    savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
    renderGameScreen(army);
    const card = defined(
      findAll(getApp(), "main [data-card]").find((el) =>
        el.textContent.includes("Pebble"),
      ),
    );
    expect(card.querySelector('[data-info^="aid:"]')).toBeNull();
  });
});

it("findAnyRule: by name or alias, apostrophes and footnote marks ignored", async () => {
  const { findAnyRule } = await import("../data/special-rules.js");
  expect(findAnyRule("The Exile's Vow")?.id).toBe("exile's vow");
  expect(findAnyRule("the exile’s vow")?.id).toBe("exile's vow");
  expect(findAnyRule("The Knight's Vow")?.id).toBe("the knights vow");
  expect(findAnyRule("*Giant Attacks")?.displayName).toBe("Giant Attacks");
});

it("combat cards: a vow-bearer's helm opens their vow", () => {
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("bretonnia");
  startGame(army);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
  renderGameScreen(army);
  const card = defined(
    findAll(getApp(), "main [data-card]").find((el) =>
      el.textContent.includes("Knights of the Realm"),
    ),
  );
  expect(
    card.querySelector('[data-info^="rule:the knights vow"]'),
  ).toBeTruthy();
});

it("the opponent's Strategy: Your Units have T, W, saves, Ld aids and losses", () => {
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("bretonnia");
  startGame(army);
  saveIsOpponentTurn(true);
  savePhaseIndex(0);
  renderOpponentTurnScreen(army);
  const units = defined(
    defined(
      findAll(getApp(), "main h3").find((h) => h.textContent === "Your Units"),
    ).closest("section"),
  );
  expect(units.textContent).toContain("T:");
  expect(units.querySelector("[data-casualty-unit]")).toBeTruthy();
  // Inspiring Presence and Hold Your Ground, by the General and BSB
  expect(
    units.querySelector('[data-info="aid:inspiring-presence"]'),
  ).toBeTruthy();
  expect(
    units.querySelector('[data-info="aid:hold-your-ground"]'),
  ).toBeTruthy();
});

it("a lord with only a lance also fights with his hand weapon", () => {
  const army = loadArmy("dark-elves");
  const dreadlord = defined(army.units.find((u) => /Dreadlord/.test(u.name)));
  expect(dreadlord.weapons.map((w) => w.name)).toEqual([
    "Hand Weapon",
    "Lance",
  ]);
});

it("a rule's chip keeps its parameter: Hatred (High Elves)", () => {
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("dark-elves");
  startGame(army);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
  renderGameScreen(army);
  const chips = findAll(getApp(), "main [data-info]").map((b) =>
    b.textContent.trim(),
  );
  expect(chips).toContain("Hatred (High Elves)");
  expect(chips).not.toContain("Hatred");
});

it("breath weapons can't Stand & Shoot", async () => {
  const { renderShootingContext } =
    await import("../shooting/views/shooting.js");
  const army = loadArmy("dark-elves");
  // the Black Dragon's breath is a shooting weapon on your turn…
  expect(renderShootingContext(army)).toMatch(/Breath/);
  // …but not a charge reaction
  expect(renderShootingContext(army, { chargeReaction: true })).not.toMatch(
    /Breath/,
  );
});

it("Terror's reminder has its text on your opponent's charge table too", () => {
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("dark-elves");
  startGame(army);
  saveIsOpponentTurn(true);
  savePhaseIndex(PHASES.findIndex((p) => p.id === "movement"));
  renderOpponentTurnScreen(army);
  const lines = findAll(getApp(), "main p")
    .map((p) => p.textContent.trim())
    .filter((t) => t.startsWith("💀 Terror:"));
  expect(lines.length).toBeGreaterThan(0);
  // on their turn, the Fear it causes is what matters
  for (const t of lines) expect(t).toMatch(/Causes Fear/);
});

it("Terror and Fear don't rely on colour: an icon, and a bar by the text", () => {
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("dark-elves");
  startGame(army);
  saveIsOpponentTurn(true);
  savePhaseIndex(PHASES.findIndex((p) => p.id === "movement"));
  renderOpponentTurnScreen(army);
  const terror = findAll(getApp(), "[data-info^='rule:terror:']");
  expect(terror.length).toBeGreaterThan(0);
  for (const b of terror) expect(b.textContent).toMatch(/^💀 Terror/);
  const swift = findAll(getApp(), "[data-info^='rule:swiftstride:']");
  for (const b of swift) expect(b.textContent).toMatch(/^💨 Swiftstride/);
  const frenzy = findAll(getApp(), "[data-info^='rule:frenzy:']");
  expect(frenzy.length).toBeGreaterThan(0);
  for (const b of frenzy) expect(b.textContent).toMatch(/^🤪 Frenzy/);
  expect(find(getApp(), "[data-must-not-miss='frenzy']").textContent).toMatch(
    /^🤪 Frenzy:/,
  );
  const line = find(getApp(), "[data-must-not-miss='terror']");
  expect(line.className).toContain("border-l-2");
  expect(line.className).not.toMatch(/text-wh-red/);
});

it("breath weapons: the Breath Weapon chip, and their notes in full", async () => {
  const { RANGED_WEAPONS } = await import("../data/weapons.js");
  for (const [key, w] of Object.entries(RANGED_WEAPONS))
    for (const r of w.rules || [])
      expect(r === "Breath Weapon" || !/^Breath Weapon\./.test(r), key).toBe(
        true,
      );
  expect(RANGED_WEAPONS["briny breath"].rules).toEqual(["Breath Weapon"]);
  expect(RANGED_WEAPONS["briny breath"].notes).toEqual([
    "Units it wounds: -1 Initiative until your next Start of Turn.",
  ]);
  // on a shooting card, Breath Weapon is a chip
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("dark-elves");
  startGame(army);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "shoot"));
  renderGameScreen(army);
  const chips = findAll(getApp(), "main [data-info]").map((b) =>
    b.textContent.trim(),
  );
  expect(chips).toContain("Breath Weapon");
  // a breath weapon hits automatically: no BS on its line
  const line = findAll(getApp(), "main span").find(
    (el) => el.textContent.trim() === "Noxious Breath",
  )?.parentElement;
  expect(line, "Noxious Breath line").toBeTruthy();
  expect(defined(line).textContent).not.toMatch(/BS\d/);
  expect(getApp().textContent).toContain("-1 Weapon Skill");
});

it("Peasantry: the Exile's Vow lends no Ld (it replaces the Knight's Vow); a Grail Vow names itself", async () => {
  const { buildLeadershipAids } =
    await import("../combat/rules/leadership-data.js");
  const exiles = loadArmy("bretonnian-exiles");
  const lenders = buildLeadershipAids(exiles, undefined, currentGame()).vow
    .lenders;
  const lends = (/** @type {RegExp} */ name) =>
    lenders.has(defined(exiles.units.find((u) => name.test(u.name))).id);
  expect(lends(/^Baron/)).toBe(false);
  expect(lends(/^Pegasus Knight/)).toBe(false);
  expect(lends(/^Knight of the Realm/)).toBe(true);
  // the Knight's Vow is gone from an exile, whose own vow's chip shows
  const baron = defined(exiles.units.find((u) => /^Baron/.test(u.name)));
  expect(hasRule(baron, "the knights vow")).toBe(false);
  expect(hasRule(baron, "exile's vow")).toBe(true);
  localStorage.clear();
  saveCharacterAssignments({});
  startGame(exiles);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
  renderGameScreen(exiles);
  const card = defined(
    findAll(getApp(), "main [data-card]").find((el) =>
      el.textContent.includes("Baron"),
    ),
  );
  expect(card.querySelector('[data-info^="rule:the knights vow"]')).toBeNull();
  expect(
    card.querySelector('[data-info^="rule:exile\'s vow:choose-fight"]'),
  ).toBeTruthy();
  const bret = loadArmy("bretonnia");
  const grail = defined(bret.units.find((u) => /Grail Knight/.test(u.name)));
  expect(
    buildLeadershipAids(bret, undefined, currentGame()).vow.lenders.get(
      grail.id,
    )?.name,
  ).toBe("The Grail Vow");
});
