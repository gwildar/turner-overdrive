/**
 * Legacy rules checked against the official text: each has its own legacy
 * entry (never a Renegade version's), and does on the card what it says
 */
import { describe, it, expect, beforeEach } from "vitest";
import { UNIT_STATS } from "../data/units.js";
import { CORE_RULES, findAnyRule } from "../data/special-rules.js";
import { getRuleset, resolveSpecialRules } from "../parsers/resolve.js";
import { withStatMods } from "../parsers/list/rules.js";
import { parseArmyList } from "../army.js";
import { bbToList } from "../parsers/from-battle-builder.js";
import { saveSupplementVersion } from "../state.js";
import catalogData from "../data/battle-builder-catalog.json";

const catalog = /** @type {any} */ (catalogData);

/** The text a legacy army's card shows for a rule @param {string} name */
const legacy = (name) => resolveSpecialRules(name)[0];

/** Every rule a legacy unit, or one of its profiles, lists */
const listedRules = new Set(
  Object.values(UNIT_STATS)
    .flatMap((/** @type {any} */ e) =>
      Array.isArray(e) ? e : [e.shared, ...e.stats],
    )
    .flatMap((p) => [...(p?.rules ?? []), ...(p?.optionalRules ?? [])]),
);

beforeEach(() => localStorage.clear());

/**
 * A character riding a mount, in an Old World Builder list
 * @param {string} id
 * @param {string} mount
 * @param {{ army: string, armyComposition?: string }} of
 */
const rider = (id, mount, of) =>
  parseArmyList(
    /** @type {any} */ ({
      name: "x",
      ...of,
      characters: [
        {
          id: `${id}.1`,
          name_en: id,
          strength: 1,
          mounts: [{ name_en: mount, active: true }],
        },
      ],
    }),
  ).units[0];

/** @param {string} unitEntryId @param {object} extra */
const bbUnit = (unitEntryId, extra) => {
  const f = unitEntryId.split("/")[1];
  return parseArmyList(
    bbToList(
      /** @type {any} */ ({
        name: "x",
        factionId: `tow/${f}`,
        forceTemplateId: `tow/${f}/grand-army`,
        pointsLimit: 2000,
        units: [{ id: "u", unitEntryId, strength: 1, traitIds: [], ...extra }],
      }),
      catalog,
    ),
  ).units[0];
};

describe("legacy units' rules have legacy text", () => {
  it("none is missing, or only in a Renegade version", () => {
    const core = new Set(CORE_RULES.map((r) => r.id));
    const missing = [...listedRules].filter((name) => {
      const id = resolveSpecialRules(name.replace(/\s*\(.*\)$/, ""))[0]?.id;
      const whole = resolveSpecialRules(name)[0]?.id;
      return ![id, whole].some((i) => i != null && core.has(i));
    });
    expect(missing).toEqual([]);
  });

  it.each([
    ["Great Censer", "sk-renegade", '3"', '6"'],
    ["Poisoned Wind", "sk-renegade", "6+", "5+"],
  ])(
    "%s: the legacy number, and the draft its own",
    (name, comp, core, draft) => {
      expect(legacy(name).description).toContain(core);
      expect(
        resolveSpecialRules(name, getRuleset(comp, "v1.5.2.2"))[0].description,
      ).toContain(draft);
      // v1.5 doesn't change it
      expect(
        resolveSpecialRules(name, getRuleset(comp, "v1.5"))[0].description,
      ).toContain(core);
    },
  );

  it.each([
    [undefined, "18"],
    ["v1.5.2.2", "24"],
  ])("Tolling the Bell has its table (%s)", (version, inches) => {
    const [rule] = resolveSpecialRules(
      "Tolling the Bell",
      version ? getRuleset("sk-renegade", version) : undefined,
    );
    const rows = rule.phases.flatMap((p) =>
      typeof p === "string" ? [] : (p.table?.rows ?? []),
    );
    expect(rows.map((r) => r.roll)).toEqual([
      "2",
      "3-4",
      "5-6",
      "7",
      "8-9",
      "10-11",
      "12",
    ]);
    expect(rows.map((r) => r.effect).join()).toContain(`${inches}"`);
  });

  it("the Beastmen's Leader of the Pack isn't the Skaven's", () => {
    const ungor = /** @type {any} */ (UNIT_STATS)["ungor-ravagers"];
    const own = (Array.isArray(ungor) ? ungor[0] : ungor.shared).rules.find(
      (/** @type {string} */ r) => r.startsWith("Leader of the Pack"),
    );
    expect(legacy(own).displayName).toBe("Leader of the Pack");
    expect(legacy(own).description).toContain("Primal Warhounds");
  });

  it.each(["tow/dark-elves/khainite-assassin", "tow/skaven/master-assassin"])(
    "%s: Hidden has its text",
    (id) => {
      const hidden = bbUnit(id, {}).specialRules.filter(
        (r) => r.displayName === "Hidden",
      );
      expect(hidden).toHaveLength(1);
      expect(hidden[0].description).toContain("US 10+");
    },
  );

  it("only a rule a mount takes is read as a rule, never a mount", () => {
    const names = Object.values(catalog.units).flatMap((/** @type {any} */ u) =>
      Object.values(u.g ?? {}).flatMap((/** @type {any} */ g) =>
        g.l === "mount" ? Object.values(g.o).map((o) => o.n) : [],
      ),
    );
    expect([...new Set(names.filter(findAnyRule))]).toEqual(["Two Heads"]);
  });

  it("the Cauldron of Blood's Renegade rules stay in Renegade armies", () => {
    const hag = (/** @type {string} */ armyComposition) =>
      rider("death-hag", "Cauldron of Blood", {
        army: "dark-elves",
        armyComposition,
      }).mount?.rules;
    expect(hag("dark-elves")).not.toContain("Altar of Khaine");
    expect(hag("dark-elves")).toContain("Blessings of Khaine");
    saveSupplementVersion("de-renegade", "v1.5");
    expect(hag("de-renegade")).toContain("Altar of Khaine");
  });
});

describe("legacy rules on the card", () => {
  const line = (/** @type {object} */ over) =>
    /** @type {any} */ ({ Name: "Model", WS: "4", I: "2", A: "3", ...over });

  it("Cult of the Bloodied Hound: +1 Weapon Skill", () => {
    const [out] = withStatMods(
      [line({ Ld: "8" })],
      resolveSpecialRules("Cult of the Bloodied Hound"),
      null,
    );
    expect(out.WS).toBe("5");
  });

  it("Plague Proboscis: +1 Initiative for the Rot Flies only", () => {
    const out = withStatMods(
      [
        line({ Name: "Plaguerider", Ld: "7" }),
        line({ Name: "Rot Fly", Ld: "-" }),
      ],
      resolveSpecialRules("Plague Proboscis"),
      null,
    );
    expect(out.map((l) => l.I)).toEqual(["2", "3"]);
  });

  it("Granite Sentinel: armour value 1 better", () => {
    const id = "tow/grand-cathay/cathayan-sentinel";
    const group = Object.entries(catalog.units[id].g).find(
      ([, /** @type {any} */ g]) => /granite/i.test(JSON.stringify(g)),
    );
    const optionId = Object.keys(/** @type {any} */ (group)[1].o).find((o) =>
      o.includes("granite"),
    );
    const own = bbUnit(id, {
      selectedOptions: [{ groupId: group?.[0], optionId }],
    });
    expect(own.armourSave).toBe("4+");
  });

  it("a Screaming Bell's Ward is its rider's too, against non-magical attacks", () => {
    const seer = rider("grey-seer", "Screaming Bell", { army: "skaven" });
    expect(seer.ward).toBe("5+ (vs non-magical)");
  });

  const GRIFFON = [
    { groupId: "wizard-lord-mount", optionId: "imperial-griffon" },
    {
      groupId: "wizard-lord-imperial-griffon-two-heads",
      optionId: "two-heads",
    },
  ];
  it.each([
    ["as listed", GRIFFON],
    ["option first", [...GRIFFON].reverse()],
  ])("Two Heads: the Griffon has +1 Attack (%s)", (_, selectedOptions) => {
    const plain = bbUnit("tow/empire-of-man/wizard-lord", {
      selectedOptions: GRIFFON.slice(0, 1),
    });
    const two = bbUnit("tow/empire-of-man/wizard-lord", { selectedOptions });
    expect(plain.mount?.a).toBe("4");
    expect(two.mount).toMatchObject({ name: "Imperial Griffon", a: "5" });
    expect(two.mount?.rules).toContain("Two Heads");
    expect(two.points).toBe(plain.points + 20);
  });
});
