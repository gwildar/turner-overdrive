/**
 * What each panel describes (PanelView), read as data: the renderer is
 * tested in widgets.test.js
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { renderPanel } from "../widgets/render.js";
import { saveUnitStatus, currentGame } from "../state.js";
import { loadArmy, startGame, getApp, chooseAllSpells } from "./helpers.js";
import {
  saveCharacterAssignments,
  savePhaseIndex,
  saveCasualties,
} from "../state.js";
import { getAllSubPhases, PHASES } from "../phases.js";
import { renderGameScreen } from "../screens/game.js";
import { unitsView } from "../steps/views/units-panel.js";
import { startOfTurnRollsView } from "../steps/views/effects-panels.js";
import fs from "node:fs";
import { bbToList } from "../parsers/from-battle-builder.js";
import catalog from "../data/battle-builder-catalog.json";
import { setStepInfo, resetCoverage } from "../core/views/chip-coverage.js";
import { stepInfo } from "../core/rules/step-chips.js";
import { leadershipView } from "../combat/views/leadership-panel.js";
import { combatView } from "../combat/views/combat-card.js";
import { blessingControl } from "../combat/views/controls-band.js";
import { defensiveView } from "../combat/views/your-units.js";
import {
  lossesView,
  armyStatusView,
  regrowBands,
} from "../scoring/views/losses.js";
import {
  movementStatsView,
  reserveMoveView,
} from "../movement/views/movement.js";
import { chargeView } from "../movement/views/charge.js";
import { fleeView } from "../movement/views/flee.js";
import { randomMoverView } from "../movement/views/random-mover.js";
import { shootingView } from "../shooting/views/shooting.js";
import { magicView, opponentMagicView } from "../magic/views/magic.js";
import { opponentPhaseInfo } from "../core/rules/step-chips.js";
import { MISFIRE_TABLES } from "../data/weapons.js";
import { spellCastControl } from "../magic/views/cast-control.js";
import { parseArmyList } from "../army.js";
import squigs from "./fixtures/orc-and-goblin-squigs.owb.json";

beforeEach(() => localStorage.clear());
afterEach(() => setStepInfo(null));

/**
 * A step's view of the Exiles
 * @param {string} step
 * @param {import("../types").PhaseId} phase
 * @param {(army: import("../types").Army) => import("../widgets/types").PanelView | null} viewOf
 */
function exiles(step, phase, viewOf) {
  const army = loadArmy("bretonnian-exiles");
  resetCoverage();
  setStepInfo(stepInfo(army, step, phase, currentGame()));
  const view = viewOf(army);
  if (!view) throw new Error("no view");
  return view;
}

/** @param {import("../widgets/types").PanelView} view @param {string} name */
const rowNamed = (view, name) => {
  const row = view.rows.find((r) => r.name === name);
  if (!row) throw new Error(`no row ${name}: ${view.rows.map((r) => r.name)}`);
  return row;
};

describe("Rally Leadership", () => {
  const view = () =>
    exiles("rally", "strategy", (a) =>
      leadershipView(a, "Rally Leadership", { rally: true }),
    );

  it("shows the musician's +1 as a change to Ld", () => {
    const row = rowNamed(view(), "Yeomen Guard");
    expect(row.count).toBe("x33");
    expect(row.pills[0]).toMatchObject({ label: "Ld", value: "7", was: "6" });
    expect(row.icons).toContain("🎺");
  });

  it("gives the BSB its icon and its aid as a chip", () => {
    const row = rowNamed(view(), "Paladin");
    expect(row.icons).toContain("🚩");
    expect(row.chips.map((c) => c.name)).toContain("Hold Your Ground");
  });
});

describe("Rally Leadership, with the General and BSB joined", () => {
  it("names them after the unit, with their aids", () => {
    const army = loadArmy("bretonnian-exiles");
    const id = (/** @type {(u: import("../types").Unit) => boolean} */ f) =>
      army.units.find(f)?.id ?? "";
    const knights = id((u) => /^Pegasus Knight/.test(u.name));
    saveCharacterAssignments({
      [id((u) => Boolean(u.isGeneral))]: knights,
      [id((u) => Boolean(u.isBSB))]: knights,
    });
    resetCoverage();
    setStepInfo(stepInfo(army, "rally", "strategy", currentGame()));
    const view = leadershipView(army, "Rally Leadership", { rally: true });
    const row = view?.rows.find((r) => r.unitId === knights);
    expect(row?.joined.map((j) => [j.name, j.chips.map((c) => c.key)])).toEqual(
      [
        ["Baron", ["aid:inspiring-presence"]],
        ["Paladin", ["aid:hold-your-ground"]],
      ],
    );
  });
});

describe("Movement", () => {
  const view = () =>
    exiles("remaining-moves", "movement", (a) => movementStatsView(a));

  it("puts Movement and march in one pill, then the Ld, and flying on a line", () => {
    expect(rowNamed(view(), "Pegasus Knights").pills).toEqual([
      expect.objectContaining({
        label: "Move",
        value: '7" · March 14"',
      }),
      // its test to march on the ground
      expect.objectContaining({ label: "Ld" }),
    ]);
    expect(rowNamed(view(), "Pegasus Knights").lines).toEqual([
      expect.objectContaining({
        lead: "Fly",
        text: '10" · March 20", no Ld test',
      }),
    ]);
    expect(rowNamed(view(), "Yeomen Guard").pills[0].value).toBe(
      '4" · March 8"',
    );
  });
});

describe("Reserve Move", () => {
  it("lists who may make one, and how far", () => {
    const v = exiles("reserve-moves", "shooting", (a) => reserveMoveView(a));
    expect(v.rows.map((r) => `${r.name} ${r.count}`)).toEqual([
      "Mounted Yeomen x6",
    ]);
    expect(v.rows[0].pills[0]).toMatchObject({ label: "Move", value: '8"' });
    expect(v.intro).toContain("basic move (no march)");
  });
});

describe("Max Declarable Charge", () => {
  const view = () =>
    exiles("declare-charges", "movement", (a) => chargeView(a));

  it("puts the charge in a pill, and what changes it in chips", () => {
    const row = rowNamed(view(), "Paladin");
    expect(row.pills).toEqual([
      expect.objectContaining({ label: "Charge", value: 'Fly 22" / 19"' }),
    ]);
    const names = row.chips.map((c) => c.name);
    expect(names).toContain("Swiftstride");
    expect(names).toContain("Impetuous");
    // its must-not-miss text goes with the chip, in the unit's own band
    expect(row.chips.find((c) => c.name === "Impetuous")?.inline).toBe(true);
  });

  it("explains the Fear test, and says who doesn't take it", () => {
    const v = view();
    expect(v.intro).toContain("takes a Leadership test first");
    expect(rowNamed(v, "The Green Knight").lines).toContainEqual(
      expect.objectContaining({ text: "No Fear test (Immune to Psychology)" }),
    );
  });

  it("lists a unit's characters as joined, not as a line", () => {
    const army = loadArmy("bretonnian-exiles");
    const baron = army.units.find((u) => u.name === "Baron")?.id ?? "";
    const knights =
      army.units.find((u) => u.name === "Knight of the Realm")?.id ?? "";
    saveCharacterAssignments({ [baron]: knights });
    resetCoverage();
    setStepInfo(stepInfo(army, "declare-charges", "movement", currentGame()));
    const row = chargeView(army)?.rows.find((r) => r.unitId === knights);
    expect(row?.joined.map((j) => j.name)).toEqual(["Baron"]);
    expect(row?.lines.map((l) => l.text).join(" ")).not.toContain("Baron");
  });

  it("shows Drilled: the unit may redress its ranks before it charges", () => {
    const army = parseArmyList(
      /** @type {any} */ ({
        name: "Test",
        army: "high-elf-realms",
        core: [
          {
            id: "dark-elf-warriors.1",
            name_en: "Warriors",
            strength: 20,
            options: [{ name_en: "Drilled", active: true }],
          },
        ],
      }),
    );
    resetCoverage();
    setStepInfo(stepInfo(army, "declare-charges", "movement", currentGame()));
    const chips = chargeView(army)?.rows[0].chips.map((c) => c.name);
    expect(chips).toContain("Drilled");
  });

  it("folds on the opponent's turn, its changes as lines", () => {
    const army = loadArmy("bretonnian-exiles");
    resetCoverage();
    const v = chargeView(army, { folded: true });
    expect(v?.fold).toBeTruthy();
    expect(v?.intro).toBeUndefined();
    const paladin = v?.rows.find((r) => r.name === "Paladin");
    expect(paladin?.chips).toEqual([]);
    expect(paladin?.lines.map((l) => l.text)).toContain('Swift +3"');
  });
});

describe("Flee Rolls", () => {
  it("one row per kind of roll: its dice, and who makes it", () => {
    const v = exiles("compulsory-moves", "movement", (a) => fleeView(a));
    expect(v.rows).toHaveLength(1);
    expect(v.rows[0].name).toBe("Swiftstride");
    expect(v.rows[0].pills[0]).toMatchObject({
      label: "Flee",
      value: "2D6 + D6 optional",
    });
    expect(v.rows[0].lines.map((l) => l.text).join(" | ")).toContain(
      "Baron, Paladin, Outcast Wizard, Mounted Yeomen x6, Pegasus Knights x6",
    );
  });
});

describe("Random Movers", () => {
  it("each mover's dice in a pill", () => {
    const army = parseArmyList(/** @type {any} */ (squigs));
    resetCoverage();
    const v = randomMoverView(army);
    expect(
      v?.rows.map((r) => [
        `${r.name}${r.count ? ` ${r.count}` : ""}`,
        r.pills[0]?.value,
      ]),
    ).toContainEqual(["Squig Hoppers x5", '3D6"']);
  });
});

describe("Units: the units no other panel showed", () => {
  /**
   * The Units panel's rows on a step of your turn: names and chip keys
   * @param {string} fixture
   * @param {string} step
   */
  function unitsRows(fixture, step) {
    saveCharacterAssignments({});
    const army = loadArmy(fixture);
    startGame(army);
    savePhaseIndex(getAllSubPhases().findIndex((s) => s.subPhase.id === step));
    renderGameScreen(army);
    const panel = [...getApp().querySelectorAll("main [data-panel]")].find(
      (p) => p.querySelector("h3")?.textContent?.trim() === "Units",
    );
    return [...(panel?.querySelectorAll("[data-row]") ?? [])].map((r) => [
      r
        .querySelector("[data-row-name]")
        ?.textContent?.replace(/\s+/g, " ")
        .trim(),
      [...r.querySelectorAll("[data-chips] [data-info]")].map(
        (c) => c.getAttribute("data-info")?.split(":")[1],
      ),
    ]);
  }

  it("shows the same units and chips as before (Exiles, start of turn)", () => {
    expect(unitsRows("bretonnian-exiles", "start-of-turn")).toEqual([
      ["The Green Knight", ["aura of the fay"]],
    ]);
  });

  it("shows the same units and chips as before (Trolls, command)", () => {
    expect(unitsRows("trolls", "command")).toEqual([
      ["Ser Krump Rockscoffa (Troll Hag) ✨ WIZARD", ["indiscriminate hunger"]],
      ["Flappy Rockscoffa (Troll Hag) ✨ WIZARD", ["indiscriminate hunger"]],
      [
        "Wazzock da Grand Vizzerler (Ogdruz) 👑 GENERAL✨ WIZARD",
        ["da troll calla"],
      ],
      ["Wazzock's Rockery (Troll Hag)", ["indiscriminate hunger"]],
      ["Pebble (Bonegrinder Giant)", ["mercenaries"]],
    ]);
  });

  it("has no pills: there's no number for the step", () => {
    const army = loadArmy("trolls");
    resetCoverage();
    const info = stepInfo(army, "command", "strategy", currentGame());
    setStepInfo(info);
    expect(unitsView(army, info)?.rows.flatMap((r) => r.pills)).toEqual([]);
  });

  it("a War Hydra's regrowing heads: a pip to tap per Wound lost", () => {
    const army = parseArmyList(
      bbToList(
        JSON.parse(
          fs.readFileSync(
            "src/test/fixtures/dark-elves-monster-mash.bb.json",
            "utf8",
          ),
        ),
        catalog,
      ),
    );
    startGame(army);
    const hydra = army.units.find((u) => /hydra/i.test(u.name));
    if (!hydra) throw new Error("no hydra");
    saveCasualties(hydra.id, 2);
    const [band] = regrowBands(hydra);
    expect(band.kind).toBe("controls");
    const counter = band.kind === "controls" ? band.counters?.[0] : undefined;
    expect(counter?.label).toBe("Heads");
    expect(counter?.pips?.hooks).toMatchObject({ regrowUnit: hydra.id });
    expect(counter?.pips?.valueKey).toBe("wounds");
  });
});

describe("Start of Turn Rolls", () => {
  it("each roll's unit, its rule as a chip, and a button to record it", () => {
    const army = loadArmy("trolls");
    resetCoverage();
    setStepInfo(stepInfo(army, "start-of-turn", "strategy", currentGame()));
    const v = startOfTurnRollsView(army);
    expect(v?.rows.length).toBeGreaterThan(0);
    for (const row of v?.rows ?? []) {
      expect(row.chips).toHaveLength(1); // its rule, not the unit's others
      const controls = row.bands.find((b) => b.kind === "controls");
      expect(
        controls?.kind === "controls" ? controls.controls[0].data : {},
      ).toHaveProperty("effectToggle");
    }
  });
});

describe("Shooting", () => {
  const view = () => exiles("shoot", "shooting", (a) => shootingView(a));
  /** @param {import("../widgets/types").RowView | undefined} row */
  const weaponsOf = (row) =>
    row?.bands.flatMap((b) => (b.kind === "weapons" ? b.weapons : [])) ?? [];

  it("a Bombard's weapons are lines of cells: range, S, AP", () => {
    const bombard = view()?.rows.find((r) => r.name === "Bombard");
    const ws = weaponsOf(bombard);
    expect(ws.map((w) => [w.name, w.cells.map((c) => c.text)])).toEqual([
      ["Bombard", ['48"', "S8", "AP-3"]],
      ["Grapeshot", ['12"', "S4", "AP-1"]],
    ]);
  });

  it("the Bombard weapon's rules are chips on its line", () => {
    const bombard = view()?.rows.find((r) => r.name === "Bombard");
    expect(weaponsOf(bombard)[0].chips.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        "Armour Bane (2)",
        "Cannon Fire",
        "Multiple Wounds (D3+1)",
      ]),
    );
  });

  it("the Bombard Misfire Table is a table band, rows as before", () => {
    const row = view()?.rows.find((r) => r.name === "Bombard Misfire Table");
    const band = row?.bands.find((b) => b.kind === "table");
    expect(band?.kind === "table" ? band.table.rows : null).toEqual(
      Object.values(MISFIRE_TABLES).find(
        (t) => t.name === "Bombard Misfire Table",
      )?.rows,
    );
  });

  it("a Bowman's line starts with BS; Volley Fire is once, with the name", () => {
    const bowmen = view()?.rows.find((r) => r.name === "Peasant Bowmen");
    const [longbow] = weaponsOf(bowmen);
    expect(longbow.cells[0].text).toBe("BS3");
    expect(bowmen?.chips.filter((c) => c.name === "Volley Fire")).toHaveLength(
      1,
    );
    expect(longbow.chips.map((c) => c.name)).not.toContain("Volley Fire");
  });
});

describe("Magic", () => {
  /** @param {string} step @param {import("../types").SpellType[]} types */
  const wizard = (step, types) =>
    exiles(step, step === "shoot" ? "shooting" : "strategy", (a) => {
      chooseAllSpells(a);
      return magicView(a, step, types);
    })?.rows.find((r) => r.name === "Outcast Wizard");
  /** @param {import("../widgets/types").RowView | undefined} row */
  const spellsOf = (row) =>
    row?.bands.flatMap((b) => (b.kind === "entries" ? b.entries : [])) ?? [];

  it("a Wizard's Level is a pill; the casting bonus a line", () => {
    const row = wizard("shoot", ["magic-missile", "magical-vortex"]);
    expect(row?.pills).toEqual([{ label: "Lvl", value: "3", tint: "magic" }]);
    expect(row?.lines[0]).toMatchObject({ text: "+2 to cast" });
  });

  it("each spell is an entry; a lasting one has today's cast button", () => {
    const row = wizard("conjuration", ["enchantment", "hex"]);
    const oaken = spellsOf(row).find((e) => e.title === "Oaken Shield");
    expect(oaken?.controls).toHaveLength(1);
    expect(JSON.parse(oaken?.controls[0].data.effectToggle ?? "{}")).toEqual({
      source: "spell",
      ownerId: row?.unitId,
      name: "Oaken Shield",
      effect: "the caster and their unit 5+ Ward.",
      until: "next-start",
      wholeUnit: true,
      unitId: row?.unitId,
    });
    expect(oaken?.controls[0].label).toBe("Cast?");
  });

  it("a spell cast on another unit is a button that opens a list of units", () => {
    const army = loadArmy("bretonnian-exiles");
    const wiz = army.units.find((u) => u.name === "Outcast Wizard");
    if (!wiz) throw new Error("no wizard");
    const c = spellCastControl(
      army,
      wiz,
      { name: "Test", range: '12"' },
      "turn",
    );
    expect(c.options?.[0]).toEqual({ value: "", label: "Not cast" });
    expect(c.options).toHaveLength(army.units.length + 1);
    expect(c.data).toHaveProperty("effectTarget");
    // as a spell cast on itself looks
    expect([c.face, c.pressed, c.look]).toEqual(["Cast?", false, "on"]);
  });

  it("your opponent's turn: a Wizard's dispel line; Magic Resistance a pill", () => {
    const army = loadArmy("bretonnian-exiles");
    const phase = PHASES.find((p) => p.id === "strategy");
    if (!phase) throw new Error("no phase");
    const v = opponentMagicView(
      army,
      opponentPhaseInfo(army, phase, currentGame()),
    );
    const row = v?.rows.find((r) => r.name === "Outcast Wizard");
    expect(row?.pills[0]).toEqual({ label: "Lvl", value: "3", tint: "magic" });
    expect(row?.lines[0].text).toMatch(/^\+2 to dispel/);
  });
});

describe("Combat cards", () => {
  const view = () => exiles("choose-fight", "combat", (a) => combatView(a));
  /** @param {string} name */
  const rowOf = (name) => view()?.rows.find((r) => r.name.startsWith(name));
  const strip = (/** @type {string} */ h) =>
    h
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  /** @param {import("../widgets/types").RowView | undefined} row */
  const weaponsOf = (row) =>
    row?.bands.flatMap((b) => (b.kind === "weapons" ? b.weapons : [])) ?? [];

  it("CR and Ld are pills", () => {
    expect(rowOf("Paladin")?.pills.map((p) => [p.label, p.value])).toEqual([
      ["CR", "+1"],
      ["Ld", "8"],
    ]);
  });

  it("the head: a defence line, and Hold Your Ground as a lead and text", () => {
    const lines = rowOf("Paladin")?.lines ?? [];
    expect(strip(lines[0].text)).toMatch(/T:4 W:3 .*AS:3\+.*MR:-2/);
    expect(lines.find((l) => l.lead === "Hold Your Ground")?.text).toMatch(
      /re-roll Break tests/,
    );
  });

  it("bands in order: controls, weapons, then rules", () => {
    const kinds = rowOf("Paladin")?.bands.map((b) => b.kind) ?? [];
    const at = (/** @type {import("../widgets/types").Band["kind"]} */ k) =>
      kinds.indexOf(k);
    expect(at("controls")).toBeGreaterThanOrEqual(0);
    expect(at("controls")).toBeLessThan(at("weapons"));
    expect(at("weapons")).toBeLessThan(at("chips"));
  });

  it("controls: Wounds with today's hooks, Slain, Standard lost, the formation", () => {
    const row = rowOf("Paladin");
    const band = row?.bands.find((b) => b.kind === "controls");
    if (band?.kind !== "controls") throw new Error("no controls");
    expect(band.counters?.[0]).toMatchObject({
      label: "Wounds",
      value: 3,
      minus: { casualtyUnit: row?.unitId, delta: "1", max: "3" },
    });
    const status = band.controls.map((c) => [c.label, c.data.status]);
    expect(status).toEqual(
      expect.arrayContaining([
        ["Slain", "destroyed"],
        ["Standard lost", "standardLost"],
      ]),
    );
    expect(band.lines.map((l) => strip(l.text)).join(" ")).toMatch(/Skirmish/);
  });

  it("weapon lines: I, A, WS, S, AP; a mount's line named", () => {
    const ws = weaponsOf(rowOf("The Green Knight"));
    const rapid = ws.find((w) => strip(w.name) === "Rapid Strikes");
    expect(rapid?.cells.map((c) => c.text)).toEqual([
      "I6",
      "A4+D6",
      "WS7",
      "S4",
      "AP-1",
    ]);
    expect(rapid?.chips.map((c) => c.name)).toContain("Magical Attacks");
    const steed = ws.find((w) => strip(w.name) === "The Shadow Steed");
    expect(steed?.cells.map((c) => c.text)).toEqual([
      "I4",
      "A1",
      "WS4",
      "S4",
      "-",
    ]);
  });

  it("Terror's note is in the last band, the rules", () => {
    const bands = rowOf("The Green Knight")?.bands ?? [];
    const last = bands.at(-1);
    expect(last?.kind).toBe("chips");
    expect(
      last?.kind === "chips" ? last.chips.map((c) => c.name) : [],
    ).toContain("Terror");
  });

  it("two identical units are two rows, each with its count", () => {
    const bowmen = view()?.rows.filter((r) => r.name === "Peasant Bowmen");
    expect(bowmen?.map((r) => r.count)).toEqual(["x12", "x12"]);
  });

  /** @param {import("../widgets/types").RowView | undefined} row */
  const commandOf = (row) => {
    const d = document.createElement("div");
    d.innerHTML = row?.lines.map((l) => l.text).join("") ?? "";
    return d.querySelector("[data-command]");
  };

  it("a banner is an item chip on the banner strip, with what it does", () => {
    const d = document.createElement("div");
    d.innerHTML = renderPanel(view());
    const card = [...d.querySelectorAll("section > [data-card]")].find((c) =>
      c.querySelector("[data-row-name]")?.textContent?.startsWith("Paladin"),
    );
    const banner = card?.querySelector(
      '[data-banners] [data-info="item:Errantry Banner"]',
    );
    expect(banner?.textContent?.replace(/\s+/g, " ").trim()).toBe(
      "\u{1F3F3}\uFE0F Errantry Banner",
    );
    expect(card?.querySelector("[data-banners]")?.textContent).toContain(
      "+1S on charge",
    );
    expect(commandOf(rowOf("Paladin"))).toBeNull();
  });

  it("a lost Standard strikes through the Standard", () => {
    const army = loadArmy("bretonnian-exiles");
    const pegasus = army.units.find((u) => u.name.startsWith("Pegasus"));
    saveUnitStatus(pegasus?.id ?? "", "standardLost", true);
    resetCoverage();
    setStepInfo(stepInfo(army, "choose-fight", "combat", currentGame()));
    const command = commandOf(
      combatView(army)?.rows.find((r) => r.name.startsWith("Pegasus")),
    );
    const struck = [...(command?.querySelectorAll("[data-info]") ?? [])]
      .filter((b) => b.className.includes("line-through"))
      .map((b) => b.textContent ?? "");
    expect(struck.some((t) => t.includes("Standard"))).toBe(true);
  });
});

describe("The Blessing of the Lady control", () => {
  it("has it: on, tap to lose", () => {
    expect(
      blessingControl({ has: true, lost: false, earned: false }, "u1"),
    ).toMatchObject({
      look: "on",
      pressed: true,
      data: { blessingUnit: "u1", blessingAction: "lose" },
    });
  });
  it("lost: struck, noted, tap to undo", () => {
    expect(
      blessingControl({ has: false, lost: true, earned: false }, "u1"),
    ).toMatchObject({
      look: "lost",
      note: "lost",
      data: { blessingAction: "restore" },
    });
  });
  it("Exiles, not yet earned: pending, tap when earned", () => {
    expect(
      blessingControl({ has: false, lost: false, earned: false }, "u1"),
    ).toMatchObject({
      look: "pending",
      note: "not yet earned",
      data: { blessingAction: "gain" },
    });
  });
  it("Bretonnia: joined characters have their own controls; the Damsel her Blessing", () => {
    localStorage.clear();
    const army = loadArmy("bretonnia");
    const knights = "mounted-knights-of-the-realm.elpexdyx";
    saveCharacterAssignments({
      "paladin.jbbeiara": knights,
      "damsel.edzqkjv": knights,
    });
    const joined = combatView(army)?.rows.find(
      (r) => r.unitId === knights,
    )?.joined;
    /** @param {string} name */
    const controlsOf = (name) => {
      const b = joined
        ?.find((r) => r.name === name)
        ?.bands.find((band) => band.kind === "controls");
      if (b?.kind !== "controls") throw new Error(`no controls for ${name}`);
      return b;
    };
    expect(joined?.map((r) => r.name)).toEqual(["Paladin", "Damsel"]);
    const paladin = controlsOf("Paladin");
    expect(paladin.counters?.[0]?.label).toBe("Wounds");
    expect(paladin.controls.map((c) => c.label)).toEqual(
      expect.arrayContaining(["Slain", "Standard lost"]),
    );
    expect(controlsOf("Damsel").controls.map((c) => c.label)).toContain(
      "\u271D Blessing",
    );
  });
});

describe("Your Units (their shooting and magic)", () => {
  const view = () => exiles("shooting", "shooting", (a) => defensiveView(a));

  it("a row per unit: Ld pill, defences, and its loss controls", () => {
    const row = rowNamed(view(), "Yeomen Guard");
    expect(row.count).toBe("x33");
    expect(row.pills.map((p) => p.label)).toEqual(["Ld"]);
    expect(row.lines[0].text).toMatch(/T:3/);
    const controls = row.bands.find((b) => b.kind === "controls");
    if (controls?.kind !== "controls") throw new Error("no controls");
    expect(controls.counters?.[0]).toMatchObject({
      label: "Models",
      minus: { casualtyUnit: row.unitId },
    });
  });

  it("a war machine loses the machine's Wounds here", () => {
    const row = rowNamed(view(), "Bombard");
    const controls = row.bands.find((b) => b.kind === "controls");
    if (controls?.kind !== "controls") throw new Error("no controls");
    expect((controls.counters ?? []).map((c) => c.label)).toContain("Machine");
  });
});

describe("Losses", () => {
  it("damaged units as rows with their controls and VP; the rest folded under Unharmed", () => {
    localStorage.clear();
    const army = loadArmy("bretonnian-exiles");
    const yeomen = army.units.find((u) => u.name === "Yeoman Guard");
    saveUnitStatus(yeomen?.id ?? "", "destroyed", true);
    const view = lossesView(army);
    expect(view.fold?.key).toBe("losses");
    expect(view.fold?.summary).toMatch(/^1 unit hit/);
    expect(view.rows.map((r) => r.name)).toEqual(["Yeomen Guard"]);
    const controls = view.rows[0].bands.find((b) => b.kind === "controls");
    if (controls?.kind !== "controls") throw new Error("no controls");
    expect(controls.lines?.[0]?.text).toMatch(/VP conceded/);
    expect(view.rows[0].struck).toBe(true);
    expect(view.more?.summary).toMatch(/Unharmed \(\d+\)/);
  });

  it("no losses yet: a note, and every unit under Unharmed", () => {
    localStorage.clear();
    const view = lossesView(loadArmy("bretonnian-exiles"));
    expect(view.rows).toEqual([]);
    expect(view.intro).toMatch(/No losses yet/);
  });
});

describe("Army Status", () => {
  it("its totals as rows with pills: points on the table, VP conceded", () => {
    localStorage.clear();
    const view = armyStatusView(loadArmy("bretonnian-exiles"));
    expect(view.title).toBe("Current Score");
    const vp = view.rows.find((r) => r.name === "VP conceded");
    expect(vp?.pills[0]).toMatchObject({ label: "VP", value: "0" });
    expect(
      view.rows.find((r) => r.name === "Points on the table")?.pills[0].label,
    ).toBe("Pts");
  });
});

describe("the opponent's Movement", () => {
  it("shows your charges folded away", () => {
    const view = exiles("charge", "movement", (a) =>
      chargeView(a, { folded: true }),
    );
    expect(view.fold).toBeDefined();
  });
});
