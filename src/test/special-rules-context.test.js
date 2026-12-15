import { testArmy } from "./typed.js";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { saveRound } from "../state.js";

// ── Test rule fixtures ────────────────────────────────────────────────────────

const SIMPLE_RULE = {
  id: "test simple",
  displayName: "Test Simple",
  description: "Do the thing.",
  phases: ["choose-fight"],
};

const SIMPLE_MULTI_RULE = {
  id: "test multi",
  displayName: "Test Multi",
  description: "Both phases.",
  phases: ["choose-fight", "rally"],
};

const YOUR_TURN_RULE = {
  id: "your turn rule",
  displayName: "Your Turn Rule",
  description: "Your turn only.",
  phases: ["command"],
  yourTurnOnly: true,
};

const OPPONENT_RULE = {
  id: "opponent rule",
  displayName: "Opponent Rule",
  description: "Opponent only.",
  phases: ["declare-charges"],
  opponentOnly: true,
};

const FROM_ROUND_RULE = {
  id: "from round 2",
  displayName: "From Round 2",
  description: "Appears round 2+.",
  phases: ["start-of-turn"],
  fromRound: 2,
};

const COMPLEX_RULE = {
  id: "complex rule",
  displayName: "Complex Rule",
  phases: [
    {
      subPhaseId: "declare-charges",
      yourTurnOnly: true,
      description: "On declare.",
    },
    { subPhaseId: "choose-fight", description: "On fight." },
  ],
};

const TABLE_RULE = {
  id: "table rule",
  displayName: "Table Rule",
  phases: [
    {
      subPhaseId: "choose-fight",
      description: "Roll a D6:",
      table: {
        dice: "D6",
        rows: [
          { roll: "1", result: "Miss", effect: "Nothing happens." },
          { roll: "2-6", result: "Hit", effect: "Deal 1 wound." },
        ],
      },
    },
  ],
};

const ALL_TEST_RULES = [
  SIMPLE_RULE,
  SIMPLE_MULTI_RULE,
  YOUR_TURN_RULE,
  OPPONENT_RULE,
  FROM_ROUND_RULE,
  COMPLEX_RULE,
  TABLE_RULE,
];

// Mock SPECIAL_RULES so the rendering code finds our test rules
vi.mock("../data/special-rules.js", () => ({
  SPECIAL_RULES: ALL_TEST_RULES,
  CORE_RULES: ALL_TEST_RULES,
}));

// Import after mock is set up
const { renderSpecialRulesContext } =
  await import("../context/special-rules-context.js");

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeArmy(...rules) {
  return testArmy({
    units: rules.map((rule) => ({
      name: rule.displayName,
      specialRules: [{ displayName: rule.displayName, id: rule.id }],
      weapons: [],
      shootingWeapons: [],
    })),
  });
}

beforeEach(() => saveRound(1));

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("simple format: phases as array of strings", () => {
  it("renders in the matching sub-phase", () => {
    const html = renderSpecialRulesContext(makeArmy(SIMPLE_RULE), {
      id: "choose-fight",
    });
    expect(html).toContain("Test Simple");
    expect(html).toContain("Do the thing.");
  });

  it("does not render in a non-matching sub-phase", () => {
    const html = renderSpecialRulesContext(makeArmy(SIMPLE_RULE), {
      id: "shoot",
    });
    expect(html).not.toContain("Test Simple");
  });
});

describe("simple format: yourTurnOnly at top level", () => {
  it("renderSpecialRulesContext shows it (no yourTurnOnly filter)", () => {
    const html = renderSpecialRulesContext(makeArmy(YOUR_TURN_RULE), {
      id: "command",
    });
    expect(html).toContain("Your Turn Rule");
  });
});

describe("simple format: opponentOnly at top level", () => {
  it("renderSpecialRulesContext suppresses opponentOnly", () => {
    const html = renderSpecialRulesContext(makeArmy(OPPONENT_RULE), {
      id: "declare-charges",
    });
    expect(html).not.toContain("Opponent Rule");
  });
});

describe("simple format: fromRound at top level", () => {
  it("does not render before fromRound", () => {
    saveRound(1);
    const html = renderSpecialRulesContext(makeArmy(FROM_ROUND_RULE), {
      id: "start-of-turn",
    });
    expect(html).not.toContain("From Round 2");
  });

  it("renders from fromRound onwards", () => {
    saveRound(2);
    const html = renderSpecialRulesContext(makeArmy(FROM_ROUND_RULE), {
      id: "start-of-turn",
    });
    expect(html).toContain("From Round 2");
  });
});

describe("complex object format still works", () => {
  it("renders correct description per sub-phase", () => {
    const html1 = renderSpecialRulesContext(makeArmy(COMPLEX_RULE), {
      id: "declare-charges",
    });
    expect(html1).toContain("On declare.");
    const html2 = renderSpecialRulesContext(makeArmy(COMPLEX_RULE), {
      id: "choose-fight",
    });
    expect(html2).toContain("On fight.");
  });
});

describe("table field renders D6 table", () => {
  it("renders roll values as <td> cells", () => {
    const html = renderSpecialRulesContext(makeArmy(TABLE_RULE), {
      id: "choose-fight",
    });
    expect(html).toContain("<td");
    expect(html).toContain(">1<");
    expect(html).toContain(">2-6<");
  });

  it("renders result and effect text", () => {
    const html = renderSpecialRulesContext(makeArmy(TABLE_RULE), {
      id: "choose-fight",
    });
    expect(html).toContain("Miss");
    expect(html).toContain("Deal 1 wound.");
  });

  it("description still renders when table is present", () => {
    const html = renderSpecialRulesContext(makeArmy(TABLE_RULE), {
      id: "choose-fight",
    });
    expect(html).toContain("Roll a D6:");
    expect(html).toContain("<td"); // table also present — not a replacement
  });
});
