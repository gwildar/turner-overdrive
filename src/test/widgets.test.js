/**
 * The shared blocks: one renderer draws every panel that lists units
 * (docs/superpowers/specs/2026-12-15-shared-blocks-design.md)
 */
import { describe, it, expect } from "vitest";
import { renderPanel, renderRow } from "../widgets/render.js";
import { pill } from "../widgets/blocks.js";
import { ITEM_TYPES } from "../data/item-types.js";
import { defined } from "./typed.js";
import { plainChip } from "../core/rules/step-chips.js";

/** @returns {import("../widgets/types").RowView} */
const row = (
  /** @type {Partial<import("../widgets/types").RowView>} */ over = {},
) => ({
  unitId: "u1",
  name: "Pegasus Knights",
  count: "x6",
  icons: "",
  pills: [],
  lines: [],
  chips: [],
  bands: [],
  joined: [],
  ...over,
});

/** @returns {import("../widgets/types").PanelView} */
const view = (
  /** @type {Partial<import("../widgets/types").PanelView>} */ over = {},
) => ({
  colour: "movement",
  title: "Movement",
  rows: [row()],
  ...over,
});

/** @param {string} html */
const dom = (html) => {
  const div = document.createElement("div");
  div.innerHTML = html;
  return div;
};

describe("the panel", () => {
  it("draws nothing for no view, or a view with nothing in it", () => {
    expect(renderPanel(null)).toBe("");
    expect(renderPanel(view({ rows: [] }))).toBe("");
  });

  it("is edge to edge: a background and a title, no border, corners or padding", () => {
    const el = /** @type {HTMLElement} */ (
      dom(renderPanel(view())).firstElementChild
    );
    expect(el.className).toContain("bg-wh-surface");
    expect(el.className).not.toMatch(/rounded|border|\bp-4\b/);
    expect(el.querySelector("h3")?.textContent).toBe("Movement");
  });

  it("draws a panel whose body isn't a unit list", () => {
    const html = renderPanel(view({ rows: [], after: "<table></table>" }));
    expect(html).toContain("<table></table>");
  });

  it("folds more rows away under a summary, edge to edge like the rest", () => {
    const d = dom(
      renderPanel(
        view({
          more: {
            summary: "Unharmed (1)",
            key: "unharmed",
            open: false,
            rows: [row({ unitId: "u9", name: "Bombard" })],
          },
        }),
      ),
    );
    const fold = d.querySelector('details[data-fold="unharmed"]');
    expect(fold?.querySelector("summary")?.textContent).toContain(
      "Unharmed (1)",
    );
    expect(fold?.querySelector('[data-card="u9"]')).not.toBeNull();
    expect(fold?.hasAttribute("open")).toBe(false);
  });

  it("sets what follows the units apart from the last one, as units are", () => {
    const d = dom(renderPanel(view({ after: "<table></table>" })));
    expect(d.querySelector("[data-after]")?.innerHTML).toContain("<table>");
    expect(d.querySelector("[data-card] + [data-after]")).not.toBeNull();
    // with no units, nothing to set it apart from
    const alone = dom(
      renderPanel(view({ rows: [], after: "<table></table>" })),
    );
    expect(alone.querySelector("[data-after]")).not.toBeNull();
  });
});

describe("a unit row", () => {
  it("is a full-width band on a dark grey line", () => {
    const el = /** @type {HTMLElement} */ (
      dom(renderRow(row())).querySelector("[data-row]")
    );
    for (const c of [
      "bg-wh-card",
      "border-t",
      "border-wh-line",
      "px-3",
      "py-2",
    ])
      expect(el.classList).toContain(c);
  });

  it("keeps the name on one line and lets the pills shrink", () => {
    const d = dom(
      renderRow(
        row({
          pills: [
            {
              label: "Move",
              value: 'Fly 10" / 7" · March 14"',
              tint: "movement",
            },
          ],
        }),
      ),
    );
    expect(
      d.querySelector("[data-row-name]")?.firstElementChild?.className,
    ).toContain("whitespace-nowrap");
    expect(d.querySelector("[data-row-pills]")?.className).toContain("min-w-0");
  });

  it("cuts a long name short with an ellipsis, not its pills, and keeps its count", () => {
    const d = dom(
      renderRow(
        row({
          name: "Pegasus Knights - Les Grands Pigeonniers",
          count: "x3",
          pills: [{ label: "LD", value: "8", tint: "muted" }],
        }),
      ),
    );
    const name = defined(d.querySelector("[data-row-name]"));
    // the name gives way: the pills keep their size, up to 65% of the row
    const pills = defined(d.querySelector("[data-row-pills]"));
    expect(pills.className).toContain("shrink-0");
    expect(pills.className).toContain("max-w-[65%]");
    const text = defined(name.querySelector(".truncate"));
    expect(text.textContent).toBe("Pegasus Knights - Les Grands Pigeonniers");
    // the count is outside the cut, so it always shows
    expect(text.parentElement?.textContent).toContain("x3");
    expect(text.textContent).not.toContain("x3");
  });

  it("shows a joined character after the unit, named once, with no indent", () => {
    const d = dom(
      renderRow(
        row({
          name: "Knights of the Realm",
          count: "x7",
          joined: [
            row({
              unitId: "c1",
              name: "Paladin",
              count: "",
              icons: "🚩",
              pills: [{ label: "Ld", value: "8", tint: "accent" }],
            }),
          ],
        }),
      ),
    );
    const text = d.textContent?.replace(/\s+/g, " ") ?? "";
    expect(text).toMatch(/Knights of the Realm x7.*\u21B3 Joined: Paladin 🚩/);
    // the strip is its head: its name once, its Ld beside it
    expect(text.match(/Paladin/g)).toHaveLength(1);
    const strip = defined(d.querySelector("[data-joined] [data-row='c1']"));
    expect(strip.querySelector("[data-row-pills]")?.textContent).toContain("8");
    expect(d.innerHTML).not.toMatch(/\b(pl|ml)-\d/);
  });

  it("shades a joined character inside its unit, its strip a step lighter", () => {
    const d = dom(
      renderRow(
        row({
          joined: [
            row({
              unitId: "c1",
              name: "Paladin",
              count: "",
              pills: [{ label: "Ld", value: "8", tint: "accent" }],
              lines: [{ text: "T:4 W:3" }],
            }),
          ],
        }),
      ),
    );
    const joined = defined(d.querySelector("[data-joined]"));
    const strip = defined(joined.querySelector("[data-row='c1']"));
    expect(strip.textContent).toMatch(/^\u21B3 Joined: Paladin/);
    expect(strip.className).toContain("bg-wh-joined-head");
    // its own lines below, on the joined ground
    const own = defined(strip.nextElementSibling);
    expect(own.textContent).toContain("T:4 W:3");
    expect(own.className).toMatch(/\bbg-wh-joined\b/);
    // a unit's lines dark grey, not black
    expect(d.innerHTML).not.toContain("border-black");
    expect(d.innerHTML).toContain("border-wh-line");
  });

  it("names a joined character with nothing of its own only in the strip", () => {
    const d = dom(
      renderRow(
        row({
          joined: [
            row({ unitId: "c1", name: "Paladin", count: "", icons: "🚩" }),
          ],
        }),
      ),
    );
    expect(d.querySelectorAll("[data-joined] [data-row-name]")).toHaveLength(1);
    expect(d.querySelector("[data-joined]")?.children).toHaveLength(1);
    expect(d.textContent).toContain("Joined: Paladin 🚩");
  });

  it("gives controls their hooks", () => {
    const d = dom(
      renderRow(
        row({
          bands: [
            {
              kind: "controls",
              controls: [
                {
                  label: "Fleeing",
                  data: { statusUnit: "u1", status: "fleeing" },
                  pressed: true,
                },
              ],
              lines: [],
            },
          ],
        }),
      ),
    );
    const btn = d.querySelector("button[data-status-unit]");
    expect(btn?.getAttribute("data-status-unit")).toBe("u1");
    expect(btn?.getAttribute("data-status")).toBe("fleeing");
    expect(btn?.getAttribute("aria-pressed")).toBe("true");
  });
});

describe("a pill", () => {
  it("shows a changed value struck through, then the new one", () => {
    const d = dom(pill({ label: "Ld", value: "7", was: "6", tint: "accent" }));
    expect(d.querySelector(".line-through")?.textContent).toBe("6");
    expect(d.textContent).toMatch(/Ld\s*6\s*▸\s*7/);
  });
});

describe("banners", () => {
  it("have the white flag; the red one is the BSB's", () => {
    expect(ITEM_TYPES.banner.icon).toBe("🏳️");
  });
});

describe("a weapon line", () => {
  it("keeps its rules and notes in its one row, after its name", () => {
    const d = dom(
      renderRow(
        row({
          bands: [
            {
              kind: "weapons",
              weapons: [
                {
                  cells: [{ text: "S6" }, { text: "AP-2" }],
                  name: "Lance",
                  chips: [
                    defined(
                      plainChip("Armour Bane (1)", {
                        owner: "Paladin",
                        version: null,
                      }),
                    ),
                  ],
                  notes: [{ text: "Charge turn only", tint: "muted" }],
                },
              ],
            },
          ],
        }),
      ),
    );
    const weapon = defined(d.querySelector("[data-weapon]"));
    // one row: the stats, the name, its rule, its note
    expect(weapon.children).toHaveLength(1);
    expect(weapon.textContent?.replace(/\s+/g, " ")).toMatch(
      /S6 AP-2 Lance.*Armour Bane \(1\).*Charge turn only/,
    );
    // one type size along the row: its rule and note as its name
    expect(weapon.innerHTML).not.toContain("text-[11px]");
    expect(defined(weapon.querySelector("[data-info]")).className).toContain(
      "text-xs",
    );
  });
});

describe("a joined character's strip", () => {
  it("keeps its name on one line; the pill shrinks", () => {
    const d = dom(
      renderRow(
        row({
          joined: [
            row({
              unitId: "c1",
              name: "Duke (Barded Warhorse)",
              count: "",
              pills: [{ label: "Ld", value: "9", tint: "accent" }],
            }),
          ],
        }),
      ),
    );
    const strip = defined(d.querySelector("[data-joined] [data-row='c1']"));
    const name = defined(strip.querySelector("[data-row-name]"));
    expect(name.closest(".whitespace-nowrap")).not.toBeNull();
    expect(strip.querySelector("[data-row-pills]")?.className).toContain(
      "min-w-0",
    );
  });
});

describe("an html band", () => {
  it("draws its markup in a div, never inside a <p>", () => {
    const d = dom(
      renderRow(
        row({
          bands: [{ kind: "html", html: "<div data-drawing>dots</div>" }],
        }),
      ),
    );
    expect(defined(d.querySelector("[data-drawing]")).closest("p")).toBeNull();
    expect(
      [...d.querySelectorAll("p")].filter((p) => !p.textContent),
    ).toHaveLength(0);
  });
});
