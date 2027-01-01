/** The Charge odds screen: an opponent's list, two units, and the odds */
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import { find } from "../../dom.js";
import { importArmy, loadStoredArmy } from "../../army.js";
import * as Nav from "../../navigate.js";
import { loadOpponent, saveOpponent } from "../../opponent.js";
import { renderChargeOddsScreen } from "../../screens/charge-odds.js";
import { installInfoModal } from "../../tools/info-sheet.js";
import { registerChip } from "../../widgets/chip.js";
import { wholePercents } from "../../fight/views/odds-view.js";
import { renderArmySummary } from "../../screens/setup.js";
import { KEYS, save } from "../../state/storage.js";
import { saveCharacterAssignments, saveFormationWidth } from "../../state.js";
import { getApp } from "../helpers.js";

/** @param {string} file */
const list = (file) =>
  JSON.parse(fs.readFileSync(`src/test/fixtures/${file}`, "utf8"));

const yourArmy = () => {
  const army = loadStoredArmy();
  if (!army) throw new Error("no army");
  return army;
};
const pick = (/** @type {number} */ side, /** @type {string} */ what) =>
  /** @type {HTMLSelectElement} */ (
    find(getApp(), `[data-side="${side}"][data-pick="${what}"]`)
  );
/** @param {HTMLSelectElement} select @param {string} label */
const choose = (select, label) => {
  const option = [...select.options].find((o) => o.text.includes(label));
  if (!option)
    throw new Error(`no ${label} in ${[...select.options].map((o) => o.text)}`);
  select.value = option.value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
};
const tap = (/** @type {string} */ selector) =>
  find(getApp(), selector).click();
const text = () => getApp().textContent ?? "";
const contact = (/** @type {number} */ side) =>
  Number(
    find(getApp(), `[data-counter="${side}-contact"] [data-counter-value]`)
      .textContent,
  );
const result = () => find(getApp(), "[data-odds]").textContent;

/** The screen, with the opponent's list loaded */
const open = async () => {
  await renderChargeOddsScreen(yourArmy());
};

/** Give the upload box a file, and wait for what it says @param {any} json */
const upload = async (json) => {
  const input = /** @type {HTMLInputElement} */ (find(getApp(), "#file-input"));
  const file = new File([JSON.stringify(json)], "list.json");
  Object.defineProperty(input, "files", { value: [file] });
  input.dispatchEvent(new Event("change"));
};

beforeEach(() => {
  localStorage.clear();
  importArmy(list("bretonnia.owb.json"));
  vi.spyOn(Nav, "navigate").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("the opponent's list", () => {
  it("is asked for first; a bad file says why; a good one shows the units", async () => {
    await open();
    expect(text()).toContain("opponent's army list");
    await upload({ hello: 1 });
    await vi.waitFor(() =>
      expect(find(getApp(), "#upload-error").textContent).toContain(
        "Unrecognised",
      ),
    );
    await open();
    await upload(list("warriors-of-chaos.bb.json"));
    await vi.waitFor(() => pick(1, "unit"));
    expect(pick(0, "unit").textContent).toContain("Grail Knights");
    expect(pick(1, "unit").textContent).toContain("Chaos Marauders");
    expect(result()).toMatch(/Win\s*[<>]?\d+%/);
  });

  it("can be changed for another", async () => {
    await saveOpponent(list("warriors-of-chaos.bb.json"));
    await open();
    tap("#change-opponent-btn");
    await vi.waitFor(() => find(getApp(), "#file-input"));
    expect(await loadOpponent()).toBeNull();
  });

  it("with no units is refused, and one saved before is asked for again", async () => {
    const empty = { ...list("warriors-of-chaos.bb.json"), units: [] };
    await expect(saveOpponent(empty)).rejects.toThrow(/no units/);
    save(KEYS.opponentList, { file: empty });
    await open();
    expect(getApp().querySelector("#file-input")).not.toBeNull();
  });

  it("can't put its own HTML on the page", async () => {
    const file = list("dark-elves.owb.json");
    file.characters[0].customName = `<img src="x" class="bad">`;
    file.characters[0].name = `<img src="x" class="bad">`;
    await saveOpponent(file);
    await open();
    for (const option of [...pick(1, "unit").options].slice(0, 3))
      choose(pick(1, "unit"), option.text);
    expect(getApp().querySelector(".bad")).toBeNull();
  });
});

describe("the fight", () => {
  beforeEach(async () => {
    await saveOpponent(list("warriors-of-chaos.bb.json"));
  });
  const start = async () => {
    await open();
    choose(pick(0, "unit"), "Grail Knights");
    choose(pick(1, "unit"), "Chaos Marauders");
  };

  it("your side starts as your Formations have it", async () => {
    const army = yourArmy();
    const unit = army.units.find((u) => u.name === "Man-at-arms");
    const host = unit ?? army.units.find((u) => (u.strength ?? 1) >= 10);
    if (!host) throw new Error("no block");
    saveFormationWidth(host.id, 7);
    const hero = army.units.find((u) => u.name === "Paladin");
    if (hero) saveCharacterAssignments({ [hero.id]: host.id });
    await open();
    pick(0, "unit").value = host.id;
    pick(0, "unit").dispatchEvent(new Event("change", { bubbles: true }));
    expect(
      find(getApp(), '[data-counter="0-width"] [data-counter-value]')
        .textContent,
    ).toBe("7");
    if (hero)
      expect(
        find(getApp(), `[data-side="0"][data-char="${hero.id}"]`).ariaPressed ??
          find(
            getApp(),
            `[data-side="0"][data-char="${hero.id}"]`,
          ).getAttribute("aria-pressed"),
      ).toBe("true");
  });

  /** The same rolls each time, so only a choice can change the odds
   * @param {() => void} change */
  const oddsAfter = (change) => {
    let seed = 0;
    const dice = vi
      .spyOn(Math, "random")
      .mockImplementation(
        () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647,
      );
    change();
    dice.mockRestore();
    return result();
  };

  it.each(
    /** @type {[string, () => void][]} */ ([
      ["the unit", () => choose(pick(1, "unit"), "Chaos Marauder")],
      ["a character", () => tap('[data-side="0"][data-char]')],
      ["the weapon", () => choose(pick(1, "weapon"), "Ensorcelled Weapon")],
      ["the width", () => tap('[data-counter="0-width"] [data-step="1"]')],
      ["who charges", () => tap('[data-charger="0"]')],
      ["a challenge", () => tap('[data-challenge="accepted"]')],
      ["the Battle Standard", () => tap('[data-side="0"][data-near=bsbNear]')],
    ]),
  )("changes with %s, and saves nothing", async (_, change) => {
    await open();
    choose(pick(0, "unit"), "Knights of the Realm x20");
    choose(pick(1, "unit"), "Chaos Knight");
    const saved = JSON.stringify(localStorage);
    const before = oddsAfter(() => tap('[data-charger="1"]'));
    expect(oddsAfter(change)).not.toBe(before);
    expect(JSON.stringify(localStorage)).toBe(saved);
  });

  it("changes with the distance, when it changes who strikes first", async () => {
    await open();
    choose(pick(0, "unit"), "Knights of the Realm x20");
    choose(pick(1, "unit"), "Chaos Knight");
    const before = oddsAfter(() => tap('[data-inches="3"]'));
    expect(oddsAfter(() => tap('[data-inches="1"]'))).not.toBe(before);
  });

  it("changes with who's in contact, for models with more than one Attack", async () => {
    await start();
    const before = oddsAfter(() => tap('[data-charger="0"]'));
    const fewer = '[data-counter="0-contact"] [data-step="-1"]';
    expect(oddsAfter(() => tap(fewer))).not.toBe(before);
  });

  it("a weapon that can't be used any more gives way to one that can", async () => {
    await start();
    choose(pick(0, "weapon"), "Lance");
    tap('[data-charger="1"]');
    expect(result()).toMatch(/Win/);
    expect(getApp().querySelector('[data-side="0"][data-pick="weapon"]')).toBe(
      null,
    );
  });

  it("a monster has no width or contact to set", async () => {
    await start();
    choose(pick(1, "unit"), "Warpfire Dragon");
    expect(getApp().querySelector('[data-counter^="1-"]')).toBeNull();
    expect(getApp().querySelector('[data-counter^="0-"]')).not.toBeNull();
  });

  it("a new width sets who's in contact afresh; a number you set holds till then", async () => {
    await start();
    const before = contact(1);
    tap('[data-counter="1-contact"] [data-step="-1"]');
    tap('[data-inches="2"]');
    expect(contact(1)).toBe(before - 1);
    tap('[data-counter="1-width"] [data-step="1"]');
    expect(contact(1)).toBe(before);
  });

  it.each([
    ["a button", '[data-side="0"][data-near="bsbNear"]'],
    ["a step", '[data-counter="1-width"] [data-step="1"]'],
  ])("keeps your place on %s, and the odds' own element", async (_, at) => {
    await start();
    const odds = find(getApp(), "[data-odds]");
    find(getApp(), at).focus();
    tap(at);
    expect(document.activeElement).toBe(find(getApp(), at));
    expect(find(getApp(), "[data-odds]")).toBe(odds);
  });

  it("keeps your place on a list", async () => {
    await start();
    pick(1, "unit").focus();
    choose(pick(1, "unit"), "Chaos Knight");
    expect(document.activeElement).toBe(pick(1, "unit"));
  });

  it("a character alone can accept a challenge, not refuse it", async () => {
    await start();
    choose(pick(0, "unit"), "Paladin");
    choose(pick(1, "unit"), "Exalted Champion");
    expect(getApp().querySelector('[data-challenge="accepted"]')).not.toBe(
      null,
    );
    expect(getApp().querySelector('[data-challenge="refused"]')).toBe(null);
    // their unit has a champion who can hide in it
    choose(pick(1, "unit"), "Chaos Marauders");
    tap('[data-challenge="refused"]');
    expect(getApp().querySelector('[data-side="0"][data-pick="retired"]')).toBe(
      null,
    );
    expect(pick(1, "retired").value).not.toBe("");
  });

  it("says that spells and the like aren't in the fight", async () => {
    await start();
    expect(text()).toContain("Spells, prayers");
  });

  it("a challenge: only those who can fight one, and only if both sides can", async () => {
    await start();
    tap('[data-challenge="accepted"]');
    expect([...pick(0, "duellist").options].map((o) => o.text)).toEqual([
      "Grail Guardian",
    ]);
    expect(pick(1, "duellist").textContent).toContain("Marauder");
    tap('[data-challenge="refused"]');
    choose(pick(1, "retired"), "Marauder");
    // Warhounds have no champion
    choose(pick(1, "unit"), "Chaos Warhound");
    expect(getApp().querySelector("[data-challenge]")).toBeNull();
  });

  it("lists the rules it leaves out, each a link to its text", async () => {
    await start();
    expect(text()).toMatch(/Not counted: \d+ rules?/);
    expect(getApp().querySelector("[data-not-counted] [data-info]")).not.toBe(
      null,
    );
  });

  it("says who wins in words", async () => {
    await start();
    expect(result()).toMatch(
      /Win\s*[<>]?\d+%\s*Draw\s*[<>]?\d+%\s*Lose\s*[<>]?\d+%/,
    );
    expect(result()).toMatch(/They break\s*[<>]?\d+%/);
    expect(result()).toMatch(/You break\s*[<>]?\d+%/);
    expect(result()).toMatch(/\d\.\d dealt, \d+\.\d taken/);
  });
});

it.each([
  [
    [0.5, 0.25, 0.25],
    ["50%", "25%", "25%"],
  ],
  // each rounded alone: 5, 0 and 96
  [
    [0.045, 0, 0.955],
    ["5%", "0%", "95%"],
  ],
  [
    [0.996, 0.004, 0],
    ["&gt;99%", "&lt;1%", "0%"],
  ],
  [
    [1, 0, 0],
    ["100%", "0%", "0%"],
  ],
])("%j in whole numbers that add up: %j", (chances, shown) => {
  expect(wholePercents(chances)).toEqual(shown);
});

it("the army summary has a button to it", () => {
  expect(renderArmySummary(yourArmy())).toContain("charge-odds-btn");
});

it("a rule's sheet shows its name as text, whatever a list wrote in it", () => {
  installInfoModal();
  registerChip({
    key: "rule:frenzy:test",
    name: `Frenzy (<img src="x" class="bad">)`,
    kind: "rule",
    text: "",
    units: [],
    table: null,
    inline: false,
  });
  getApp().innerHTML = `<button data-info="rule:frenzy:test">Frenzy</button>`;
  tap("[data-info]");
  expect(document.querySelector("#info-sheet-title")?.textContent).toContain(
    "Frenzy (",
  );
  expect(document.querySelector(".bad")).toBeNull();
});

it("says who fights with a magic weapon, and what of it counts", async () => {
  importArmy(list("empire-of-man.owb.json"));
  await saveOpponent(list("warriors-of-chaos.bb.json"));
  await open();
  const bearer = yourArmy().units.find((u) =>
    u.magicItems?.some((i) => i.name === "Beast Reaver"),
  );
  if (!bearer) throw new Error("no bearer");
  pick(0, "unit").value = bearer.id;
  pick(0, "unit").dispatchEvent(new Event("change", { bubbles: true }));
  expect(text()).toContain("fights with Beast Reaver, a magic weapon");
  expect(text()).toContain("Beast Reaver (its extra effect; the rest counts)");
});
